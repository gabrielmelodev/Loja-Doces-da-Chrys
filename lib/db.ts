import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./paths";
import type { Campanha, Catalogo, Lead, Pedido } from "./types";
import { chaveTelefone } from "./validacao";

/**
 * Armazenamento: usa Supabase (REST/PostgREST) quando SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY existem;
 * caso contrário, grava arquivos JSON em DATA_DIR. A chave de serviço só é usada no servidor.
 */
const URL_ = process.env.SUPABASE_URL?.replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const supabaseOn = !!(URL_ && KEY);
export const SB_URL = URL_ || "";

/** Onde os cadastros são lidos (só para o painel). Nunca devolve a chave. */
export function origemDosDados(): string {
  if (!supabaseOn) return "Lendo de: arquivo no servidor (Supabase não configurado). Em muitas hospedagens esse arquivo não é permanente.";
  let papel = "";
  try { papel = JSON.parse(Buffer.from(KEY!.split(".")[1], "base64url").toString()).role; } catch { /* chave no formato novo */ }
  const publica = papel === "anon" || KEY!.startsWith("sb_publishable_");
  const projeto = URL_!.replace(/^https?:\/\//, "");
  return `Lendo de: Supabase (${projeto}).${publica ? " ATENÇÃO: a chave configurada é a pública. Troque SUPABASE_SERVICE_ROLE_KEY pela chave service_role (secreta)." : ""}`;
}

export async function sb(rota: string, init: RequestInit = {}, prefer?: string) {
  const r = await fetch(`${URL_}/rest/v1/${rota}`, {
    ...init, cache: "no-store",
    headers: { apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...(prefer ? { Prefer: prefer } : {}) },
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function gravarArquivo(arq: string, dados: unknown) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${arq}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(dados, null, 2), "utf8");
  await fs.rename(tmp, arq);
}

/* ---------- Catálogo ---------- */
const CAT_FILE = path.join(DATA_DIR, "catalogo.json");

export async function lerCatalogo(): Promise<Catalogo> {
  if (supabaseOn) {
    const rows = await sb("catalogo?id=eq.1&select=dados");
    if (rows?.[0]?.dados) return rows[0].dados as Catalogo;
  }
  return JSON.parse(await fs.readFile(CAT_FILE, "utf8")) as Catalogo; // semente inicial
}

export async function salvarCatalogo(c: Catalogo) {
  if (supabaseOn) { await sb("catalogo?on_conflict=id", { method: "POST", body: JSON.stringify({ id: 1, dados: c }) }, "resolution=merge-duplicates,return=minimal"); return; }
  await gravarArquivo(CAT_FILE, c);
}

/* ---------- Pedidos ---------- */
const PED_FILE = path.join(DATA_DIR, "pedidos.json");
const lerArq = async (): Promise<Pedido[]> => { try { return JSON.parse(await fs.readFile(PED_FILE, "utf8")); } catch { return []; } };
const daLinha = (r: { dados: Pedido; status: string }): Pedido => ({ ...r.dados, status: r.status });

export async function criarPedido(p: Pedido) {
  if (supabaseOn) { await sb("pedidos", { method: "POST", body: JSON.stringify({ token: p.token, codigo: p.codigo, status: p.status, criado_em: p.criadoEm, dados: p }) }, "return=minimal"); return; }
  const l = await lerArq(); l.unshift(p); await gravarArquivo(PED_FILE, l);
}

export async function listarPedidos(): Promise<Pedido[]> {
  if (supabaseOn) return (await sb("pedidos?select=dados,status&order=criado_em.desc&limit=300")).map(daLinha);
  return (await lerArq()).slice(0, 300);
}

export async function buscarPedido(token: string): Promise<Pedido | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  if (supabaseOn) { const rows = await sb(`pedidos?token=eq.${token}&select=dados,status`); return rows?.[0] ? daLinha(rows[0]) : null; }
  return (await lerArq()).find((p) => p.token === token) || null;
}

export async function atualizarStatus(token: string, status: string) {
  if (supabaseOn) { await sb(`pedidos?token=eq.${token}`, { method: "PATCH", body: JSON.stringify({ status }) }, "return=minimal"); return; }
  const l = await lerArq(); const p = l.find((x) => x.token === token); if (p) { p.status = status; await gravarArquivo(PED_FILE, l); }
}

/** Regrava o pedido inteiro (status + dados). */
export async function salvarPedido(p: Pedido) {
  if (supabaseOn) { await sb(`pedidos?token=eq.${p.token}`, { method: "PATCH", body: JSON.stringify({ status: p.status, dados: p }) }, "return=minimal"); return; }
  const l = await lerArq(); const i = l.findIndex((x) => x.token === p.token); if (i >= 0) { l[i] = p; await gravarArquivo(PED_FILE, l); }
}

/* ---------- Clientes (leads) e cupons ---------- */
const LEAD_FILE = path.join(DATA_DIR, "leads.json");
const CAMP_FILE = path.join(DATA_DIR, "campanhas.json");

/** Fila simples para que duas gravações em arquivo não se atropelem dentro do mesmo processo. */
let fila: Promise<unknown> = Promise.resolve();
const exclusivo = <T,>(fn: () => Promise<T>): Promise<T> => { const r = fila.then(fn, fn); fila = r.catch(() => undefined); return r; };

/** Na Vercel o disco não guarda arquivos: sem Supabase, nenhum cadastro seria salvo. */
function exigirArmazenamento() {
  if (!supabaseOn && process.env.VERCEL) throw new Error("SEM_BANCO");
}

/** Arquivo que ainda não existe = lista vazia. Qualquer outro problema aparece como erro (não como "sem cadastros"). */
const lerLista = async <T,>(arq: string): Promise<T[]> => {
  exigirArmazenamento();
  try { return JSON.parse(await fs.readFile(arq, "utf8")); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === "ENOENT") return []; throw e; }
};

