/**
 * notificarCadastros.ts — os avisos que faltavam entre o cadastro e o uso.
 *
 * Três rotinas, todas por agendamento, e todas resolvendo o mesmo problema: o
 * sistema sabia de coisas que ninguém era avisado a tempo de resolver.
 *
 *   1. CADASTRO INCOMPLETO. A pessoa é cadastrada só com e-mail e papel — foi
 *      decisão de projeto, para o Comitê Administrativo não ter de ter a ficha
 *      de todo mundo na mão. Só que ninguém completava depois, porque ninguém
 *      lembrava. Agora ela é lembrada, e para de ser lembrada quando completa.
 *
 *   2. RESUMO DO QUE ENTROU. Um e-mail por registro criado vira ruído: quem
 *      cadastra dez projetos numa tarde recebe dez avisos do que ele mesmo
 *      acabou de fazer, e aprende a ignorar o remetente. Um resumo por dia diz
 *      a mesma coisa uma vez, e para quem não estava lá.
 *
 *   3. PRAZO DA BOLSA. Dois prazos do termo de outorga produzem devolução de
 *      dinheiro se estourarem: a apólice de seguro-saúde em 30 dias corridos
 *      da chegada, e o retorno com antecedência da defesa. Eram conferíveis no
 *      sistema e não eram conferidos por ninguém.
 *
 * Por que agendado e não por gatilho: os três olham ESTADO ("o que continua
 * incompleto", "o que venceu"), não evento. Gatilho avisaria no instante da
 * escrita, que é justamente quando ainda não há nada a cobrar.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { REGIAO_GATILHO } from "./lib/regiao";
import * as functions from "firebase-functions";
import { db } from "./lib/firebase";
import {
  notificar, getRedeInfo, listarMembrosAtivos, urlModulo,
  paragrafo, destaque, grade, lista, fmtData, comRede,
} from "./lib/notificar";
import { sendEmail, buildHtml } from "./lib/mailer";
import {
  DIMENSOES_ANEXO3, caminhoDaDimensao, blocoCasa, BlocoDimensao,
} from "./lib/anexo3";

/** Fuso de todas as agendas: o prazo do edital é contado no horário de Brasília. */
const FUSO = "America/Sao_Paulo";

/** Dias corridos da chegada ao destino para enviar a apólice (termo de outorga). */
const PRAZO_APOLICE_DIAS = 30;

/** Antecedência mínima de retorno, por nível, em meses (termo de outorga). */
const ANTECEDENCIA_RETORNO_MESES: Record<string, number> = {
  doutorado: 6,
  mestrado: 4,
};

/** Só quem administra é cobrado de cadastro alheio. */
const HOJE = (): string => new Date().toISOString().slice(0, 10);

function diasEntre(deISO: string, ateISO: string): number {
  const a = Date.parse(deISO + "T00:00:00Z");
  const b = Date.parse(ateISO + "T00:00:00Z");
  if (!isFinite(a) || !isFinite(b)) return NaN;
  return Math.round((b - a) / 86400000);
}

