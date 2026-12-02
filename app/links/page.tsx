import type { Metadata } from "next";
import fs from "node:fs/promises";
import path from "node:path";
import { WHATSAPP } from "@/lib/paths";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Links · Doces da Chrys",
  description: "Encomendas, cupom de boas-vindas, WhatsApp e redes sociais da Doces da Chrys.",
  openGraph: { title: "Doces da Chrys", description: "Encomendas, cupom e redes sociais.", images: ["/images/banner.jpg"], locale: "pt_BR" },
};

type Botao = { rotulo: string; url: string; icone?: string; destaque?: boolean };
type Rede = { rede: string; url: string };
type Config = { titulo: string; descricao: string; mensagemWhatsapp: string; botoes: Botao[]; redes: Rede[] };

/** Só aceita caminhos do próprio site ou endereços https (bloqueia javascript:, data: etc.). */
const urlSegura = (u: unknown): string => {
  const s = String(u ?? "").trim();
  if (/^\/(?!\/)[\w\-./?=&%#]*$/.test(s)) return s;
  try { return new URL(s).protocol === "https:" ? s : ""; } catch { return ""; }
};

async function lerConfig(): Promise<Config> {
  const padrao: Config = { titulo: "Doces da Chrys", descricao: "", mensagemWhatsapp: "Olá!", botoes: [], redes: [] };
  try {
    const c = JSON.parse(await fs.readFile(path.join(process.cwd(), "public/config/links.json"), "utf8"));
    return {
      titulo: String(c.titulo || padrao.titulo).slice(0, 60), descricao: String(c.descricao || "").slice(0, 160),
      mensagemWhatsapp: String(c.mensagemWhatsapp || padrao.mensagemWhatsapp).slice(0, 300),
      botoes: (Array.isArray(c.botoes) ? c.botoes : []).slice(0, 12), redes: (Array.isArray(c.redes) ? c.redes : []).slice(0, 10),
    };
  } catch { return padrao; }
}

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const ICONES: Record<string, React.ReactNode> = {
  whatsapp: <Svg><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" /></Svg>,
  instagram: <Svg><rect width="20" height="20" x="2" y="2" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z" /><line x1="17.5" x2="17.51" y1="6.5" y2="6.5" /></Svg>,
  facebook: <Svg><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" /></Svg>,
  tiktok: <Svg><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" /></Svg>,
  youtube: <Svg><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" /><path d="m10 15 5-3-5-3z" /></Svg>,
  doce: <Svg><path d="M3 11h18v3a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" /><path d="M7 11V8a5 5 0 0 1 10 0v3" /></Svg>,
  presente: <Svg><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13" /><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" /><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" /></Svg>,
  caixa: <Svg><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="m3 8 9 5 9-5" /><path d="M12 13v8" /></Svg>,
  link: <Svg><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></Svg>,
};
const NOME_REDE: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube" };

const base = "group flex min-h-[56px] w-full items-center gap-3 rounded-2xl px-5 py-3.5 text-[15px] font-semibold shadow-sm transition active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#E27889]/40";

export default async function LinksPage() {
  const c = await lerConfig();
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(c.mensagemWhatsapp)}`;
  const botoes = c.botoes.map((b) => ({ ...b, url: urlSegura(b.url), rotulo: String(b.rotulo || "").slice(0, 60) })).filter((b) => b.url && b.rotulo);
  const redes = c.redes.map((r) => ({ rede: String(r.rede), url: urlSegura(r.url) })).filter((r) => r.url && NOME_REDE[r.rede]);
  const externo = (u: string) => u.startsWith("https://");

  return (
    <div className="min-h-dvh w-full bg-gradient-to-b from-[#FFF7F2] to-[#FCE6EA] font-sans text-slate-800">
      <main className="mx-auto flex max-w-md flex-col items-center px-5 pb-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/form/logo-chrys.svg" alt="Doces da Chrys" width={112} height={123} className="h-auto w-[96px]" />
        <h1 className="mt-4 text-center font-serif text-3xl text-[#B8475A]">{c.titulo}</h1>
        {c.descricao && <p className="mt-2 text-center text-sm leading-relaxed text-slate-600">{c.descricao}</p>}

        <nav aria-label="Links" className="mt-7 flex w-full flex-col gap-3">
          <a href={wa} target="_blank" rel="noopener noreferrer" className={`${base} bg-[#1faa59] text-white hover:bg-[#188f4a]`}>
            {ICONES.whatsapp}<span className="flex-1 text-center">Chamar no WhatsApp</span><span className="w-[22px]" />
          </a>
          {botoes.map((b) => (
            <a key={b.url + b.rotulo} href={b.url} {...(externo(b.url) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className={`${base} ${b.destaque ? "bg-[#E27889] text-white hover:bg-[#d4667a]" : "border border-[#E27889]/40 bg-white text-[#B8475A] hover:bg-[#E27889]/5"}`}>
              {ICONES[b.icone || "link"] || ICONES.link}<span className="flex-1 text-center">{b.rotulo}</span><span className="w-[22px]" />
            </a>
          ))}
        </nav>

        {redes.length > 0 && (
          <ul aria-label="Redes sociais" className="mt-8 flex flex-wrap justify-center gap-3">
            {redes.map((r) => (
              <li key={r.rede}>
                <a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={NOME_REDE[r.rede]}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E27889]/40 bg-white text-[#B8475A] shadow-sm transition hover:bg-[#E27889] hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#E27889]/40">
                  {ICONES[r.rede]}
                </a>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-10 text-center text-xs text-slate-400">
          Formosa – GO · <a className="underline" href="/politica-de-privacidade">Política de Privacidade</a>
        </p>
      </main>
    </div>
  );
}