/** Traduz a falha de banco em uma orientação para a dona da loja. Use somente em respostas do painel. */
export function explicarErroBanco(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (m === "SEM_BANCO") return "O banco de dados não está configurado. Cadastre SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na hospedagem e publique de novo.";
  if (/PGRST205|42P01/.test(m)) return "Falta criar uma tabela no Supabase. Rode o arquivo supabase/clientes.sql no SQL Editor.";
  if (/PGRST204|42703/.test(m)) return "A tabela no Supabase está sem uma coluna que o site usa. Compare com o arquivo supabase/clientes.sql.";
  if (/Supabase (401|403)|42501/.test(m)) return "O Supabase recusou o acesso. Confira se SUPABASE_SERVICE_ROLE_KEY é a chave service_role (não a anon).";
  if (/fetch failed/.test(m)) return "Não foi possível conectar ao Supabase. Confira SUPABASE_URL e se o projeto não está pausado.";
  if (/EROFS|EACCES|EPERM|ENOTDIR/.test(m)) return "O servidor não consegue gravar arquivos. Configure o Supabase ou um DATA_DIR com permissão de escrita.";
  return "Verifique o banco de dados e os logs da hospedagem.";
}
const linhaLead = (l: Lead) => ({ token: l.token, codigo: l.cupom.codigo, email: l.email, whatsapp_key: chaveTelefone(l.whatsapp), cpf_hash: l.cpfHash ?? null, criado_em: l.criadoEm, optout: !!l.optout, dados: l });
const daLinhaLead = (r: { dados: Lead; optout: boolean }): Lead => r.dados;

export type ResultadoCriar = "ok" | "duplicado" | "codigo-repetido";

export async function criarLead(l: Lead): Promise<ResultadoCriar> {
  if (supabaseOn) {
    try { await sb("leads", { method: "POST", body: JSON.stringify(linhaLead(l)) }, "return=minimal"); return "ok"; }
    catch (e) {
      const m = e instanceof Error ? e.message : "";
      if (m.includes("23505")) return m.includes("codigo") ? "codigo-repetido" : "duplicado";
      throw e;
    }
  }
  return exclusivo(async () => {
    const lista = await lerLista<Lead>(LEAD_FILE), k = chaveTelefone(l.whatsapp);
    if (lista.some((x) => x.cupom.codigo === l.cupom.codigo)) return "codigo-repetido" as const;
    if (lista.some((x) => x.email === l.email || chaveTelefone(x.whatsapp) === k || (l.cpfHash && x.cpfHash === l.cpfHash))) return "duplicado" as const;
    lista.unshift(l); await gravarArquivo(LEAD_FILE, lista); return "ok" as const;
  });
}

