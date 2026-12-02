import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buscarLead } from "@/lib/db";
import { primeiroNome } from "@/lib/validacao";
import Confirmar from "./confirmar";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Parar de receber ofertas · Doces da Chrys", robots: { index: false, follow: false } };

export default async function Descadastrar({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const lead = await buscarLead(token).catch(() => null);
  if (!lead) notFound();
  return (
    <div className="min-h-dvh w-full bg-[#FFF7F2] font-sans text-slate-800">
      <main className="mx-auto max-w-md px-5 py-14 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#E27889]">Doces da Chrys</p>
        <h1 className="mt-2 font-serif text-3xl text-[#B8475A]">Parar de receber ofertas</h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          {primeiroNome(lead.nome)}, se você não quer mais receber ofertas e novidades da gente, confirme abaixo.
          Seu cupom já emitido continua valendo.
        </p>
        <Confirmar token={token} jaSaiu={!!lead.optout} />
        <p className="mt-8 text-xs text-slate-400"><a className="underline" href="/politica-de-privacidade">Política de Privacidade</a></p>
      </main>
    </div>
  );
}
