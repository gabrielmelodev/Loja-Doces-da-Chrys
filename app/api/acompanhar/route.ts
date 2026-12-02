import { listarPedidos } from "@/lib/db";

export const dynamic = "force-dynamic";
const hits = new Map<string, number[]>();
/** Chave do telefone: DDD + últimos 8 dígitos (ignora +55 e o 9 extra). */
const chave = (t: string) => { let d = t.replace(/\D/g, ""); if (d.startsWith("55") && d.length > 11) d = d.slice(2); return d.slice(0, 2) + d.slice(-8); };

/**
 * Consulta pelo telefone. Sem o código do pedido, devolve só o andamento (sem endereço e sem link).
 * Com telefone + código corretos, devolve também o token da página completa do pedido.
 */
export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim(), agora = Date.now();
  const rec = (hits.get(ip) || []).filter((t) => agora - t < 600000);
  if (rec.length >= 20) return Response.json({ erro: "Muitas consultas. Tente de novo em alguns minutos." }, { status: 429 });
  hits.set(ip, [...rec, agora]);
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const tel = String(b.telefone || ""), codigo = String(b.codigo || "").trim().toUpperCase();
  if (tel.replace(/\D/g, "").length < 10) return Response.json({ erro: "Digite o telefone com DDD." }, { status: 400 });
  const k = chave(tel);
  const lista = (await listarPedidos()).filter((p) => chave(p.cliente.telefone) === k).slice(0, 10);
  return Response.json(lista.map((p) => ({
    codigo: p.codigo, status: p.status, data: p.data, hora: p.hora, tipo: p.entrega.tipo, total: p.total,
    saida: p.saida ? { entregador: p.saida.entregador, previsao: p.saida.previsao, mensagem: p.saida.mensagem } : null,
    pago: !!p.pago, avisouPagamento: !!p.avisoPagamento,
    token: codigo && codigo === p.codigo ? p.token : null,
  })));
}
