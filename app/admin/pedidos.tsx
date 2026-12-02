"use client";
import { useCallback, useEffect, useState } from "react";
import { STATUS, type Pedido } from "@/lib/types";

const brl = (n: number) => "R$ " + n.toFixed(2).replace(".", ",");
const fone = (t: string) => {
  const d = t.replace(/\D/g, "");
  return d.length <= 11 ? `55${d}` : d;
};
const dia = (d: string) => d.split("-").reverse().join("/");
type Saida = {
  token: string;
  entregador: string;
  previsao: string;
  mensagem: string;
};

export default function Pedidos({ senha }: { senha: string }) {
  const [lista, setLista] = useState<Pedido[]>([]);
  const [pix, setPix] = useState("");
  const [erro, setErro] = useState("");
  const [todos, setTodos] = useState(false);
  const [saida, setSaida] = useState<Saida | null>(null);
  const H = { "x-admin-password": senha, "Content-Type": "application/json" };
  const carregar = useCallback(async () => {
    const r = await fetch("/api/pedidos", {
      headers: { "x-admin-password": senha },
      cache: "no-store",
    });
    const d = await r.json();
    if (r.ok) {
      setLista(d.pedidos);
      setPix(d.pix || "");
      setErro("");
    } else setErro(d.erro || "Não foi possível carregar os pedidos.");
  }, [senha]);
  useEffect(() => {
    carregar();
    const id = setInterval(carregar, 30000);
    return () => clearInterval(id);
  }, [carregar]);
  async function enviar(corpo: Record<string, unknown>) {
    const r = await fetch("/api/pedidos", {
      method: "PATCH",
      headers: H,
      body: JSON.stringify(corpo),
    });
    if (!r.ok) setErro((await r.json()).erro || "Falha ao salvar.");
    carregar();
  }
  function trocarStatus(p: Pedido, status: string) {
    if (status === "saiu para entrega" && p.entrega.tipo === "Entrega")
      setSaida({
        token: p.token,
        entregador: p.saida?.entregador || "",
        previsao: p.saida?.previsao || "",
        mensagem: p.saida?.mensagem || "",
      });
    else enviar({ token: p.token, status });
  }
  async function confirmarSaida() {
    if (!saida) return;
    const { token, ...s } = saida;
    await enviar({ token, status: "saiu para entrega", saida: s });
    setSaida(null);
  }

  const abertos = lista.filter(
    (p) =>
      !["entregue", "cancelado"].includes(p.status) ||
      (p.status === "entregue" && !p.pago),
  );
  const emProducao = lista.filter(
    (p) => !["entregue", "cancelado"].includes(p.status),
  );
  const mostrar = todos ? lista : abertos;
  const resumo = new Map<string, number>();
  emProducao.forEach((p) =>
    p.itens.forEach((i) => {
      const k = `${i.categoriaNome} de ${i.sabor} (${i.tamanho})`;
      resumo.set(k, (resumo.get(k) || 0) + 1);
    }),
  );
  const aReceber = lista
    .filter((p) => p.status === "entregue" && !p.pago)
    .reduce((s, p) => s + p.total, 0);

  return (
    <>
      <header className="adm-top">
        <button className="adm-link" onClick={carregar}>
          Atualizar
        </button>
      </header>
      {erro && <p className="adm-err">{erro}</p>}
      {resumo.size > 0 && (
        <section className="adm-card">
          <h2 className="adm-h2">
            Resumo de produção ({emProducao.length} pedidos em aberto)
          </h2>
          <ul className="adm-sum">
            {[...resumo].sort().map(([k, n]) => (
              <li key={k}>
                <b>{n}×</b> {k}
              </li>
            ))}
          </ul>
        </section>
      )}
      {aReceber > 0 && (
        <p className="adm-ok">
          💰 A receber de pedidos entregues: {brl(aReceber)}
        </p>
      )}
      <div className="adm-row">
        <button
          className={`adm-btn alt${todos ? "" : " on"}`}
          onClick={() => setTodos(false)}
        >
          Em aberto
        </button>
        <button
          className={`adm-btn alt${todos ? " on" : ""}`}
          onClick={() => setTodos(true)}
        >
          Todos
        </button>
      </div>
      {mostrar.length === 0 && !erro && <p>Nenhum pedido por aqui ainda.</p>}
      {mostrar.map((p) => {
        const link = `${location.origin}/pedido/${p.token}`;
        const nome = p.cliente.nome.split(" ")[0];
        const pixTxt = pix && p.pagamento === "Pix" ? ` Chave Pix: ${pix}` : "";
        const aviso =
          p.status === "saiu para entrega"
            ? `🛵 Olá, ${nome}! Seu pedido ${p.codigo} saiu para entrega.${p.saida?.entregador ? ` Entregador: ${p.saida.entregador}.` : ""}${p.saida?.previsao ? ` Previsão: ${p.saida.previsao}.` : ""}${p.saida?.mensagem ? `\n${p.saida.mensagem}` : ""}\n💳 O pagamento (${p.pagamento}) é na entrega: ${brl(p.total)}.${pixTxt}\nAcompanhe: ${link}`
            : `Olá, ${nome}! Seu pedido ${p.codigo} da Doces da Chrys está: ${p.status}. Acompanhe: ${link}`;
        const cobranca = `Olá, ${nome}! Passando para lembrar do pagamento do pedido ${p.codigo}: ${brl(p.total)} (${p.pagamento}).${pixTxt} Obrigada!`;
        const wa = (t: string) =>
          `https://wa.me/${fone(p.cliente.telefone)}?text=${encodeURIComponent(t)}`;
        return (
          <article className="adm-card" key={p.token}>
            <div className="adm-row">
              <div style={{ flex: "1 1 200px" }}>
                <strong>{p.codigo}</strong> · {p.cliente.nome}
                <br />
                <small>
                  Para {dia(p.data)} às {p.hora} · {p.entrega.tipo} ·{" "}
                  {p.pagamento} · {brl(p.total)}
                </small>
              </div>
              <label>
                Status
                <select
                  value={p.status}
                  onChange={(e) => trocarStatus(p, e.target.value)}
                >
                  {STATUS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
            {saida?.token === p.token && (
              <div className="adm-saida">
                <strong>🛵 Saída para entrega</strong>
                <div className="adm-row">
                  <label>
                    Entregador
                    <input
                      value={saida.entregador}
                      onChange={(e) =>
                        setSaida({ ...saida, entregador: e.target.value })
                      }
                      placeholder="Nome (opcional)"
                    />
                  </label>
                  <label>
                    Previsão de chegada
                    <input
                      value={saida.previsao}
                      onChange={(e) =>
                        setSaida({ ...saida, previsao: e.target.value })
                      }
                      placeholder="Ex.: 15 min ou 14:30"
                    />
                  </label>
                </div>
                <label>
                  Recado para o cliente
                  <input
                    value={saida.mensagem}
                    onChange={(e) =>
                      setSaida({ ...saida, mensagem: e.target.value })
                    }
                    placeholder="Ex.: Chegando! Pode ir até o portão."
                  />
                </label>
                <div className="adm-row">
                  <button className="adm-btn" onClick={confirmarSaida}>
                    Confirmar saída
                  </button>
                  <button className="adm-link" onClick={() => setSaida(null)}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}
            <ul className="adm-sum">
              {p.itens.map((i, k) => (
                <li key={k}>
                  {i.categoriaNome} de {i.sabor} ({i.tamanho})
                </li>
              ))}
            </ul>
            {p.entrega.tipo === "Entrega" && (
              <p>
                📍 {p.entrega.rua}, {p.entrega.numero} — {p.entrega.bairro}
                {p.entrega.complemento ? `, ${p.entrega.complemento}` : ""}
                {p.entrega.referencia ? ` (ref.: ${p.entrega.referencia})` : ""}
              </p>
            )}
            {p.saida && p.status === "saiu para entrega" && (
              <p>
                🛵 {p.saida.entregador || "Entregador"} · previsão{" "}
                {p.saida.previsao || "—"}
              </p>
            )}
            {p.presente && (
              <p>
                🎁 Para {p.presente.para || "—"}: “{p.presente.mensagem}”
              </p>
            )}
            {p.observacao && <p>📝 {p.observacao}</p>}
            {p.pago ? (
              <p className="adm-ok">✅ Pago</p>
            ) : p.avisoPagamento ? (
              <p className="adm-warn">
                💰 O cliente avisou que pagou ({p.avisoPagamento.forma}).
                Confira e confirme abaixo.
              </p>
            ) : null}
            <div className="adm-row">
              {p.entrega.mapsUrl && (
                <a
                  className="adm-link"
                  href={p.entrega.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir no Maps
                </a>
              )}
              <a
                className="adm-link"
                href={wa(aviso)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {p.status === "saiu para entrega"
                  ? "Avisar que saiu para entrega"
                  : "Avisar cliente no WhatsApp"}
              </a>
              <a
                className="adm-link"
                href={link}
                target="_blank"
                rel="noopener noreferrer"
              >
                Página do pedido
              </a>
              {!p.pago && p.status !== "cancelado" && (
                <a
                  className="adm-link"
                  href={wa(cobranca)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Cobrar no WhatsApp
                </a>
              )}
              {p.status !== "cancelado" && (
                <button
                  className="adm-btn alt"
                  onClick={() => enviar({ token: p.token, pago: !p.pago })}
                >
                  {p.pago ? "Desfazer pago" : "Marcar como pago"}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </>
  );
}
