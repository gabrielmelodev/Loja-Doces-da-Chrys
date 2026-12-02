"use client";

import { useState } from "react";
import { baixarPdf, compartilharImagem, salvarImagem, type CupomArte, type Resultado } from "@/lib/cupom-arte";

const botao =
  "inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#E27889] bg-white px-4 py-2.5 text-sm font-semibold text-[#B8475A] transition hover:bg-[#E27889]/5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#E27889]/25 disabled:opacity-60";
const botaoCheio =
  "inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#E27889] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d4667a] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#E27889]/40 disabled:opacity-60";

/** Botões para salvar o cupom na galeria, baixar em PDF, compartilhar e copiar o código. */
export default function CupomAcoes({ cupom, link }: { cupom: CupomArte; link?: string }) {
  const [busy, setBusy] = useState<"" | "img" | "pdf" | "share">("");
  const [aviso, setAviso] = useState("");

  async function rodar(tipo: "img" | "pdf" | "share", fn: () => Promise<Resultado>) {
    if (busy) return;
    setBusy(tipo); setAviso("");
    try {
      const r = await fn();
      if (r === "baixado") setAviso(tipo === "pdf" ? "PDF baixado. Procure na pasta Downloads/Arquivos." : "Imagem baixada. Ela fica na galeria ou na pasta Downloads, conforme o aparelho.");
      else if (r === "compartilhado") setAviso(tipo === "pdf" ? "Pronto!" : "Pronto! Escolha “Salvar imagem” para guardar na galeria.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível gerar o arquivo. Tente de novo.");
    } finally { setBusy(""); }
  }

  async function copiarLink() {
    if (!link) return;
    try { await navigator.clipboard.writeText(link); setAviso("Link do cupom copiado!"); }
    catch { setAviso("Não foi possível copiar. Selecione e copie o link manualmente."); }
  }

  return (
    <div className="mt-5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" className={botaoCheio} disabled={!!busy} onClick={() => rodar("img", () => salvarImagem(cupom))}>
          {busy === "img" ? "Gerando…" : "Salvar na galeria"}
        </button>
        <button type="button" className={botao} disabled={!!busy} onClick={() => rodar("pdf", () => baixarPdf(cupom))}>
          {busy === "pdf" ? "Gerando…" : "Baixar PDF"}
        </button>
      </div>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <button type="button" className={botao} disabled={!!busy} onClick={() => rodar("share", () => compartilharImagem(cupom))}>
          {busy === "share" ? "Abrindo…" : "Compartilhar"}
        </button>
        {link && <button type="button" className={botao} onClick={copiarLink}>Copiar link do cupom</button>}
      </div>
      <p aria-live="polite" className="mt-3 min-h-[1.25rem] text-xs text-slate-500">{aviso}</p>
    </div>
  );
}