export async function listarLeads(): Promise<Lead[]> {
  if (supabaseOn) return (await sb("leads?select=dados,optout&order=criado_em.desc&limit=5000")).map(daLinhaLead);
  return lerLista<Lead>(LEAD_FILE);
}

export async function buscarLead(token: string): Promise<Lead | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  if (supabaseOn) { const r = await sb(`leads?token=eq.${token}&select=dados,optout`); return r?.[0] ? daLinhaLead(r[0]) : null; }
  return (await lerLista<Lead>(LEAD_FILE)).find((x) => x.token === token) || null;
}

export async function buscarLeadPorCodigo(codigo: string): Promise<Lead | null> {
  if (!/^[A-Z0-9]{6,20}$/.test(codigo)) return null;
  if (supabaseOn) { const r = await sb(`leads?codigo=eq.${codigo}&select=dados,optout`); return r?.[0] ? daLinhaLead(r[0]) : null; }
  return (await lerLista<Lead>(LEAD_FILE)).find((x) => x.cupom.codigo === codigo) || null;
}

export async function salvarLead(l: Lead) {
  if (supabaseOn) { await sb(`leads?token=eq.${l.token}`, { method: "PATCH", body: JSON.stringify({ optout: !!l.optout, dados: l }) }, "return=minimal"); return; }
  await exclusivo(async () => { const lista = await lerLista<Lead>(LEAD_FILE); const i = lista.findIndex((x) => x.token === l.token); if (i >= 0) { lista[i] = l; await gravarArquivo(LEAD_FILE, lista); } });
}

/** Exclusão definitiva (direito de eliminação da LGPD). */
export async function apagarLead(token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return;
  if (supabaseOn) { await sb(`leads?token=eq.${token}`, { method: "DELETE" }, "return=minimal"); return; }
  await exclusivo(async () => { const lista = await lerLista<Lead>(LEAD_FILE); await gravarArquivo(LEAD_FILE, lista.filter((x) => x.token !== token)); });
}

/* ---------- Campanhas de ofertas ---------- */
export async function criarCampanha(c: Campanha) {
  if (supabaseOn) { await sb("campanhas", { method: "POST", body: JSON.stringify({ id: c.id, criado_em: c.criadoEm, dados: c }) }, "return=minimal"); return; }
  await exclusivo(async () => { const l = await lerLista<Campanha>(CAMP_FILE); l.unshift(c); await gravarArquivo(CAMP_FILE, l); });
}
export async function listarCampanhas(): Promise<Campanha[]> {
  if (supabaseOn) return (await sb("campanhas?select=dados&order=criado_em.desc&limit=100")).map((r: { dados: Campanha }) => r.dados);
  return (await lerLista<Campanha>(CAMP_FILE)).slice(0, 100);
}
export async function buscarCampanha(id: string): Promise<Campanha | null> {
  if (!/^[a-f0-9]{16}$/.test(id)) return null;
  if (supabaseOn) { const r = await sb(`campanhas?id=eq.${id}&select=dados`); return r?.[0]?.dados ?? null; }
  return (await lerLista<Campanha>(CAMP_FILE)).find((x) => x.id === id) || null;
}
export async function salvarCampanha(c: Campanha) {
  if (supabaseOn) { await sb(`campanhas?id=eq.${c.id}`, { method: "PATCH", body: JSON.stringify({ dados: c }) }, "return=minimal"); return; }
  await exclusivo(async () => { const l = await lerLista<Campanha>(CAMP_FILE); const i = l.findIndex((x) => x.id === c.id); if (i >= 0) { l[i] = c; await gravarArquivo(CAMP_FILE, l); } });
}
export async function apagarCampanha(id: string) {
  if (!/^[a-f0-9]{16}$/.test(id)) return;
  if (supabaseOn) { await sb(`campanhas?id=eq.${id}`, { method: "DELETE" }, "return=minimal"); return; }
  await exclusivo(async () => { const l = await lerLista<Campanha>(CAMP_FILE); await gravarArquivo(CAMP_FILE, l.filter((x) => x.id !== id)); });
}
