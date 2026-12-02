"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, CARD, CLARO, INPUT, LABEL, PERIGO, PRIMARIO, dataBr } from "./estilos";

type Resumo = { id: string; titulo: string; criadoEm: string; total: number; enviados: number; pulados: number; pendentes: number; bloqueados: number };
type Item = { token: string; nome: string; whatsapp?: string; wa?: string; enviadoEm?: string; pulado: boolean; bloqueado?: "optout" | "removido" };
type Filtro = { uf: string; cidade: string; aniversarioMes: string; cupom: string };

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
const MODELO = "Oi, {nome}! 🍰 Preparamos uma oferta especial para você na Doces da Chrys.\n\nUse o seu cupom {cupom} (válido até {validade}). Veja o seu cupom aqui: {link}\n\nPara não receber mais ofertas: {sair}";

export default function Ofertas({ senha }: { senha: string }) {
  const chamar = useMemo(() => api(senha), [senha]);
  const [camps, setCamps] = useState<Resumo[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [aberta, setAberta] = useState<{ resumo: Resumo; mensagem: string; fila: Item[] } | null>(null);
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState(MODELO);
  const [f, setF] = useState<Filtro>({ uf: "", cidade: "", aniversarioMes: "", cupom: "todos" });
  const [previa, setPrevia] = useState<{ total: number; limite: number; amostra: string[] } | null>(null);
  const [criando, setCriando] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const filtroApi = useMemo(() => ({ uf: f.uf || undefined, cidade: f.cidade || undefined, aniversarioMes: f.aniversarioMes ? Number(f.aniversarioMes) : undefined, cupom: f.cupom }), [f]);

  const listar = useCallback(async () => {
    const { ok, dados } = await chamar<{ campanhas: Resumo[] }>("/api/campanhas");
    if (ok) setCamps(dados.campanhas); else setMsg({ ok: false, t: dados.erro || "Não foi possível carregar as campanhas." });
  }, [chamar]);
  useEffect(() => { listar(); }, [listar]);

  // Conta, em tempo real, quantos clientes receberiam com o filtro atual.
  useEffect(() => {
    const id = setTimeout(async () => {
      const { ok, dados } = await chamar<{ total: number; limite: number; amostra: string[] }>("/api/campanhas", { method: "POST", body: JSON.stringify({ previa: true, filtro: filtroApi }) });
      setPrevia(ok ? dados : null);
    }, 350);
    return () => clearTimeout(id);
  }, [chamar, filtroApi]);

  async function abrir(id: string) {
    const { ok, dados } = await chamar<{ campanha: Resumo & { mensagem: string }; fila: Item[] }>(`/api/campanhas?id=${id}`);
    if (!ok) return setMsg({ ok: false, t: dados.erro || "Não foi possível abrir a campanha." });
    setAberta({ resumo: dados.campanha, mensagem: dados.campanha.mensagem, fila: dados.fila }); setMsg(null);
  }

  async function criar() {
    setCriando(true);
    const { ok, dados } = await chamar<{ campanha: Resumo }>("/api/campanhas", { method: "POST", body: JSON.stringify({ titulo, mensagem: texto, filtro: filtroApi }) });
    setCriando(false);
    if (!ok) return setMsg({ ok: false, t: dados.erro || "Não foi possível criar a campanha." });
    setTitulo(""); setMsg({ ok: true, t: "Campanha criada. Abra a fila para começar a enviar." }); await listar(); abrir(dados.campanha.id);
  }

  async function marcar(it: Item, acao: "enviado" | "pular" | "reabrir") {
    if (!aberta) return;
    const { ok, dados } = await chamar<{ campanha: Resumo }>("/api/campanhas", { method: "PATCH", body: JSON.stringify({ id: aberta.resumo.id, token: it.token, acao }) });
    if (!ok) return setMsg({ ok: false, t: dados.erro || "Não foi possível salvar." });
    setAberta((a) => a && ({ ...a, resumo: dados.campanha, fila: a.fila.map((x) => x.token === it.token ? { ...x, enviadoEm: acao === "enviado" ? new Date().toISOString() : undefined, pulado: acao === "pular" } : x) }));
    listar();
  }

  /** Abre o WhatsApp já com a mensagem personalizada e marca como enviado. A pessoa só aperta "enviar". */
  function enviar(it: Item) { if (!it.wa) return; window.open(it.wa, "_blank", "noopener,noreferrer"); marcar(it, "enviado"); }

  async function excluir(c: Resumo) {
    if (!confirm(`Apagar a campanha “${c.titulo}”?`)) return;
    const { ok } = await chamar("/api/campanhas", { method: "DELETE", body: JSON.stringify({ id: c.id }) });
    if (ok) { if (aberta?.resumo.id === c.id) setAberta(null); listar(); }
  }

  function inserir(v: string) {
    const el = areaRef.current; if (!el) return setTexto((t) => t + v);
    const a = el.selectionStart, b = el.selectionEnd; setTexto(texto.slice(0, a) + v + texto.slice(b));
    requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = a + v.length; });
  }

  const exemplo = texto.replace(/\{nome\}/g, previa?.amostra[0] || "Maria").replace(/\{cupom\}/g, "CHRYSAB12CD").replace(/\{validade\}/g, "31/12/2026")
    .replace(/\{link\}/g, "https://seusite.com/cupom/…").replace(/\{sair\}/g, "https://seusite.com/descadastrar/…");
  const proximo = aberta?.fila.find((i) => !i.enviadoEm && !i.pulado && i.wa);

  /* ------------------------------ Fila de envio ------------------------------ */
  if (aberta) {
    const r = aberta.resumo, pct = r.total ? Math.round(((r.enviados + r.pulados + r.bloqueados) / r.total) * 100) : 0;
    return (
      <div className="space-y-4">
        <button className={CLARO} onClick={() => { setAberta(null); listar(); }}>← Voltar às campanhas</button>
        <div className={CARD}>
          <h3 className="text-lg font-semibold text-[#363c30]">{r.titulo}</h3>
          <p className="mt-1 text-xs text-[#8a8f7d]">{r.enviados} enviados · {r.pulados} pulados · {r.pendentes} pendentes{r.bloqueados ? ` · ${r.bloqueados} saíram das ofertas` : ""} · total {r.total}</p>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#eef0e8]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Andamento do envio">
            <div className="h-full rounded-full bg-[#52643c] transition-all" style={{ width: `${Math.max(pct, 2)}%` }} />
          </div>
          <button className={PRIMARIO + " mt-4 w-full sm:w-auto"} disabled={!proximo} onClick={() => proximo && enviar(proximo)}>
            {proximo ? `Enviar para ${proximo.nome.split(" ")[0]} (próximo)` : "Fila concluída 🎉"}
          </button>
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            <strong>Como funciona:</strong> cada botão abre o WhatsApp já com a mensagem personalizada; você só aperta enviar. Isso evita bloqueio do número por disparo automático.
            Envie aos poucos (ex.: algumas dezenas por dia, com intervalo entre as mensagens). O sistema marca “enviado” ao abrir o WhatsApp, mas não consegue confirmar se você apertou enviar: use “Reabrir” se precisar.
          </p>
        </div>
        <ul className="space-y-2">
          {aberta.fila.map((it) => (
            <li key={it.token} className={`${CARD} flex flex-wrap items-center justify-between gap-2 py-3 ${it.enviadoEm ? "opacity-60" : ""}`}>
              <div className="min-w-0">
                <strong className="block truncate text-sm text-[#394331]">{it.nome}</strong>
                <span className="text-xs text-[#8a8f7d]">
                  {it.bloqueado === "optout" ? "Pediu para sair das ofertas: não enviar" : it.bloqueado === "removido" ? "Dados removidos" : it.enviadoEm ? `Enviado em ${dataBr(it.enviadoEm)}` : it.pulado ? "Pulado" : it.whatsapp}
                </span>
              </div>
              <div className="flex gap-2">
                {it.bloqueado ? null : it.enviadoEm || it.pulado
                  ? <button className={CLARO} onClick={() => marcar(it, "reabrir")}>Reabrir</button>
                  : <><button className={PRIMARIO + " !min-h-10 !px-3 !text-xs"} onClick={() => enviar(it)}>Enviar no WhatsApp</button>
                     <button className={CLARO} onClick={() => marcar(it, "pular")}>Pular</button></>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  /* ------------------------------ Lista + nova campanha ------------------------------ */
  return (
    <div className="space-y-6">
      {msg && <p role="status" className={`rounded-xl px-4 py-3 text-sm font-medium ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{msg.t}</p>}

      <section className={CARD + " space-y-4"}>
        <h3 className="text-base font-semibold text-[#363c30]">Nova campanha de ofertas</h3>
        <div>
          <label className={LABEL} htmlFor="tit">NOME DA CAMPANHA (SÓ VOCÊ VÊ)</label>
          <input id="tit" className={INPUT} value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={80} placeholder="Ex.: Oferta de Natal" />
        </div>
        <div>
          <label className={LABEL} htmlFor="msg">MENSAGEM</label>
          <textarea id="msg" ref={areaRef} className={INPUT + " h-40 py-2 leading-relaxed"} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={1000} />
          <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Inserir campo personalizado">
            {["{nome}", "{cupom}", "{validade}", "{link}", "{sair}"].map((v) => <button key={v} type="button" className={CLARO + " !min-h-8 !px-2.5 font-mono"} onClick={() => inserir(v)}>{v}</button>)}
          </div>
          <p className="mt-2 text-[11px] text-[#9b9e91]">{"{sair}"} é o link para a pessoa parar de receber. Se você não colocar, ele é acrescentado no final automaticamente.</p>
          <div className="mt-3 rounded-xl bg-[#f3f7ee] p-3"><p className={LABEL}>PRÉVIA</p><p className="mt-1.5 whitespace-pre-wrap text-sm text-[#394331]">{exemplo}</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div><label className={LABEL} htmlFor="fuf">ESTADO</label>
            <select id="fuf" className={INPUT} value={f.uf} onChange={(e) => setF({ ...f, uf: e.target.value })}><option value="">Todos</option>{UFS.map((u) => <option key={u}>{u}</option>)}</select></div>
          <div><label className={LABEL} htmlFor="fci">CIDADE CONTÉM</label>
            <input id="fci" className={INPUT} value={f.cidade} onChange={(e) => setF({ ...f, cidade: e.target.value })} placeholder="Formosa" /></div>
          <div><label className={LABEL} htmlFor="fan">ANIVERSARIANTES DE</label>
            <select id="fan" className={INPUT} value={f.aniversarioMes} onChange={(e) => setF({ ...f, aniversarioMes: e.target.value })}><option value="">Qualquer mês</option>{MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
          <div><label className={LABEL} htmlFor="fcu">CUPOM</label>
            <select id="fcu" className={INPUT} value={f.cupom} onChange={(e) => setF({ ...f, cupom: e.target.value })}>
              <option value="todos">Qualquer situação</option><option value="nao-usado">Ainda não usado e válido</option><option value="vencendo">Vence em até 7 dias</option><option value="usado">Já usou o cupom</option></select></div>
        </div>
        <p className="text-sm text-[#536347]" aria-live="polite">
          {previa ? <><strong>{previa.total}</strong> cliente(s) receberão{previa.amostra.length ? ` (ex.: ${previa.amostra.join(", ")})` : ""}. Só entra quem autorizou ofertas e não pediu para sair.{previa.total > previa.limite && <span className="font-semibold text-red-700"> Máximo de {previa.limite} por campanha: use os filtros.</span>}</> : "Calculando…"}
        </p>
        <button className={PRIMARIO} disabled={criando || !titulo.trim() || texto.trim().length < 10 || !previa || previa.total === 0 || previa.total > previa.limite} onClick={criar}>{criando ? "Criando…" : "Criar campanha e abrir a fila"}</button>
      </section>

      <section>
        <h3 className="mb-3 text-base font-semibold text-[#363c30]">Campanhas</h3>
        {camps.length === 0 ? <p className="text-sm text-[#9b9e91]">Nenhuma campanha ainda.</p> : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {camps.map((c) => (
              <li key={c.id} className={CARD}>
                <strong className="block text-sm text-[#394331]">{c.titulo}</strong>
                <span className="text-xs text-[#8a8f7d]">{dataBr(c.criadoEm)} · {c.enviados}/{c.total} enviados{c.pendentes ? ` · ${c.pendentes} pendentes` : " · concluída"}</span>
                <div className="mt-3 flex gap-2"><button className={CLARO} onClick={() => abrir(c.id)}>Abrir fila</button><button className={PERIGO} onClick={() => excluir(c)}>Apagar</button></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
