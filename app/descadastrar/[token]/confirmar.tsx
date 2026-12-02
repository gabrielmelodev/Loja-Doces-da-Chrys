"use client";
import { useState } from "react";

export default function Confirmar({ token, jaSaiu }: { token: string; jaSaiu: boolean }) {
  const [estado, setEstado] = useState<"inicial" | "enviando" | "feito" | "erro">(jaSaiu ? "feito" : "inicial");
  async function confirmar() {
    setEstado("enviando");
    try {
      const r = await fetch("/api/descadastrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
      setEstado(r.ok ? "feito" : "erro");
    } catch { setEstado("erro"); }
  }
  if (estado === "feito") return <p role="status" className="mt-8 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">Pronto! Você não receberá mais ofertas da Doces da Chrys.</p>;
  return (
    <div className="mt-8">
      <button type="button" onClick={confirmar} disabled={estado === "enviando"}
        className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#E27889] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#d4667a] disabled:opacity-60">
        {estado === "enviando" ? "Enviando…" : "Sim, parar de receber ofertas"}
      </button>
      {estado === "erro" && <p role="alert" className="mt-3 text-sm text-red-600">Não foi possível agora. Tente novamente ou fale com a gente no WhatsApp.</p>}
    </div>
  );
}
