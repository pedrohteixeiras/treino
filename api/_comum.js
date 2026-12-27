// Funções compartilhadas dos avisos. Arquivos com "_" não viram rota no Vercel.
import { createHash } from "node:crypto";
import * as webpush from "web-push";

const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
export const configurado = !!(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
export const temBlob = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
if (configurado) webpush.setVapidDetails("https://github.com/pedrohteixeiras/treino", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

// só os serviços oficiais de notificação: impede usar a função para acessar outros endereços
const SERVICOS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
export function subValida(s) {
  try {
    const u = new URL(s.endpoint);
    return u.protocol === "https:" && s.endpoint.length < 1000 && SERVICOS.some(r => r.test(u.hostname))
      && typeof s.keys.p256dh === "string" && typeof s.keys.auth === "string" && s.keys.p256dh.length < 200 && s.keys.auth.length < 100;
  } catch { return false; }
}
export const limpa = s => ({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } });
export const hash = s => createHash("sha256").update(s.endpoint).digest("hex").slice(0, 40);
export const enviar = (sub, aviso, ttl) => webpush.sendNotification(limpa(sub), JSON.stringify(aviso), { TTL: ttl, urgency: "high" });
export const json = (corpo, status = 200) => Response.json(corpo, { status, headers: { "cache-control": "no-store" } });

// ---- lembrete da semana (segunda a domingo) ----
const DIA = 864e5;
export const hojeSP = (agora = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
// Chamado à noite. Avisa quando sobra no máximo 1 dia de folga para bater a meta; null = não precisa avisar.
export function lembrete({ meta, treinos }, hoje) {
  const t = Date.parse(hoje + "T00:00:00Z"), dow = (new Date(t).getUTCDay() + 6) % 7;
  const segunda = new Date(t - dow * DIA).toISOString().slice(0, 10);
  const feitos = treinos.filter(d => d >= segunda && d <= hoje).length;
  const faltam = meta - feitos, dias = 6 - dow; // dias que ainda sobram, sem contar hoje
  if (faltam <= 0 || dias === 0 || dias > faltam + 1) return null;
  const tr = n => `${n} ${n === 1 ? "treino" : "treinos"}`;
  const texto = faltam > dias
    ? `Você fez ${feitos} de ${meta}. A meta não fecha mais, mas ainda dá para salvar ${tr(dias)}. Que tal amanhã?`
    : `Você fez ${feitos} de ${meta}. ${faltam === 1 ? "Falta" : "Faltam"} ${tr(faltam)} e ${dias === 1 ? "só resta amanhã" : `restam ${dias} dias`}. Separe um horário para amanhã.`;
  return { titulo: "Sua semana de treino", texto, tag: "semana" };
}
