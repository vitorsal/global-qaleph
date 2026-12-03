"""Testes unitários da rotina de backup em nuvem (app/services/backup_service.py)."""

import gzip
import io
import os
import tarfile
from pathlib import Path
from types import SimpleNamespace

import pytest
from cryptography.fernet import Fernet

from app.core.config import settings
from app.services import backup_service


def test_dump_postgres_compacta_e_criptografa(tmp_path, monkeypatch):
    chave = Fernet.generate_key().decode("utf-8")
    monkeypatch.setattr(settings, "BACKUP_ENCRYPTION_KEY", chave)
    monkeypatch.setattr(settings, "DATABASE_URL", "postgresql+psycopg://u:p@db:5432/g")

    sql_original = b"-- PostgreSQL dump\nCREATE TABLE teste (id int);\n"
    monkeypatch.setattr(
        backup_service.subprocess,
        "run",
        lambda *_args, **_kwargs: SimpleNamespace(stdout=sql_original),
    )

    destino = backup_service._dump_postgres(tmp_path / "pg_20261203.sql.gz")
    assert destino.name == "pg_20261203.sql.gz.enc"
    assert destino.exists()

    bruto_descriptografado = Fernet(chave.encode("utf-8")).decrypt(destino.read_bytes())
    assert gzip.decompress(bruto_descriptografado) == sql_original


def test_empacotar_uploads_criptografa_e_exclui_estado(tmp_path, monkeypatch):
    chave = Fernet.generate_key().decode("utf-8")
    upload_dir = tmp_path / "uploads"
    upload_dir.mkdir()
    (upload_dir / "doc.pdf").write_bytes(b"%PDF-1.4")
    estado_dir = upload_dir / ".backup_estado"
    estado_dir.mkdir()
    (estado_dir / "ultimo_backup_uploads_diario.txt").write_text("100.0")

    monkeypatch.setattr(settings, "UPLOAD_DIR", str(upload_dir))
    monkeypatch.setattr(settings, "BACKUP_ENCRYPTION_KEY", chave)

    pacote = backup_service._empacotar_uploads_incremental(
        tmp_path / "uploads_20261203.tar.gz",
        periodicidade="diario",
    )
    assert pacote is not None
    assert pacote.name == "uploads_20261203.tar.gz.enc"

    tar_bytes = Fernet(chave.encode("utf-8")).decrypt(pacote.read_bytes())
    with tarfile.open(fileobj=io.BytesIO(tar_bytes), mode="r:gz") as tar:
        nomes = tar.getnames()
    assert any(n.endswith("uploads/doc.pdf") for n in nomes)
    assert not any(".backup_estado" in n for n in nomes)


def test_marcas_separadas_e_avanco_somente_apos_upload(tmp_path, monkeypatch):
    chave = Fernet.generate_key().decode("utf-8")
    upload_dir = tmp_path / "uploads"
    upload_dir.mkdir()
    arquivo = upload_dir / "comprovante.pdf"
    arquivo.write_bytes(b"pdf")
    # Garante mtime no passado recente para evitar empate com timestamp de corte
    mtime_antigo = 1_700_000_000.0
    os.utime(arquivo, (mtime_antigo, mtime_antigo))

    monkeypatch.setattr(settings, "UPLOAD_DIR", str(upload_dir))
    monkeypatch.setattr(settings, "BACKUP_ENCRYPTION_KEY", chave)
    monkeypatch.setattr(
        backup_service.subprocess,
        "run",
        lambda *_args, **_kwargs: SimpleNamespace(stdout=b"SELECT 1;"),
    )

    # 1. Sem Drive configurado: marca NÃO deve ser gravada
    monkeypatch.setattr(backup_service, "_drive", lambda: None)
    res_sem_drive = backup_service.executar_backup("diario")
    assert res_sem_drive["enviado"] is False
    marca_diario = upload_dir / ".backup_estado" / "ultimo_backup_uploads_diario.txt"
    marca_semanal = upload_dir / ".backup_estado" / "ultimo_backup_uploads_semanal.txt"
    assert not marca_diario.exists()
    assert not marca_semanal.exists()

    # 2. Falha no upload de uploads: marca NÃO deve avançar
    monkeypatch.setattr(backup_service, "_drive", lambda: object())
    monkeypatch.setattr(backup_service, "_subpasta", lambda _s, _p: "pasta-123")
    uploads_enviados: list[str] = []

    def _upload_falha(_servico, caminho: Path, _pasta_id: str) -> None:
        if caminho.name.startswith("uploads_"):
            raise RuntimeError("falha de rede no Drive")
        uploads_enviados.append(caminho.name)

    monkeypatch.setattr(backup_service, "_upload", _upload_falha)
    with pytest.raises(RuntimeError, match="falha de rede"):
        backup_service.executar_backup("diario")
    assert not marca_diario.exists()

    # 3. Upload com sucesso: marca diária avança, semanal permanece independente
    uploads_enviados.clear()
    monkeypatch.setattr(
        backup_service,
        "_upload",
        lambda _servico, caminho, _pasta_id: uploads_enviados.append(caminho.name),
    )
    monkeypatch.setattr(backup_service, "_aplicar_retencao", lambda _s, _p, _l: 0)

    res_ok = backup_service.executar_backup("diario")
    assert res_ok["enviado"] is True
    assert len(uploads_enviados) == 2
    assert marca_diario.exists()
    assert not marca_semanal.exists()

    # 4. Novo diário sem novos arquivos não reenvia uploads; semanal ainda envia
    uploads_enviados.clear()
    backup_service.executar_backup("diario")
    assert len(uploads_enviados) == 1  # apenas dump SQL

    uploads_enviados.clear()
    backup_service.executar_backup("semanal")
    assert len(uploads_enviados) == 2  # dump SQL + uploads da semana
    assert marca_semanal.exists()
