// Chamado pelo Vercel Cron uma vez por dia, à noite (vercel.json: 23h UTC = 20h em São Paulo).
import { list, get, del } from "@vercel/blob";
import { configurado, temBlob, enviar, json, hojeSP, lembrete } from "./_comum.js";

export async function GET(req) {
  const seg = process.env.CRON_SECRET;
  if (!seg || req.headers.get("authorization") !== `Bearer ${seg}`) return json({ erro: "não autorizado" }, 401);
  if (!configurado || !temBlob) return json({ erro: "lembrete não configurado" }, 503);
  const { blobs } = await list({ prefix: "semana/", limit: 20 });
  let enviados = 0;
  for (const b of blobs) {
    try {
      const r = await get(b.pathname, { access: "private", useCache: false }); if (!r) continue;
      const d = await new Response(r.stream).json(), aviso = lembrete(d, hojeSP());
      if (aviso) { await enviar(d.sub, aviso, 3 * 3600); enviados++; }
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await del(b.pathname).catch(() => {});
      else console.error("lembrete", e.statusCode || e.message);
    }
  }
  return json({ ok: true, enviados });
}
