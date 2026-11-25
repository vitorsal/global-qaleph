// Projeto da Rede (coleção: projetos)
(function (C) {
  C['projetos'] = {
    "titulo": "Projeto da Rede",
    "variantes": {
      "": [
        {
          "nome": "tema_id",
          "label": "Tema Estratégico",
          "tipo": "select",
          "opcoes": [],
          "obrigatorio": true,
          "frente": true,
          "dica": "Tema Estratégico ao qual o projeto está vinculado."
        },
        {
          "nome": "titulo",
          "label": "Título do Projeto",
          "tipo": "texto",
          "obrigatorio": true,
          "frente": true,
          "dica": "Nome oficial do projeto estratégico da Rede."
        },
        {
          "nome": "ies_executora",
          "label": "IES Executora Principal",
          "tipo": "select",
          "opcoes": [],
          "frente": true,
          "dica": "Sigla da IES responsável pela execução principal."
        },
        {
          "nome": "coordenador",
          "label": "Coordenador do Projeto",
          "tipo": "texto",
          "frente": true
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "ativo",
              "label": "Ativo"
            },
            {
              "valor": "concluido",
              "label": "Concluído"
            },
            {
              "valor": "suspenso",
              "label": "Suspenso"
            }
          ],
          "frente": true
        },
        {
          "nome": "descricao",
          "label": "Descrição e Objetivos",
          "tipo": "area",
          "largo": true
        },
        {
          "nome": "coordenador_cpf",
          "label": "CPF do Coordenador (Anexo X)",
          "tipo": "texto",
          "mascara": "cpf",
          "validacao": "cpf",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "coordenador_beneficiario_id",
          "label": "ID do Coordenador em Beneficiários (UUID)",
          "tipo": "texto"
        },
        {
          "nome": "data_titulacao_doutorado",
          "label": "Data de Titulação do Doutorado",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "regime_vinculo",
          "label": "Regime de Vínculo (Anexo X)",
          "tipo": "select",
          "opcoes": [
            {
              "valor": "efetivo_permanente",
              "label": "Efetivo permanente (quadro próprio)"
            }
          ],
          "frente": true
        },
        {
          "nome": "ppg_vinculado",
          "label": "PPG Vinculado",
          "tipo": "texto",
          "frente": true
        },
        {
          "nome": "declaracao_nacionalidade",
          "label": "Declaração de Nacionalidade / Situação Regular no Brasil (Anexo X)",
          "tipo": "checkbox",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "declaracao_militar",
          "label": "Declaração de Quitação Militar (Anexo X)",
          "tipo": "checkbox",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "declaracao_eleitoral",
          "label": "Declaração de Quitação Eleitoral (Anexo X)",
          "tipo": "checkbox",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "declaracao_sem_impedimento_saida",
          "label": "Declaração de Ausência de Impedimento de Saída do País (Anexo X)",
          "tipo": "checkbox",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "declaracao_sem_restricao_cadin",
          "label": "Declaração de Ausência de Restrição no CADIN (Anexo X)",
          "tipo": "checkbox",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "declaracao_adimplente_capes",
          "label": "Declaração de Adimplência junto à CAPES (Anexo X)",
          "tipo": "checkbox",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "declaracao_saude",
          "label": "Declaração de Saúde Física e Mental (Anexo X Cl. 3ª-V)",
          "tipo": "checkbox",
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "vigencia_inicio",
          "label": "Início da Vigência",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "vigencia_fim",
          "label": "Fim da Vigência",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "numero_auxpe",
          "label": "Número do AUXPE",
          "tipo": "texto",
          "frente": true
        },
        {
          "nome": "arquivo_id",
          "label": "Termo / Projeto de Cooperação (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
