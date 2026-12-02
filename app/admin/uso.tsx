"use client";
import { useCallback, useEffect, useState } from "react";
import type { Uso } from "@/lib/uso";

const mb = (b: number) => (b / 1048576 >= 100 ? (b / 1048576).toFixed(0) : (b / 1048576).toFixed(1)).replace(".", ",") + " MB";

function Barra({ titulo, usado, limite, dica }: { titulo: string; usado: number; limite: number | null; dica?: string }) {
  const pct = limite ? Math.min(100, (usado / limite) * 100) : 0;
  const nivel = pct >= 90 ? "crit" : pct >= 70 ? "warn" : "ok";
  const texto = !limite ? "" : nivel === "crit" ? "Perto do limite!" : nivel === "warn" ? "Atenção" : "Tudo tranquilo";
  return (
    <div className="uso-bloco">
      <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
        <strong>{titulo}</strong><span>{mb(usado)}{limite ? ` de ${mb(limite)} (${pct.toFixed(0)}%)` : ""}</span>
      </div>
      {limite ? <div className="uso-trilho" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={titulo}><div className={`uso-barra ${nivel}`} style={{ width: `${Math.max(pct, 1)}%` }} /></div> : null}
      {limite ? <small className={`uso-${nivel}`}>{texto}</small> : null}
      {dica && <small className="uso-dica">{dica}</small>}
    </div>
  );
}

export default function UsoPainel({ senha }: { senha: string }) {
  const [u, setU] = useState<Uso | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const carregar = useCallback(async () => {
    const r = await fetch("/api/uso", { headers: { "x-admin-password": senha }, cache: "no-store" });
    const d = await r.json();
    if (r.ok) { setU(d); setMsg(null); } else setMsg({ ok: false, t: d.erro || "Não foi possível medir o uso." });
  }, [senha]);
  useEffect(() => { carregar(); }, [carregar]);
  async function limpar() {
    if (!u || !confirm(`Apagar ${u.arquivos.filter((a) => !a.emUso).length} foto(s) que nenhum produto usa e liberar ${mb(u.naoUsadosBytes)}?`)) return;
    setBusy(true);
    const r = await fetch("/api/uso", { method: "POST", headers: { "x-admin-password": senha } });
    const d = await r.json(); setBusy(false);
    if (r.ok) { setMsg({ ok: true, t: `Pronto! ${d.removidos} foto(s) apagada(s), ${mb(d.bytes)} liberados.` }); carregar(); } else setMsg({ ok: false, t: d.erro });
  }
  const sem = u?.arquivos.filter((a) => !a.emUso) ?? [];
  return (
    <>
      <header className="adm-top"><h1>Uso do Supabase</h1><button className="adm-link" onClick={carregar}>Atualizar</button></header>
      {msg && <p className={msg.ok ? "adm-ok" : "adm-err"} role="status">{msg.t}</p>}
      {u && (
        <>
          {u.modo === "arquivos" && <p className="uso-dica">O Supabase não está conectado: os dados ficam em arquivos no servidor, sem limite do plano gratuito. Abaixo, o espaço das fotos.</p>}
          {u.semFuncaoSql && <p className="adm-err">Para medir o banco, rode o trecho <b>uso_supabase</b> do arquivo supabase/schema.sql no SQL Editor do Supabase.</p>}
          <section className="adm-card">
            {u.banco && <Barra titulo="Banco de dados" usado={u.banco.usado} limite={u.banco.limite} dica={`${u.pedidos} pedidos guardados. Cada pedido ocupa poucos KB, então o banco dura muito.`} />}
            <Barra titulo="Fotos (Storage)" usado={u.storage.usado} limite={u.storage.limite} dica={`${u.storage.qtd} arquivo(s). Fotos novas são reduzidas automaticamente para até 1200 px.`} />
            {u.modo === "supabase" && (
              <div className="uso-bloco">
                <strong>Tráfego mensal (limite grátis: 5 GB)</strong>
                <small className="uso-dica">O Supabase não informa esse número por aqui. Confira em <a href={u.painelUrl!} target="_blank" rel="noopener noreferrer">seu painel</a> → Settings → Usage. As fotos são guardadas em cache por 1 ano para gastar menos tráfego.</small>
              </div>
            )}
          </section>
          <section className="adm-card">
            <h2 className="adm-h2">Fotos sem uso</h2>
            {sem.length === 0 ? <p>Nenhuma foto sobrando. 👍</p> : (
              <>
                <ul className="adm-sum">{sem.map((a) => <li key={a.nome}>{a.nome} — {mb(a.tamanho)}</li>)}</ul>
                <button className="adm-btn" disabled={busy} onClick={limpar}>{busy ? "Apagando…" : `Apagar fotos sem uso (${mb(u.naoUsadosBytes)})`}</button>
              </>
            )}
            <p className="uso-dica">Sobram fotos quando você troca a imagem de um produto ou remove um produto.</p>
          </section>
          {u.modo === "supabase" && <p className="uso-dica">Limites do plano gratuito (set/2026): 500 MB de banco, 1 GB de fotos, 5 GB de tráfego por mês. Projetos gratuitos são pausados após 1 semana sem nenhuma atividade; se isso acontecer, é só reativar no painel do Supabase.</p>}
        </>
      )}
    </>
  );
}
