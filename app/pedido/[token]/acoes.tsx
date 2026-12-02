"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** Atualiza a página sozinha para o cliente ver o status mudar. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => { const id = setInterval(() => { if (!document.hidden) router.refresh(); }, 20000); return () => clearInterval(id); }, [router]);
  return null;
}

type Props = { token: string; codigo: string; total: string; status: string; formaPadrao: string; avisado: boolean; pago: boolean; whatsapp: string };

export function PagamentoBotao({ token, codigo, total, status, formaPadrao, avisado, pago, whatsapp }: Props) {
  const router = useRouter();
  const [forma, setForma] = useState(["Pix", "Dinheiro", "Cartão"].includes(formaPadrao) ? formaPadrao : "Pix");
  const [erro, setErro] = useState("");
  const [busy, setBusy] = useState(false);
  if (pago) return <p className="pd-ok">✅ Pagamento confirmado pela loja. Obrigada!</p>;
  if (avisado) return <p className="pd-ok">💰 Aviso de pagamento enviado. Aguarde a confirmação da loja.</p>;
  if (!["saiu para entrega", "entregue"].includes(status)) return <p className="pd-muted">O pagamento é feito após a entrega. O botão de aviso libera quando o pedido sair para entrega.</p>;
  async function avisar() {
    setBusy(true); setErro("");
    const popup = window.open("about:blank", "_blank");
    const r = await fetch("/api/pedido-pagamento", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, forma }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) { popup?.close(); setErro(d.erro || "Não foi possível avisar."); return; }
    const url = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Olá! Já fiz o pagamento do pedido ${codigo} (${total}) por ${forma}.${forma === "Pix" ? " Segue o comprovante:" : ""}`)}`;
    if (popup) popup.location.href = url; else window.location.href = url;
    router.refresh();
  }
  return (
    <div>
      <label className="pd-field">Como você pagou?
        <select value={forma} onChange={(e) => setForma(e.target.value)}><option>Pix</option><option>Dinheiro</option><option>Cartão</option></select>
      </label>
      <button className="pd-btn" disabled={busy} onClick={avisar}>{busy ? "Enviando…" : "💰 Avisar que já paguei"}</button>
      {erro && <p className="adm-err">{erro}</p>}
    </div>
  );
}
