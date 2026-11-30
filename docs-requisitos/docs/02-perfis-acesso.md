# REQ-02 · Perfis de Acesso

## Modelo de Autorização

O sistema adota um modelo **RBAC (Role-Based Access Control)** com dois níveis:

1. **Plataforma** — papel global, concedido pela equipe Qaleph via flag `plataforma=true` na tabela `usuarios`.
2. **Rede** — papel atribuído por rede na tabela `membros_rede`, podendo variar entre redes.

## Papéis de Rede

| Papel interno | Label exibido | Permissões principais |
|---|---|---|
| `comite_gestor` | Comitê Gestor | Aprovar plano de ação, alterar status de requisitos |
| `comite_administrativo` | Comitê Administrativo | Executar financeiro, gerenciar membros |
| `coord_tema` | Coordenador de Tema | Gerenciar tema e seus PPGs |
| `representante_programa` | Representante de Programa | Dados do seu PPG |
| `responsavel_plano_acao` | Responsável pelo Plano de Ação | Preencher plano |
| `beneficiario` | Beneficiário | Visualizar próprios dados |

## Autenticação

- Login via **Google OAuth 2.0** (ID Token verificado server-side).
- Sessão mantida por **JWT HttpOnly cookie** (`cgt_session`) com expiração de 7 dias.
- O token carrega: `email`, `nome`, `foto`, `plataforma` (bool).
- O papel na rede é resolvido em tempo de requisição via consulta ao banco.

## Regras de Acesso ao Portal de Requisitos

O acesso ao módulo `/requisitos/` é restrito a:

- `plataforma = true` (Administrador do Sistema)
- `papel IN ('comite_gestor', 'comite_administrativo')` em qualquer rede ativa

!!! note "Requisito em elaboração"
    Definir se acesso deve ser restrito a redes específicas ou global.
