/** Classes compartilhadas pelas abas novas do painel (mesma paleta do restante do admin). */
export const INPUT = "mt-1.5 h-11 w-full rounded-xl border border-[#e6e9df] bg-[#fafbf8] px-3 text-sm font-medium text-[#394331] outline-none transition placeholder:text-[#a9ae9e] hover:border-[#cbd3bf] focus:border-[#71865a] focus:bg-white focus:ring-4 focus:ring-[#71865a]/10";
export const LABEL = "block text-[10px] font-bold tracking-[0.13em] text-[#78836a]";
export const PRIMARIO = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#465638] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#35452a] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#71865a]/25 disabled:pointer-events-none disabled:opacity-50";
export const CLARO = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#e5e8dd] bg-white px-3 py-2 text-xs font-semibold text-[#536347] transition hover:border-[#c8d2ba] hover:bg-[#f5f7f1] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#71865a]/15 disabled:pointer-events-none disabled:opacity-50";
export const PERIGO = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#ad6a61] transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50";
export const CARD = "rounded-2xl border border-[#e9e9df] bg-white p-4";

/** fetch do painel: usa o cookie de sessão; se ainda houver senha em memória, envia no cabeçalho. */
export function api(senha: string) {
  return async function chamar<T = Record<string, unknown>>(url: string, init: RequestInit = {}): Promise<{ ok: boolean; dados: T & { erro?: string } }> {
    const headers: Record<string, string> = { ...(init.body ? { "Content-Type": "application/json" } : {}), ...(senha ? { "x-admin-password": senha } : {}) };
    const r = await fetch(url, { cache: "no-store", ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
    const dados = (await r.json().catch(() => ({}))) as T & { erro?: string };
    return { ok: r.ok, dados };
  };
}

export const dataBr = (iso?: string) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
export const foneWa = (t: string) => { const d = t.replace(/\D/g, ""); return d.length <= 11 ? `55${d}` : d; };
