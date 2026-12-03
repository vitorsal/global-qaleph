// documento (coleção: documentos)
(function (C) {
  C['documentos'] = {
    "titulo": "documento",
    "variantes": {
      "": [
        {
          "nome": "escopo",
          "label": "Escopo",
          "tipo": "select",
          "opcoes": [
            { "valor": "rede", "label": "Rede" },
            { "valor": "ies", "label": "IES" },
            { "valor": "tema", "label": "Tema Estratégico" },
            { "valor": "projeto", "label": "Projeto" },
            { "valor": "bolsa", "label": "Bolsa / Missão" }
          ],
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "vinculo_id",
          "label": "Vinculo id",
          "frente": true,
          "dica": "id do registro a que o documento pertence"
        },
        {
          "nome": "tipo",
          "label": "Tipo",
          "tipo": "select",
          "opcoes": [
            "oficio_autoridade_maxima",
            "plano_estrategico_internacionalizacao",
            "formulario_ingles",
            "carta_apoio_fap",
            "comprovante_chegada",
            "apolice_seguro",
            "comprovante_matricula",
            "comprovante_retorno",
            "relatorio_final",
            "certidao_movimentos_migratorios",
            "diploma",
            "parecer_orientador",
            "outro"
          ],
          "frente": true,
          "dica": "oficio_autoridade_maxima | plano_estrategico_internacionalizacao | formulario_ingles | carta_apoio_fap | comprovante_…"
        },
        {
          "nome": "etapa",
          "label": "Etapa",
          "tipo": "select",
          "opcoes": [
            { "valor": "inscricao", "label": "Inscrição" },
            { "valor": "implementacao", "label": "Implementação" },
            { "valor": "execucao", "label": "Execução" },
            { "valor": "chegada", "label": "Chegada" },
            { "valor": "retorno", "label": "Retorno" },
            { "valor": "intersticio", "label": "Interstício" },
            { "valor": "renovacao", "label": "Renovação" },
            { "valor": "prestacao_contas", "label": "Prestação de contas" }
          ],
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "obrigatorio_para",
          "label": "Obrigatorio para",
          "tipo": "select",
          "opcoes": [
            "coordenadora",
            "associada",
            "todas"
          ],
          "frente": true
        },
        {
          "nome": "prazo",
          "label": "Prazo",
          "tipo": "data",
          "frente": true,
          "dica": "'AAAA-MM-DD' — data-limite de envio"
        },
        {
          "nome": "data_envio",
          "label": "Data envio",
          "tipo": "data",
          "frente": true
        },
        {
          "nome": "protocolo_sei",
          "label": "Protocolo SEI",
          "tipo": "texto",
          "max": 64,
          "frente": true,
          "placeholder": "Ex: 23038.000000/2026-00"
        },
        {
          "nome": "status",
          "label": "Status",
          "tipo": "select",
          "opcoes": [
            { "valor": "pendente", "label": "Pendente" },
            { "valor": "enviado", "label": "Enviado" },
            { "valor": "validado", "label": "Validado" },
            { "valor": "rejeitado", "label": "Rejeitado" },
            { "valor": "vencido", "label": "Vencido" }
          ],
          "obrigatorio": true,
          "frente": true
        },
        {
          "nome": "arquivo",
          "label": "Arquivo (PDF)",
          "tipo": "arquivo",
          "accept": "application/pdf",
          "frente": true,
          "obrigatorioQuando": {
            "campo": "status",
            "valores": ["enviado"]
          },
          "dica": "PDF comprobatório (obrigatório quando status for Enviado)"
        },
        {
          "nome": "ies",
          "label": "Ies",
          "frente": true,
          "dica": "sigla da IES a que o documento comprobatório pertence."
        }
      ]
    }
  };
})(window.CGT_CAMPOS = window.CGT_CAMPOS || {});
