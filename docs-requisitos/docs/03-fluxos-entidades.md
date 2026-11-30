# REQ-03 · Fluxos e Entidades

## Entidades Principais

| Entidade | Tabela | Descrição |
|---|---|---|
| Rede | `redes` | Consórcio de IES sob um mesmo projeto CAPES |
| IES | `ies` | Instituição de Ensino Superior participante |
| Membro | `membros_rede` | Vínculo pessoa × rede com papel e escopo |
| Tema | `tema` | Subdivisão temática da rede (opcional) |
| PPG | Referenciado por `ies_origem` | Programa de Pós-Graduação |

## Fluxo de Constituição de Rede

```
Cadastro da Rede → Designação do Comitê Gestor → Inclusão de IES
  → Designação de Comitês Administrativos por IES → Inclusão de PPGs
  → Configuração do Plano de Ação → Início da operação
```

## Fluxo de Prestação de Contas

```
Abertura do Período → Preenchimento por Responsáveis
  → Revisão pelo Comitê Gestor → Submissão para CAPES
  → Aprovação / Solicitação de ajuste → Encerramento
```

## Hierarquia de Escopo

Operações financeiras e de mobilidade respeitam a hierarquia:

```
Plataforma (global) > Comitê Gestor (rede) > Comitê Administrativo (rede/IES) > Representante (PPG)
```

!!! note "Requisito em elaboração"
    Detalhar fluxos de aprovação de pedidos e integração com SIGPROJ/SICAPES.
