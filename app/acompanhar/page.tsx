"use client";
import { useEffect, useState } from "react";

type Resumo = { codigo: string; status: string; data: string; hora: string; tipo: string; total: number; saida: { entregador?: string; previsao?: string; mensagem?: string } | null; pago: boolean; avisouPagamento: boolean; token: string | null };
const brl = (n: number) => "R$ " + n.toFixed(2).replace(".", ",");
const dia = (d: string) => d.split("-").reverse().join("/");

export default function Acompanhar() {
  const [tel, setTel] = useState("");
  const [codigo, setCodigo] = useState("");
  const [lista, setLista] = useState<Resumo[] | null>(null);
  const [erro, setErro] = useState("");
  const [ultimo, setUltimo] = useState<{ codigo: string; link: string } | null>(null);
  useEffect(() => { try { setTel(localStorage.getItem("doces-telefone") || ""); const u = localStorage.getItem("doces-ultimo-pedido"); if (u) setUltimo(JSON.parse(u)); } catch {} }, []);
  async function buscar(e?: React.FormEvent) {
    e?.preventDefault(); setErro("");
    const r = await fetch("/api/acompanhar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ telefone: tel, codigo }) });
    const d = await r.json();
    if (r.ok) { setLista(d); try { localStorage.setItem("doces-telefone", tel); } catch {} } else setErro(d.erro || "Não foi possível consultar.");
  }
  return (
    <main className="pd">
      <p className="pd-kicker">Doces da Chrys</p>
      <h1>Acompanhar pedido</h1>
      <p className="pd-sub">Digite o telefone usado na encomenda para ver o andamento.</p>
      {ultimo && <p><a className="pd-btn" href={ultimo.link}>Abrir meu último pedido ({ultimo.codigo})</a></p>}
      <form className="pd-box" onSubmit={buscar}>
        <label className="pd-field">Telefone com DDD<input inputMode="tel" autoComplete="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="(61) 9 9999-9999" /></label>
        <label className="pd-field">Código do pedido (opcional, para ver endereço e pagamento)<input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex.: CH1A2B3C" autoCapitalize="characters" /></label>
        <button className="pd-btn" type="submit">Ver meus pedidos</button>
        {erro && <p className="adm-err">{erro}</p>}
      </form>
      {lista && lista.length === 0 && <p>Não encontramos pedidos para este telefone.</p>}
      {lista?.map((p) => (
        <section className="pd-box" key={p.codigo}>
          <h2>Pedido {p.codigo}</h2>
          <p><b className="pd-status">{p.status}</b> · para {dia(p.data)} às {p.hora} · {p.tipo} · {brl(p.total)}</p>
          {p.status === "saiu para entrega" && <p>🛵 Seu pedido saiu para entrega!{p.saida?.entregador ? ` Entregador: ${p.saida.entregador}.` : ""}{p.saida?.previsao ? ` Previsão: ${p.saida.previsao}.` : ""}</p>}
          {p.pago ? <p>✅ Pagamento confirmado</p> : p.avisouPagamento ? <p>💰 Aviso de pagamento enviado, aguardando a loja confirmar.</p> : null}
          {p.token ? <a className="pd-btn" href={`/pedido/${p.token}`}>Ver detalhes e pagamento</a> : <small>Informe o código do pedido acima para ver os detalhes.</small>}
        </section>
      ))}
    </main>
  );
}
