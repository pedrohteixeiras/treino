// Guarda só o necessário para o lembrete: endereço de notificação, meta e datas dos treinos recentes.
import { put, del } from "@vercel/blob";
import { configurado, temBlob, subValida, limpa, hash, json } from "./_comum.js";

export async function POST(req) {
  if (!configurado || !temBlob) return json({ erro: "lembrete não configurado" }, 503);
  const b = await req.json().catch(() => null);
  if (!b || !subValida(b.sub)) return json({ erro: "pedido inválido" }, 400);
  const c = `semana/${hash(b.sub)}.json`;
  if (b.apagar) { await del(c).catch(() => {}); return json({ ok: true }); }
  if (!(Number.isInteger(b.meta) && b.meta >= 1 && b.meta <= 7) || !Array.isArray(b.treinos) || b.treinos.length > 60
    || b.treinos.some(d => !/^\d{4}-\d{2}-\d{2}$/.test(d))) return json({ erro: "pedido inválido" }, 400);
  await put(c, JSON.stringify({ sub: limpa(b.sub), meta: b.meta, treinos: b.treinos }),
    { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
  return json({ ok: true });
}
