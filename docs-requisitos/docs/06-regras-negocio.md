# REQ-06 · Regras de Negócio

## Financeiro

- Valores de bolsas seguem a Portaria CAPES vigente (atualizada na tabela `catalogo_beneficios`).
- Pedidos de despesa exigem evidência documental (upload obrigatório acima de R$ 1.000,00).
- Contrapartidas obrigatórias: mínimo de 20% do valor do repasse CAPES em recursos próprios da IES coordenadora.

## Mobilidade

- Missões internacionais exigem aprovação prévia do Comitê Gestor.
- Bolsas de Pós-Doutorado no País: máximo 24 meses por beneficiário por rede.
- Interstício: mínimo de 12 meses entre missões ao mesmo destino pelo mesmo beneficiário.

## Membros

- Um e-mail só pode ter um papel por rede (unicidade `rede_id + email`).
- Membro com documento vencido (`documento_prazo`) é suspenso automaticamente pelo cron diário.
- Desativação de membro não apaga seu histórico — apenas marca `ativo=false`.

## Auditoria

- Toda mutação em tabelas críticas (pedidos, membros, repasses) é registrada em `auditoria_mutacao`.
- Acesso a dados de beneficiários é registrado em `auditoria_acesso_dados` (exigência LGPD).

!!! note "Requisito em elaboração"
    Detalhar regras de bloqueio de rede (atraso em relatório) e critérios de inadimplência.
