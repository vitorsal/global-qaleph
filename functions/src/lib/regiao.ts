/**
 * regiao.ts — Onde roda um gatilho do Firestore.
 *
 * Gatilho de documento nao e' chamado por ninguem: quem o dispara e' o proprio
 * Firestore, via Eventarc, a partir da regiao do BANCO. O banco deste projeto
 * e' `southamerica-east1`. Enquanto as sete funcoes de gatilho declaravam
 * `us-central1`, cada escrita atravessava o continente para acordar a funcao e
 * voltava para ler e gravar — dois saltos que nao existem quando as duas pontas
 * moram juntas.
 *
 * Isto NAO vale para as callables. Elas sao chamadas pelo navegador, e o front
 * fixa a regiao no `httpsCallable`; mudar a regiao delas aqui quebraria a
 * chamada do outro lado sem que teste nenhum reclamasse. Por isso a constante
 * se chama REGIAO_GATILHO, e nao REGIAO: ela responde por um tipo de funcao so'.
 *
 * As agendadas tambem ficam de fora — o Cloud Scheduler acorda a funcao onde
 * ela estiver, e nao ha salto a economizar.
 *
 * Se algum dia o banco mudar de lugar, e' este valor que acompanha. Deixar os
 * dois divergirem nao quebra nada de imediato: so' encarece cada evento, que e'
 * o tipo de custo que ninguem vai procurar depois.
 */
export const REGIAO_GATILHO = "southamerica-east1";
