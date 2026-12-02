import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarLead } from "@/lib/db";
import { cupomPublico } from "@/lib/leads";
import { WHATSAPP } from "@/lib/paths";
import CupomAcoes from "@/app/components/cupom-acoes";
import CupomTicket from "@/app/components/cupom-ticket";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Seu cupom · Doces da Chrys", robots: { index: false, follow: false } };

const ESTADOS = {
  valido: { texto: "Válido", cor: "bg-emerald-100 text-emerald-800" },
  usado: { texto: "Já utilizado", cor: "bg-slate-200 text-slate-700" },
  expirado: { texto: "Vencido", cor: "bg-red-100 text-red-800" },
} as const;

export default async function CupomPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lead = await buscarLead(token).catch(() => null);
  if (!lead) notFound();
  const c = cupomPublico(lead), est = ESTADOS[c.estado];
  const msg = encodeURIComponent(`Olá! Quero usar meu cupom ${c.codigo} da Doces da Chrys.`);
  return (
    <div className="min-h-dvh w-full bg-[#FFF7F2] font-sans text-slate-800">
      <main className="mx-auto max-w-md px-5 py-10">
        <p className="text-center text-[11px] font-bold uppercase tracking-[0.17em] text-[#E27889]">Doces da Chrys</p>
        <h1 className="mt-2 text-center font-serif text-4xl text-[#B8475A]">Seu cupom{c.nome ? `, ${c.nome}` : ""}</h1>

        <div className="mt-7">
          <CupomTicket codigo={c.codigo} descricao={c.descricao} validadeBr={c.validadeBr} selo={est} />
        </div>

        {c.estado === "valido" && (
          <>
            <CupomAcoes cupom={{ codigo: c.codigo, descricao: c.descricao, validadeBr: c.validadeBr, nome: c.nome }} />
            <a href={`https://wa.me/${WHATSAPP}?text=${msg}`} target="_blank" rel="noopener noreferrer"
               className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-[#1faa59] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#188f4a]">
              Usar meu cupom no WhatsApp
            </a>
          </>
        )}
        <p className="mt-6 text-center text-xs text-slate-400">
          Uso único, um cupom por cliente. Válido conforme as condições da promoção. <a className="underline" href="/politica-de-privacidade">Política de Privacidade</a>
        </p>
      </main>
    </div>
  );
}
