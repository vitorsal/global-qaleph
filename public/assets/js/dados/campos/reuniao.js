// reunião e checkpoint (coleção: reunioes)
(function (C) {
  C['reunioes'] = {
    "titulo": "reunião / checkpoint",
    "variantes": {
      "": [
        {
          "nome": "tipo_reuniao",
          "label": "Tipo de Reunião / Checkpoint",
          "tipo": "select",
          "opcoes": [
            "ordinaria",
            "extraordinaria",
            "checkpoint_semestral",
            "checkpoint_trimestral_tema",
            "comite_internacionalizacao"
          ],
          "frente": true,
          "colSpan": 6,
          "dica": "identifica reuniões regulares e checkpoints de acompanhamento"
        },
        {
          "nome": "periodo_referencia",
          "label": "Período de Referência",
          "tipo": "texto",
          "placeholder": "Ex.: 2026-S1 ou 2026-T2",
          "frente": true,
          "colSpan": 3,
          "dica": "ciclo semestral (2026-S1) ou trimestral (2026-T1..T4)"
        },
        {
          "nome": "instancia",
          "label": "Instância",
          "tipo": "select",
          "opcoes": [
            "comite_gestor",
            "comite_administrativo",
            "coordenacao_tema",
            "assembleia_rede",
            "outro"
          ],
          "frente": true,
          "colSpan": 3
        },
        {
          "nome": "data",
          "label": "Data da Reunião",
          "tipo": "data",
          "frente": true,
          "colSpan": 3
        },
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "frente": true,
          "colSpan": 6,
          "dica": "obrigatório em checkpoints trimestrais de Tema"
        },
        {
          "nome": "ano",
          "label": "Ano de Referência",
          "tipo": "numero",
          "min": 2017,
          "max": 2035,
          "frente": true,
          "colSpan": 3
        },
        {
          "nome": "ies",
          "label": "IES",
          "frente": true,
          "colSpan": 4,
          "dica": "sigla da IES quando a reunião é de instância local."
        },
        {
          "nome": "primeira_reuniao",
          "label": "Primeira reunião",
          "tipo": "booleano",
          "frente": true,
          "colSpan": 4,
          "dica": "marca a ata inicial do Comitê Gestor (Edital 25.3)"
        },
        {
          "nome": "data_envio_capes",
          "label": "Data de envio à CAPES",
          "tipo": "data",
          "frente": true,
          "colSpan": 4
        },
        {
          "nome": "pauta",
          "label": "Pauta",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "colSpan": 12,
          "dica": "pauta da reunião ou checkpoint"
        },
        {
          "nome": "participantes",
          "label": "Participantes",
          "tipo": "lista",
          "colSpan": 12,
          "dica": "e-mails de participantes"
        },
        {
          "nome": "deliberacoes",
          "label": "Deliberações e Encaminhamentos",
          "tipo": "area",
          "largo": true,
          "frente": true,
          "colSpan": 12,
          "dica": "decisões, bloqueios resolvidos e encaminhamentos"
        },
        {
          "nome": "url_gravacao",
          "label": "Link da Gravação / Reunião",
          "tipo": "url",
          "placeholder": "https://...",
          "frente": true,
          "colSpan": 12,
          "dica": "link da gravação em vídeo ou sala virtual"
        },
        {
          "nome": "arquivo_id",
          "label": "Ata da Reunião (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "colSpan": 6,
          "dica": "PDF da ata assinada"
        },
        {
          "nome": "anexos",
          "label": "Comprovantes Complementares (lista de presença, slides, painel)",
          "tipo": "arquivo",
          "multiplo": true,
          "accept": ".pdf,.ppt,.pptx,.odp,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp,application/pdf,image/*",
          "dicaArquivo": "PDF, apresentações, planilhas ou imagens (até 10 MB por arquivo)",
          "frente": true,
          "colSpan": 6,
          "dica": "selecione um ou mais arquivos de comprovação do checkpoint"
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
