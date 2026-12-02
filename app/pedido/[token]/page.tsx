import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarPedido } from "@/lib/db";
import { WHATSAPP } from "@/lib/paths";
import { AutoRefresh, PagamentoBotao } from "./acoes";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Seu pedido · Doces da Chrys", robots: { index: false, follow: false } };

const brl = (n: number) => "R$ " + n.toFixed(2).replace(".", ",");
const dia = (d: string) => d.split("-").reverse().join("/");
const hora = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "");

export default async function PedidoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await buscarPedido(token);
  if (!p) notFound();
  const passos = ["novo", "confirmado", "em preparo", "pronto", ...(p.entrega.tipo === "Entrega" ? ["saiu para entrega"] : []), "entregue"];
  const atual = passos.indexOf(p.status);
  const quando = (s: string) => hora(s === "novo" ? p.criadoEm : [...(p.historico || [])].reverse().find((h) => h.status === s)?.em);
  const e = p.entrega, pix = process.env.PIX_CHAVE;
  return (
    <main className="pd">
      <AutoRefresh />
      <p className="pd-kicker">Doces da Chrys</p>
      <h1>Pedido {p.codigo}</h1>
      <p className="pd-sub">{p.cliente.nome} · para {dia(p.data)} às {p.hora} · {e.tipo}</p>
      {p.status === "saiu para entrega" && (
        <section className="pd-saida" role="status">
          <h2>🛵 Seu pedido saiu para entrega!</h2>
          {p.saida?.entregador && <p>Entregador: <b>{p.saida.entregador}</b></p>}
          {p.saida?.previsao && <p>Previsão de chegada: <b>{p.saida.previsao}</b></p>}
          {p.saida?.mensagem && <p>{p.saida.mensagem}</p>}
        </section>
      )}
      {p.status === "cancelado" ? <p className="pd-cancel">Pedido cancelado</p> : (
        <ol className="pd-steps" aria-label="Andamento do pedido">
          {passos.map((s, i) => <li key={s} className={i <= atual ? "on" : ""}><span>{s}</span><small>{i <= atual ? quando(s) : ""}</small></li>)}
        </ol>
      )}
      {e.tipo === "Entrega" && (
        <section className="pd-box">
          <h2>📍 Endereço de entrega</h2>
          <p>{e.rua}, {e.numero} — {e.bairro}{e.complemento ? `, ${e.complemento}` : ""}{e.referencia ? <><br />Referência: {e.referencia}</> : null}</p>
          {e.mapsUrl && <a className="pd-btn" href={e.mapsUrl} target="_blank" rel="noopener noreferrer">Abrir no Google Maps</a>}
        </section>
      )}
      <section className="pd-box">
        <h2>Itens</h2>
        <ul>{p.itens.map((i, k) => <li key={k}><span>{i.categoriaNome} de {i.sabor} ({i.tamanho})</span><b>{brl(i.preco)}</b></li>)}</ul>
        <p className="pd-tot">Entrega: {brl(p.taxa)} · <strong>Total {brl(p.total)}</strong></p>
      </section>
      {p.status !== "cancelado" && (
        <section className="pd-box">
          <h2>💳 Pagamento na entrega</h2>
          <p>Forma escolhida: <b>{p.pagamento}</b>. O pagamento é feito somente depois que você receber o pedido.</p>
          {pix && p.pagamento === "Pix" && <p>Chave Pix: <b>{pix}</b></p>}
          <PagamentoBotao token={p.token} codigo={p.codigo} total={brl(p.total)} status={p.status} formaPadrao={p.pagamento} avisado={!!p.avisoPagamento} pago={!!p.pago} whatsapp={WHATSAPP} />
        </section>
      )}
      {p.presente && <section className="pd-box"><h2>🎁 Cartão de Natal</h2><p><b>Para {p.presente.para || "você"}:</b> {p.presente.mensagem}</p></section>}
      <a className="pd-btn alt" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Olá! Sobre o pedido ${p.codigo}`)}`} target="_blank" rel="noopener noreferrer">Falar com a Chrys no WhatsApp</a>
      <p><a className="pd-muted" href="/acompanhar">Ver outros pedidos</a></p>
    </main>
  );
}
