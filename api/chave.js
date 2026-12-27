import { configurado, temBlob, json } from "./_comum.js";
export function GET() {
  if (!configurado) return json({ erro: "avisos não configurados" }, 503);
  return json({ chave: process.env.VAPID_PUBLIC_KEY, semana: temBlob && !!process.env.CRON_SECRET });
}
