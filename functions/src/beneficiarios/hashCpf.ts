/**
 * hashCpf (callable) — gera HMAC-SHA-256 do CPF para armazenamento seguro.
 *
 * Regras invioláveis (Entrega 3, Onda 1):
 *   1. O CPF em claro NUNCA é persistido no Firestore nem logado.
 *   2. A chave secreta do HMAC fica em Firebase Secret Manager (não no código).
 *   3. Retorna apenas o hash (hex) e os 2 últimos dígitos (para display).
 *
 * Payload:
 *   { cpf: string }  // CPF em claro, com ou sem máscara (será sanitizado)
 *
 * Retorno:
 *   { hash: string, ultimos2: string }
 *
 * Erros:
 *   - unauthenticated: sem login
 *   - invalid-argument: CPF vazio, com formato inválido ou dígitos verificadores incorretos
 *   - resource-exhausted: rate limit (> 20 chamadas/min por usuário)
 *   - failed-precondition: segredo HMAC não configurado no ambiente
 *
 * Rotação:
 *   A chave secreta é versionável via Secret Manager (versions). Quando rotacionar,
 *   a versão nova entra em vigor em todos os novos cadastros. Beneficiários antigos
 *   mantêm o hash anterior — o matching por hash só colide se o CPF for o mesmo
 *   e a versão da chave também. Rotação futura implicará rehashear os existentes
 *   via script de migração (fora de escopo desta entrega).
 */

import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { createHmac } from "crypto";
import { db } from "../lib/firebase";

const CPF_HMAC_KEY = defineSecret("CAPES_GLOBAL_CPF_HMAC_KEY");

const RATE_LIMIT_JANELA_MS = 60_000;
const RATE_LIMIT_MAX = 20;

interface Payload {
  cpf: string;
}

function sanitizarCpf(raw: string): string {
  return (raw || "").replace(/\D/g, "");
}

function cpfTemDigitosVerificadoresValidos(cpf: string): boolean {
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  const calcDigito = (base: string, pesoInicial: number): number => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) {
      soma += parseInt(base[i], 10) * (pesoInicial - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = calcDigito(cpf.substring(0, 9), 10);
  if (d1 !== parseInt(cpf[9], 10)) return false;
  const d2 = calcDigito(cpf.substring(0, 10), 11);
  return d2 === parseInt(cpf[10], 10);
}

async function conferirRateLimit(uid: string): Promise<void> {
  const ref = db.collection("rate_limits").doc(`${uid}_hashCpf`);
  const agora = Date.now();
  const janelaInicio = agora - RATE_LIMIT_JANELA_MS;

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const dados = snap.exists ? snap.data() : null;
    const chamadas: number[] = (dados?.chamadas || []).filter((t: number) => t > janelaInicio);
    if (chamadas.length >= RATE_LIMIT_MAX) {
      throw new HttpsError("resource-exhausted", "Muitas requisições. Tente novamente em instantes.");
    }
    chamadas.push(agora);
    tx.set(ref, { chamadas, atualizado_em: Timestamp.now() }, { merge: true });
  });
}

export const hashCpf = onCall<Payload>(
  { region: "us-central1", maxInstances: 10, secrets: [CPF_HMAC_KEY] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Login necessário.");
    }

    const cpf = sanitizarCpf(request.data?.cpf || "");
    if (!cpf) {
      throw new HttpsError("invalid-argument", "CPF não informado.");
    }
    if (!cpfTemDigitosVerificadoresValidos(cpf)) {
      throw new HttpsError("invalid-argument", "CPF inválido.");
    }

    await conferirRateLimit(request.auth.uid);

    const chave = CPF_HMAC_KEY.value();
    if (!chave) {
      throw new HttpsError("failed-precondition", "Segredo HMAC não configurado no ambiente.");
    }

    const hash = createHmac("sha256", chave).update(cpf).digest("hex");
    const ultimos2 = cpf.slice(-2);

    // registrar_em sem dados sensíveis — só uid + timestamp, para auditoria mínima
    await db.collection("audit_hashCpf").add({
      uid: request.auth.uid,
      em: FieldValue.serverTimestamp(),
    });

    return { hash, ultimos2 };
  }
);