function ehData(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

/** Redes ativas. Notificação de rede inativa é aviso para ninguém. */
async function redesAtivas(): Promise<string[]> {
  const snap = await db.collection("redes").get();
  return snap.docs.filter((d) => d.data()?.ativa !== false).map((d) => d.id);
}

// ══════════════════════════════════════════════════════════════════════════
// 1. Cadastro incompleto
// ══════════════════════════════════════════════════════════════════════════

/**
 * O que falta no vínculo de alguém. Vazio = está completo.
 *
 * `documento` só é cobrado de quem o edital exige: é o comprovante do papel
 * (ata do Comitê Gestor, portaria), e a Coordenação de Projeto não tem um.
 */
function faltaNoVinculo(m: Record<string, unknown>): string[] {
  const falta: string[] = [];
  if (!m.nome || String(m.nome).trim().length < 3) falta.push("nome completo");
  if (!m.ies_origem) falta.push("IES de origem");
  const exigeDoc = m.papel === "comite_administrativo" ||
    m.papel === "comite_gestor" || m.papel === "coord_tema";
  const doc = m.documento as { arquivo?: string } | undefined;
  if (exigeDoc && !(doc && doc.arquivo)) falta.push("documento que comprova o papel");
  return falta;
}

export const lembrarCadastroIncompleto = onSchedule(
  { schedule: "0 9 * * 1", timeZone: FUSO, region: "us-central1" },
  async () => {
    for (const rede of await redesAtivas()) {
      try {
        const info = await getRedeInfo(rede);
        const membros = await listarMembrosAtivos(rede);
        const pendentes = membros
          .map((m) => ({ m, falta: faltaNoVinculo(m as unknown as Record<string, unknown>) }))
          .filter((x) => x.falta.length > 0);
        if (!pendentes.length) continue;

        // Cada um recebe o SEU, e só o seu. Mandar a lista inteira a todos
        // exporia quem ainda não entregou documento para os colegas.
        for (const { m, falta } of pendentes) {
          await notificar(
            { rede, uids: [m.uid] },
            {
              tipo: "cadastro_incompleto",
              titulo: "Complete o seu cadastro",
              assunto: `Falta completar o seu cadastro — Rede ${info.sigla || rede}`,
              resumo: `Faltam ${falta.length} item(ns) no seu cadastro.`,
              corpoHtml:
                paragrafo(
                  "O seu acesso à rede já está ativo, mas o seu cadastro está " +
                  "incompleto. O que falta é usado nos relatórios que a Rede " +
                  "presta à CAPES — sem isso, o seu nome aparece em branco neles.",
                ) +
                destaque("O que falta",
                  lista(falta.map((f) => ({ rotulo: f }))), "aviso") +
                paragrafo(
                  "Abra Configurações e complete. Leva menos de um minuto.",
                ),
              link: urlModulo(rede, "configuracoes"),
            },
          );
        }
        functions.logger.info(
          `[cadastros] ${rede}: ${pendentes.length} vinculo(s) incompleto(s)`);
      } catch (e) {
        functions.logger.error(`[cadastros] falha em ${rede}:`, e);
      }
    }
  },
);

// ══════════════════════════════════════════════════════════════════════════
// 2. Resumo do que entrou
// ══════════════════════════════════════════════════════════════════════════

/** Coleções cujo cadastro vale um aviso, com o campo que identifica a linha. */
const ACOMPANHADAS: Array<{ colecao: string; rotulo: string; campo: string }> = [
  { colecao: "temas", rotulo: "Temas estratégicos", campo: "nome" },
  { colecao: "planos", rotulo: "Ações do plano de ação", campo: "titulo" },
  { colecao: "projetos", rotulo: "Projetos", campo: "nome" },
  { colecao: "beneficiarios", rotulo: "Beneficiários", campo: "nome" },
  { colecao: "convenios", rotulo: "Convênios", campo: "titulo" },
  { colecao: "bolsas", rotulo: "Bolsas", campo: "tipo" },
];

export const resumoDeCadastros = onSchedule(
  { schedule: "0 18 * * 1-5", timeZone: FUSO, region: "us-central1" },
  async () => {
    const ontem = new Date(Date.now() - 86400000);

    for (const rede of await redesAtivas()) {
      try {
        const info = await getRedeInfo(rede);
        const blocos: Array<{ rotulo: string; itens: string[] }> = [];

        for (const alvo of ACOMPANHADAS) {
          const snap = await db.collection("redes").doc(rede)
            .collection(alvo.colecao)
            .where("criado_em", ">=", ontem)
            .get()
            .catch(() => null);
          if (!snap || snap.empty) continue;
          blocos.push({
            rotulo: alvo.rotulo,
            itens: snap.docs.map((d) => String(d.data()?.[alvo.campo] || d.id)),
          });
        }
        if (!blocos.length) continue;   // dia sem cadastro não gera e-mail

        const total = blocos.reduce((s, b) => s + b.itens.length, 0);
        await notificar(
          { rede, papeis: ["comite_administrativo", "comite_gestor"] },
          {
            tipo: "resumo_cadastros",
            titulo: "O que foi cadastrado hoje",
            assunto: `${total} novo(s) registro(s) — Rede ${info.sigla || rede}`,
            resumo: `${total} registro(s) cadastrado(s) nas últimas 24 horas.`,
            corpoHtml:
              paragrafo(
                "Resumo do que entrou na rede nas últimas 24 horas. É um aviso " +
                "por dia, e não um por cadastro: dez projetos numa tarde " +
                "gerariam dez e-mails, e ninguém lê o décimo.",
              ) +
              grade(
                ["O quê", "Quantos", "Quais"],
                // Sem `esc()` aqui: `grade()` escapa cada celula, e escapar
                // antes produziria &amp;amp; no lugar do & do nome.
                blocos.map((b) => [
                  b.rotulo,
                  b.itens.length,
                  b.itens.slice(0, 6).join(", ") +
                    (b.itens.length > 6 ? ` e mais ${b.itens.length - 6}` : ""),
                ]),
              ),
            link: urlModulo(rede, "painel"),
          },
        );
      } catch (e) {
        functions.logger.error(`[resumo] falha em ${rede}:`, e);
      }
    }
  },
);

// ══════════════════════════════════════════════════════════════════════════
// 3. Prazos da bolsa
// ══════════════════════════════════════════════════════════════════════════

interface Pendencia {
  bolsa: string;
  quem: string;
  oque: string;
  prazo: string;
  dias: number;
}

/**
 * Os dois prazos que o termo de outorga liga a dinheiro.
 *
 * Apólice: 30 dias corridos da chegada ao destino, sob pena de suspensão do
 * pagamento. Retorno: o Doutorado Sanduíche volta com 6 meses de antecedência
 * da defesa, o Mestrado com 4 — e o descumprimento gera devolução.
 */
function pendenciasDaBolsa(b: Record<string, unknown>, hoje: string): Pendencia[] {
  const fora: Pendencia[] = [];
  const quem = String(b.beneficiario_nome || b.beneficiario_id || "bolsista");
  const rotulo = String(b.tipo || "bolsa");

  const seguro = b.seguro_saude as { comprovante_arquivo?: string } | undefined;
  if (ehData(b.data_chegada_destino) && !(seguro && seguro.comprovante_arquivo)) {
    const limite = new Date(Date.parse(b.data_chegada_destino + "T00:00:00Z")
      + PRAZO_APOLICE_DIAS * 86400000).toISOString().slice(0, 10);
    const dias = diasEntre(hoje, limite);
    if (dias <= 10) {
      fora.push({
        bolsa: rotulo, quem, prazo: limite, dias,
        oque: "Enviar o comprovante da apólice de seguro-saúde",
      });
    }
  }

  if (ehData(b.data_prevista_defesa) && !ehData(b.data_retorno_brasil)) {
    const nivel = String(b.nivel_formacao || "").toLowerCase();
    const meses = ANTECEDENCIA_RETORNO_MESES[nivel];
    if (meses) {
      const defesa = new Date(Date.parse(b.data_prevista_defesa + "T00:00:00Z"));
      defesa.setUTCMonth(defesa.getUTCMonth() - meses);
      const limite = defesa.toISOString().slice(0, 10);
      const dias = diasEntre(hoje, limite);
      if (dias <= 60) {
        fora.push({
          bolsa: rotulo, quem, prazo: limite, dias,
          oque: `Retornar ao Brasil (${meses} meses antes da defesa prevista)`,
        });
      }
    }
  }
  return fora;
}

export const prazosDaBolsa = onSchedule(
  { schedule: "0 8 * * *", timeZone: FUSO, region: "us-central1" },
  async () => {
    const hoje = HOJE();

    for (const rede of await redesAtivas()) {
      try {
        const info = await getRedeInfo(rede);
        const snap = await db.collection("redes").doc(rede).collection("bolsas").get();

        // Agrupa por IES: quem recebe o aviso é quem responde por aquela casa,
        // e o Comite Administrativo de uma associada nao le a bolsa das outras.
        const porIes = new Map<string, Pendencia[]>();
        for (const d of snap.docs) {
          const b = d.data() as Record<string, unknown>;
          if (["encerrada", "cancelada", "desistencia"].includes(String(b.situacao))) continue;
          const p = pendenciasDaBolsa(b, hoje);
          if (!p.length) continue;
          const ies = String(b.ies || "");
          porIes.set(ies, (porIes.get(ies) || []).concat(p));
        }
        if (!porIes.size) continue;

        for (const [ies, pendencias] of porIes) {
          const vencidas = pendencias.filter((p) => p.dias < 0);
          await notificar(
            { rede, papeis: ["comite_administrativo", "comite_gestor"] },
            {
              tipo: "prazo_bolsa",
              titulo: vencidas.length
                ? "Prazo de bolsa VENCIDO"
                : "Prazo de bolsa a vencer",
              assunto: `${pendencias.length} prazo(s) de bolsa` +
                (ies ? ` — ${ies}` : "") + ` — Rede ${info.sigla || rede}`,
              resumo: `${pendencias.length} prazo(s) de bolsa exigem providência.`,
              corpoHtml:
                paragrafo(
                  "Estes prazos vêm do termo de outorga e têm consequência " +
                  "financeira: a apólice em atraso suspende o pagamento, e o " +
                  "retorno fora do prazo gera devolução proporcional.",
                ) +
                grade(
                  ["Bolsista", "Modalidade", "O que fazer", "Até", "Situação"],
                  pendencias.map((p) => [
                    p.quem, p.bolsa, p.oque, fmtData(p.prazo),
                    p.dias < 0 ? `vencido há ${-p.dias} dia(s)` : `faltam ${p.dias} dia(s)`,
                  ]),
                ),
              link: urlModulo(rede, "mobilidade"),
            },
          );
        }
      } catch (e) {
        functions.logger.error(`[prazos-bolsa] falha em ${rede}:`, e);
      }
    }
  },
);

// ══════════════════════════════════════════════════════════════════════════
// 4. Coordenador de Tema cadastrado — aviso ao Comitê Gestor
// ══════════════════════════════════════════════════════════════════════════

/**
 * Existe um aviso igual a este em `notificarCG.ts`, e ele NAO cobre as redes
 * novas.
 *
 * Aquele escuta `usuarios/{uid}` e le `capes_global_vinculos`, que e' o modelo
 * de vinculo ANTIGO, global. Toda rede criada pela plataforma grava o vinculo
 * em `redes/{rede}/membros/{uid}` — caminho que aquele gatilho nunca ve. O
 * resultado era um aviso que constava da lista e nao chegava a ninguem, que e'
 * pior do que aviso nenhum: quem administra a rede confia nele.
 *
 * Os dois convivem de proposito. O antigo continua servindo as redes que ainda
 * usam `usuarios`; este serve as que nasceram no modelo novo. Como as duas
 * fontes sao disjuntas, nao ha aviso em dobro.
 */
export const avisarCGdeCoordTema = onDocumentWritten(
  { region: REGIAO_GATILHO, document: "redes/{rede}/membros/{uid}" },
  async (event) => {
    const antes = event.data?.before?.data();
    const depois = event.data?.after?.data();
    if (!depois || depois.ativo === false) return;

    // So' quando o papel PASSA A SER coord_tema: um `alterarMembro` que mexe
    // no telefone nao e' indicacao nova.
    const virouCoordTema = depois.papel === "coord_tema" &&
      (!antes || antes.papel !== "coord_tema" || antes.ativo === false);
    if (!virouCoordTema) return;

    const rede = event.params.rede as string;
    try {
      const info = await getRedeInfo(rede);
      const tema = String(depois.tema_id || "(tema não informado)");
      const quem = String(depois.nome || depois.email || event.params.uid);

      await notificar(
        { rede, papeis: ["comite_gestor"], excluir: [event.params.uid as string] },
        {
          tipo: "novo_coord_tema",
          titulo: "Nova indicação de Coordenação de Tema",
          assunto: `Nova Coordenação de Tema — ${tema} — Rede ${info.sigla || rede}`,
          resumo: `${quem} passou a coordenar o tema ${tema}.`,
          corpoHtml:
            paragrafo(
              "Uma nova Coordenação de Tema foi cadastrada na Rede. O Comitê " +
              "Gestor é avisado porque a designação é dele: se esta indicação " +
              "não corresponde ao que foi deliberado, fale com quem administra " +
              "a rede antes que o vínculo comece a produzir registro.",
            ) +
            grade(
              ["Pessoa", "Tema", "IES"],
              [[quem, tema, String(depois.ies_origem || "—")]],
            ),
          link: urlModulo(rede, "configuracoes"),
        },
      );
    } catch (e) {
      functions.logger.error(`[coord-tema] falha em ${rede}:`, e);
    }
  },
);

// ══════════════════════════════════════════════════════════════════════════
// 5. Contrato a vencer
// ══════════════════════════════════════════════════════════════════════════

/** Avisa faltando 30, 15, 7 e 1 dia — e no dia da suspensão. */
const MARCOS_CONTRATO = [30, 15, 7, 1, 0];

/**
 * Dias até o fim do contrato, ou null quando a rede não tem contrato datado.
 *
 * Rede sem `contrato_fim` não expira, por decisão: as que foram provisionadas
 * antes de o campo existir não podem ser trancadas por omissão de cadastro.
 */
function diasDeContrato(rede: Record<string, unknown>, hoje: Date): number | null {
  const fim = rede.contrato_fim as { toDate?: () => Date } | null | undefined;
  if (!fim || typeof fim.toDate !== "function") return null;
  const dia = 86400000;
  const ate = Math.floor(fim.toDate().getTime() / dia);
  const agora = Math.floor(hoje.getTime() / dia);
  return ate - agora;
}

export const avisarContratoAVencer = onSchedule(
  { schedule: "0 7 * * *", timeZone: FUSO, region: "us-central1" },
  async () => {
    const hoje = new Date();
    const snap = await db.collection("redes").get();

    for (const d of snap.docs) {
      const rede = d.id;
      try {
        const dados = d.data() as Record<string, unknown>;
        const dias = diasDeContrato(dados, hoje);
        if (dias === null) continue;
        if (!MARCOS_CONTRATO.includes(dias)) continue;

        const info = await getRedeInfo(rede);
        const suspendeu = dias <= 0;
        const fim = (dados.contrato_fim as { toDate: () => Date })
          .toDate().toISOString().slice(0, 10);

        await notificar(
          { rede, papeis: ["comite_administrativo", "comite_gestor"] },
          {
            tipo: "contrato_a_vencer",
            titulo: suspendeu
              ? "Acesso suspenso — contrato vencido"
              : `Contrato vence em ${dias} dia(s)`,
            assunto: suspendeu
              ? `Acesso suspenso — Rede ${info.sigla || rede}`
              : `Contrato vence em ${dias} dia(s) — Rede ${info.sigla || rede}`,
            resumo: suspendeu
              ? "O acesso ao sistema está suspenso até a renovação."
              : `O contrato do sistema vence em ${dias} dia(s).`,
            corpoHtml: suspendeu
              ? destaque(
                  "O acesso está suspenso",
                  "<p style='margin:0'>O contrato venceu em " + fim + " e o " +
                  "acesso ao sistema foi suspenso.</p>",
                  "alerta",
                ) +
                paragrafo(
                  "Nada foi apagado. Os dados da Rede continuam inteiros, no " +
                  "mesmo lugar: o que parou foi o acesso. Assim que o contrato " +
                  "for renovado, tudo volta como estava, sem restaurar nada e " +
                  "sem recadastrar ninguém.",
                ) +
                paragrafo("Para renovar, fale com contato@qaleph.com.")
              : destaque(
                  `Faltam ${dias} dia(s)`,
                  "<p style='margin:0'>O contrato do sistema vence em " + fim +
                  ". Um dia depois disso o acesso é suspenso.</p>",
                  dias <= 7 ? "alerta" : "aviso",
                ) +
                paragrafo(
                  "Suspensão não apaga nada: os dados da Rede continuam " +
                  "inteiros, e o acesso volta assim que o contrato for " +
                  "renovado. Mas enquanto durar, ninguém da Rede consegue " +
                  "abrir o sistema — inclusive para prestar contas à CAPES.",
                ) +
                paragrafo("Para renovar, fale com contato@qaleph.com."),
            link: urlModulo(rede, "painel"),
          },
        );
        functions.logger.info(`[contrato] ${rede}: aviso de ${dias} dia(s)`);
      } catch (e) {
        functions.logger.error(`[contrato] falha em ${rede}:`, e);
      }
    }
  },
);

// ══════════════════════════════════════════════════════════════════════════
// 6. O que a Rede ainda não cadastrou
// ══════════════════════════════════════════════════════════════════════════

/**
 * A implantação tem ordem, e a ordem não é preferência: coordenador é
 * coordenador DE alguma coisa, e bolsa aponta para uma pessoa que precisa
 * existir. Este aviso percorre a ordem e diz onde a Rede parou.
 *
 * O `depende` é o que faz o aviso ser útil em vez de uma lista de tudo que
 * falta: enquanto não houver tema, cobrar Coordenação de Tema é cobrar o
 * impossível, e o item nem aparece.
 */
const ETAPAS: Array<{
  colecao: string; rotulo: string; onde: string; porque: string; depende?: string;
}> = [
  { colecao: "diagnostico", rotulo: "As IES da Rede", onde: "diagnostico",
    porque: "cada instituição precisa existir antes de ter gente, orçamento ou bolsa" },
  { colecao: "orcamento", rotulo: "O orçamento aprovado", onde: "orcamento",
    porque: "é o que a execução compara contra o aprovado, por exercício e rubrica" },
  { colecao: "temas", rotulo: "Os temas estratégicos", onde: "plano-acao",
    porque: "sem tema não há o que coordenar, e o Plano de Ação é o que a CAPES avalia" },
  { colecao: "planos", rotulo: "As ações do plano de ação", onde: "plano-acao",
    porque: "é contra os indicadores das ações que a regra dos 80% se mede",
    depende: "temas" },
  { colecao: "projetos", rotulo: "Os projetos", onde: "plano-acao",
    porque: "o projeto vive dentro do tema, e é ele que recebe bolsa e missão",
    depende: "temas" },
  { colecao: "termos", rotulo: "O termo de outorga", onde: "instrumentos",
    porque: "a data de assinatura é o que faz o sistema calcular TODOS os prazos" },
  { colecao: "reunioes", rotulo: "A ata da primeira reunião do Comitê Gestor",
    onde: "instrumentos",
    porque: "é o que comprova o início das atividades da Rede" },
  { colecao: "comunicacao_ppgs", rotulo: "As páginas dos PPGs",
    onde: "dimensao/cooperacao",
    porque: "o indicador de internacionalização conta página traduzida" },
  { colecao: "dimensoes_baseline", rotulo: "A linha de base dos indicadores",
    onde: "dimensoes",
    porque: "sem o ponto de partida não há como medir evolução na avaliação" },
];

/**
 * As etapas sem as quais cadastrar numa dimensão não faz sentido.
 *
 * Subconjunto de `ETAPAS`, e não ela inteira: `reunioes` e `dimensoes_baseline`
 * são cadastro corrente, e `comunicacao_ppgs` é bloco da própria Dimensão 2.
 * Ver a guarda em `lembrarDadosDaRede`.
 */
const FUNDACAO = ["diagnostico", "orcamento", "temas", "planos", "projetos", "termos"];

/**
 * Existe algum registro neste bloco de dimensão?
 *
 * `curriculo_internacional` guarda disciplina, curso e evento na mesma coleção,
 * e por isso a pergunta às vezes leva `where`: sem ele, "a Dimensão 4 tem
 * registro?" responderia sim por causa de uma disciplina, que é da Dimensão 3.
 *
 * O `_schema` que o seed grava em cada coleção existe para a coleção aparecer
 * no console do Firebase, e não é dado. Com `limit(1)` ele seria o único
 * documento lido numa coleção recém-criada, e a resposta viria "tem registro"
 * sobre uma coleção vazia — o oposto do que este aviso precisa saber. Daí o
 * `limit(2)` e o descarte por id, do mesmo jeito que `db.js` faz na tela.
 */
async function blocoTemRegistro(
  base: FirebaseFirestore.DocumentReference,
  bloco: BlocoDimensao,
  cache: Map<string, Array<Record<string, unknown>>>,
): Promise<boolean> {
  try {
    // Bloco SEM filtro: a pergunta é "existe alguma?", e duas linhas bastam
    // (duas, e não uma, por causa do `_schema` do seed).
    if (!bloco.filtro) {
      const snap = await base.collection(bloco.colecao).limit(2).get();
      return snap.docs.some((d) => !d.id.startsWith("_"));
    }

    // Bloco COM filtro: a coleção inteira, uma vez, classificada em memória.
    //
    // `where('registro','==','evento')` seria mais barato e está errado: a
    // consulta do Firestore não casa documento SEM o campo, e `registro` é
    // opcional por decisão — as telas inferem a variante pelo formato quando
    // ele falta, para que seed incompleto não suma. Com o `where`, um evento
    // importado sem o campo apareceria no módulo Currículo, contaria no
    // indicador da Dimensão 4 e ainda assim seria cobrado por este e-mail como
    // "nada cadastrado". Quem recebe os dois vê a contradição.
    //
    // O preço é uma leitura de `curriculo_internacional` por rede por semana,
    // e o cache faz dela UMA: a coleção serve três blocos (disciplina e curso
    // na Dimensão 3, evento na 4).
    let docs = cache.get(bloco.colecao);
    if (!docs) {
      const snap = await base.collection(bloco.colecao).get();
      docs = snap.docs
        .filter((d) => !d.id.startsWith("_"))
        .map((d) => d.data() as Record<string, unknown>);
      cache.set(bloco.colecao, docs);
    }
    return docs.some((d) => blocoCasa(d, bloco.filtro));
  } catch (e) {
    // Coleção que ainda não existe devolve consulta vazia, não erro; se der
    // erro de verdade, a resposta segura é "não sei", e não sei não vira
    // cobrança. Errar para o lado de cobrar geraria um e-mail semanal pedindo
    // o cadastro de algo que já está lá.
    functions.logger.warn(`[dados-rede] falha lendo ${bloco.colecao}:`, e);
    return true;
  }
}

/** As dimensões do Anexo III que não têm nenhum registro em nenhum bloco. */
async function dimensoesVazias(base: FirebaseFirestore.DocumentReference) {
  // O cache atravessa as sete dimensões: `curriculo_internacional` serve a D3
  // e a D4, e sem ele a mesma coleção seria lida três vezes por rede.
  const cache = new Map<string, Array<Record<string, unknown>>>();
  const vazias = [];
  for (const d of DIMENSOES_ANEXO3) {
    const achados = [];
    for (const b of d.blocos) achados.push(await blocoTemRegistro(base, b, cache));
    if (!achados.some(Boolean)) vazias.push(d);
  }
  return vazias;
}

export const lembrarDadosDaRede = onSchedule(
  { schedule: "0 9 * * 3", timeZone: FUSO, region: "us-central1" },
  async () => {
    for (const rede of await redesAtivas()) {
      try {
        const info = await getRedeInfo(rede);
        const base = db.collection("redes").doc(rede);

        // Uma leitura por coleção, limitada a 2 documentos: a pergunta é
        // "existe alguma?", e não "quantas". Ler a coleção inteira de vinte
        // redes por semana custaria caro para responder um sim ou não. São
        // dois, e não um, pelo `_schema` do seed — ver `blocoTemRegistro`.
        // Leitura que FALHA não é coleção vazia — e aqui ela virava cobrança.
        // `.catch(() => null)` seguido de `!!snap` respondia "não cadastrou"
        // para um DEADLINE_EXCEEDED transitório, que é comum em rotina que
        // varre vinte redes seguidas: o e-mail de quarta pedia o termo de
        // outorga que está assinado e no sistema desde o mês passado, e quem
        // recebe aprende a ignorar o remetente. Não saber vira "tem", como já
        // fazia `blocoTemRegistro` — o aviso é semanal e a cobrança volta
        // sozinha na semana seguinte, mas a confiança no aviso não volta.
        const tem: Record<string, boolean> = {};
        for (const e of ETAPAS) {
          const snap = await base.collection(e.colecao).limit(2).get()
            .catch((err) => {
              functions.logger.warn(`[dados-rede] falha lendo ${e.colecao}:`, err);
              return null;
            });
          tem[e.colecao] = !snap || snap.docs.some((d) => !d.id.startsWith("_"));
        }

        const faltando = ETAPAS.filter(
          (e) => !tem[e.colecao] && (!e.depende || tem[e.depende]),
        );

        // Bloqueadas por dependência: ditas à parte, para a pessoa entender
        // que a ordem existe e não que o sistema esqueceu de cobrar.
        const bloqueadas = ETAPAS.filter(
          (e) => !tem[e.colecao] && e.depende && !tem[e.depende],
        );

        // As sete dimensões do Anexo III, e só depois que a implantação fechou.
        //
        // Enquanto faltar fundação, TODAS as sete estão vazias, e listá-las é
        // repetir de sete formas o que a tabela acima já diz — a mesma razão
        // pela qual `depende` existe. Fechada a ordem, a dimensão vazia passa a
        // ser informação: é uma frente inteira do Anexo III sem nada declarado,
        // e a avaliação da CAPES lê dimensão por dimensão.
        //
        // A guarda NÃO pode ser `tem.diagnostico`: `criarRede` já semeia
        // `diagnostico/{SIGLA}` com a IES coordenadora no mesmo lote da criação
        // da rede, e a tela da plataforma exige esse campo. A coleção nasce
        // preenchida, a guarda abriria no segundo zero da rede, e o primeiro
        // e-mail traria as sete dimensões — exatamente o ruído que ela existe
        // para evitar.
        //
        // E ela também não pode ser "todas as ETAPAS", que foi a primeira
        // tentativa: três delas não são fundação de nada. `reunioes` e
        // `dimensoes_baseline` são cadastro corrente, e `comunicacao_ppgs` é um
        // BLOCO da própria Dimensão 2 — condicionar o aviso de dimensão a um
        // cadastro de dimensão trava a escalada em círculo. Uma rede cujos PPGs
        // não têm página em língua estrangeira ficaria com `comunicacao_ppgs`
        // pendente para sempre e nunca seria avisada de que a D5, a D6 e a D7
        // estão vazias — que são justamente as que a CAPES lê uma a uma.
        //
        // FUNDACAO é o que precisa existir para que cadastrar numa dimensão
        // faça sentido: as IES, o dinheiro, os temas, os projetos e o termo.
        const implantada = FUNDACAO.every((c) => tem[c]);
        const semDimensao = implantada ? await dimensoesVazias(base) : [];

        if (!faltando.length && !semDimensao.length) continue;   // rede em dia

        const total = faltando.length + semDimensao.length;
        // O link leva ao primeiro item que dá para resolver — a implantação
        // tem ordem, e mandar para a dimensão vazia enquanto falta o termo de
        // outorga é mandar para o lugar errado.
        const destino = faltando.length
          ? faltando[0].onde
          : caminhoDaDimensao(semDimensao[0]);

        await notificar(
          { rede, papeis: ["comite_administrativo", "comite_gestor"] },
          {
            tipo: "dados_faltando",
            titulo: "O que a Rede ainda não cadastrou",
            assunto: `${total} item(ns) pendente(s) — Rede ${info.sigla || rede}`,
            resumo: `${total} item(ns) da implantação ainda não foram cadastrados.`,
            corpoHtml:
              (faltando.length
                ? paragrafo(
                    "Estes itens ainda não têm nenhum registro na Rede. A ordem " +
                    "abaixo é a que funciona: cada um depende do anterior.",
                  ) +
                  grade(
                    ["O que falta", "Onde", "Por que importa"],
                    faltando.map((e) => [e.rotulo, e.onde, e.porque]),
                  )
                : "") +
              (bloqueadas.length
                ? destaque(
                    "Depois destes",
                    lista(bloqueadas.map((e) => ({
                      rotulo: e.rotulo,
                      detalhe: `espera ${e.depende}`,
                    }))),
                    "aviso",
                  )
                : "") +
              (semDimensao.length
                ? destaque(
                    semDimensao.length === DIMENSOES_ANEXO3.length
                      ? "Nenhuma das sete dimensões tem registro"
                      : `${semDimensao.length} das sete dimensões sem registro`,
                    lista(semDimensao.map((d) => ({
                      rotulo: `Dimensão ${d.num} — ${d.nome}`,
                      detalhe: urlModulo(rede, caminhoDaDimensao(d)),
                    }))),
                    "aviso",
                  ) +
                  paragrafo(
                    "Dimensão sem nenhum registro é uma frente inteira do " +
                    "Anexo III sem nada a declarar, e a avaliação da CAPES lê " +
                    "dimensão por dimensão — não o total da Rede.",
                  )
                : "") +
              paragrafo(
                "Este aviso para de chegar sozinho, item a item, conforme a " +
                "Rede cadastra.",
              ),
            link: urlModulo(rede, destino),
          },
        );
        functions.logger.info(
          `[dados-rede] ${rede}: ${faltando.length} etapa(s) e ` +
          `${semDimensao.length} dimensao(oes) sem registro`);
      } catch (e) {
        functions.logger.error(`[dados-rede] falha em ${rede}:`, e);
      }
    }
  },
);

// ══════════════════════════════════════════════════════════════════════════
// 7. O beneficiário completa a própria ficha
// ══════════════════════════════════════════════════════════════════════════

/**
 * O único aviso do sistema que NÃO vai para um membro da rede.
 *
 * A ficha do beneficiário nasce do pedido, com o que o coordenador sabe: nome,
 * e-mail e vínculo. O resto — CPF, nacionalidade, e os campos de diversidade
 * que o programa mede — é do próprio titular, e é ele quem deve declarar. Dado
 * sensível preenchido por terceiro é o que a LGPD pede para evitar.
 *
 * Ele não é usuário: não tem vínculo, não tem senha e não vê a rede. Entra por
 * link mágico no e-mail em que foi cadastrado, numa tela que só mostra o que é
 * dele — a ficha e os pedidos que o citam.
 *
 * Para de chegar quando `cadastro_completo` vira true, que é o que a tela grava
 * ao salvar.
 */
export const lembrarBeneficiarioDaFicha = onSchedule(
  { schedule: "0 10 * * 2", timeZone: FUSO, region: "us-central1" },
  async () => {
    for (const rede of await redesAtivas()) {
      try {
        const info = await getRedeInfo(rede);
        const snap = await db.collection("redes").doc(rede)
          .collection("beneficiarios")
          .where("cadastro_completo", "==", false)
          .get()
          .catch(() => null);
        if (!snap || snap.empty) continue;

        for (const d of snap.docs) {
          const b = d.data() as Record<string, unknown>;
          const email = String(b.email || "").trim();
          if (!email) continue;

          // Direto pelo mailer: `notificar()` resolve destinatário entre os
          // MEMBROS da rede, e ele não é um. Aqui o destinatário é o e-mail
          // da própria ficha, e não há aviso in-app para quem não tem sino.
          const url = urlModulo(rede, "meus-dados");
          await sendEmail(
            email,
            `Complete o seu cadastro — Rede ${info.sigla || rede}`,
            buildHtml(
              "Complete o seu cadastro",
              paragrafo(
                `${b.nome ? String(b.nome).split(" ")[0] + ", v" : "V"}ocê foi ` +
                `cadastrado como beneficiário na ${comRede(info.nome || rede)}, do ` +
                "programa CAPES-Global.edu, por quem coordena o seu tema ou projeto.",
              ) +
              paragrafo(
                "Faltam dados que só você pode informar. Alguns são exigidos na " +
                "prestação de contas; os de diversidade são opcionais, e existem " +
                "porque o programa mede inclusão — você declara só o que quiser.",
              ) +
              destaque(
                "Como entrar",
                "<p style='margin:0'>Abra o endereço abaixo e peça o link de " +
                `acesso para este mesmo e-mail (${email}). Não há senha.</p>`,
                "ok",
              ) +
              paragrafo(
                "Lá você vê a sua ficha e acompanha os pedidos feitos em seu " +
                "nome. Pedir é de quem coordena; aprovar é do Comitê " +
                "Administrativo.",
              ),
              url,
            ),
          );
        }
        functions.logger.info(
          `[beneficiario] ${rede}: ${snap.size} ficha(s) incompleta(s)`);
      } catch (e) {
        functions.logger.error(`[beneficiario] falha em ${rede}:`, e);
      }
    }
  },
);
