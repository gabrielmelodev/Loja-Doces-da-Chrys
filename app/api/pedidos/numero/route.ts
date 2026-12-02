import { proximoNumeroPedido } from "@/lib/natal-pedidos";

export const dynamic = "force-dynamic";

const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const agora = Date.now();
  const recentes = (hits.get(ip) || []).filter((t) => agora - t < 600_000);
  if (recentes.length >= 10) {
    return Response.json(
      { erro: "Muitos pedidos em pouco tempo. Tente novamente em alguns minutos." },
      { status: 429 },
    );
  }
  hits.set(ip, [...recentes, agora]);

  try {
    return Response.json(
      { codigo: await proximoNumeroPedido() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("Não foi possível gerar o número do pedido:", e);
    return Response.json(
      { erro: "Não foi possível preparar o pedido. Tente novamente." },
      { status: 500 },
    );
  }
}
