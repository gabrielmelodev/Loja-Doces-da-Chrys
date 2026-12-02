/** Cupom em formato de ticket, usado na tela de sucesso e na página do cupom. */
export default function CupomTicket({ codigo, descricao, validadeBr, selo }: {
  codigo: string; descricao: string; validadeBr?: string; selo?: { texto: string; cor: string };
}) {
  return (
    <div className="overflow-hidden rounded-2xl bg-white text-center shadow-lg shadow-[#B8475A]/15 ring-1 ring-[#E27889]/30">
      <div className="bg-gradient-to-br from-[#E27889] to-[#B8475A] px-5 py-5 text-white">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/85">Doces da Chrys · Cupom</p>
        <p className="mt-2 break-words font-serif text-2xl italic leading-snug">{descricao}</p>
      </div>
      <div className="border-t-2 border-dashed border-[#E27889]/50 px-5 py-5">
        <p className="text-[11px] uppercase tracking-widest text-slate-500">Seu código</p>
        <p className="mt-1 break-all font-mono text-3xl font-extrabold tracking-wider text-[#B8475A]">{codigo}</p>
        {selo && <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${selo.cor}`}>{selo.texto}</span>}
        {validadeBr && <p className="mt-3 text-sm text-slate-600">Válido até <strong>{validadeBr}</strong></p>}
        <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">Para usar, informe o código ao fazer seu pedido.</p>
      </div>
    </div>
  );
}
