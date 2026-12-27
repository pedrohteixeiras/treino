// Fim do descanso: responde na hora, espera o tempo pedido e manda a notificação.
import { waitUntil } from "@vercel/functions";
import { put, get, del } from "@vercel/blob";
import { configurado, temBlob, subValida, hash, enviar, json } from "./_comum.js";

const cancelados = new Set(); // atalho quando a mesma instância atende o cancelamento
const caminho = (sub, id) => `cancelados/${hash(sub)}/${id}`;

export async function POST(req) {
  if (!configurado) return json({ erro: "avisos não configurados" }, 503);
  const b = await req.json().catch(() => null);
  if (!b || !subValida(b.sub) || !/^[a-z0-9]{6,40}$/.test(b.id || "")) return json({ erro: "pedido inválido" }, 400);
  const c = caminho(b.sub, b.id);
  if (b.cancelar) {
    cancelados.add(c); setTimeout(() => cancelados.delete(c), 60e3).unref();
    if (temBlob) await put(c, "1", { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "text/plain" }).catch(() => {});
    return json({ ok: true });
  }
  if (!(Number.isInteger(b.seg) && b.seg >= 1 && b.seg <= 55)) return json({ erro: "tempo inválido" }, 400);
  waitUntil((async () => {
    await new Promise(r => setTimeout(r, b.seg * 1000));
    if (cancelados.delete(c)) { if (temBlob) await del(c).catch(() => {}); return; }
    if (temBlob && await get(c, { access: "private", useCache: false }).catch(() => null)) { await del(c).catch(() => {}); return; }
    await enviar(b.sub, { titulo: "Descanso acabou", texto: "Hora da próxima série.", tag: "descanso" }, 15);
  })().catch(e => console.error("descanso", e.statusCode || e.message)));
  return json({ ok: true }, 202);
}
