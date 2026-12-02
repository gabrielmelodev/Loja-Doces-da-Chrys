import fs from "node:fs/promises";
import path from "node:path";
import { lerCatalogo, listarPedidos, supabaseOn, SB_URL } from "./db";
import { UPLOAD_DIR } from "./paths";

export const MB = 1024 * 1024;
/** Limites do plano gratuito do Supabase (conferidos em set/2026; confirme em supabase.com/pricing). */
export const LIMITES = { banco: 500 * MB, storage: 1024 * MB, egress: 5 * 1024 * MB };

export type Arquivo = { nome: string; tamanho: number; emUso: boolean };
export type Uso = {
  modo: "supabase" | "arquivos";
  banco: { usado: number; limite: number } | null;
  storage: { usado: number; limite: number | null; qtd: number };
  pedidos: number; arquivos: Arquivo[]; naoUsadosBytes: number;
  semFuncaoSql: boolean; painelUrl: string | null;
};

const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const auth = { apikey: KEY, Authorization: `Bearer ${KEY}` };

async function rpcUso(): Promise<{ banco_bytes: number; storage_bytes: number; storage_arquivos: number; pedidos: number } | null> {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/uso_supabase`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: "{}", cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

/** Bytes usados no Storage (null se a função SQL ainda não existe). Usado para bloquear uploads perto do limite. */
export async function bytesStorage(): Promise<number | null> { return (await rpcUso())?.storage_bytes ?? null; }

async function nomesEmUso() {
  const set = new Set<string>();
  for (const c of (await lerCatalogo()).categorias) for (const i of c.itens) { const m = /\/(?:produtos|imagem)\/([\w.\-]+)$/.exec(i.imagem); if (m) set.add(m[1]); }
  return set;
}

export async function obterUso(): Promise<Uso> {
  const usados = await nomesEmUso();
  let arquivos: Arquivo[] = [];
  if (supabaseOn) {
    const r = await fetch(`${SB_URL}/storage/v1/object/list/produtos`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ prefix: "", limit: 1000, offset: 0, sortBy: { column: "name", order: "asc" } }), cache: "no-store" });
    const lista = r.ok ? ((await r.json()) as { name: string; id: string | null; metadata?: { size?: number } }[]) : [];
    arquivos = lista.filter((f) => f.id).map((f) => ({ nome: f.name, tamanho: f.metadata?.size ?? 0, emUso: usados.has(f.name) }));
    const u = await rpcUso();
    const soma = arquivos.reduce((s, a) => s + a.tamanho, 0);
    const ref = new URL(SB_URL).hostname.split(".")[0];
    return {
      modo: "supabase", semFuncaoSql: !u, painelUrl: `https://supabase.com/dashboard/project/${ref}`,
      banco: u ? { usado: u.banco_bytes, limite: LIMITES.banco } : null,
      storage: { usado: u?.storage_bytes ?? soma, limite: LIMITES.storage, qtd: u?.storage_arquivos ?? arquivos.length },
      pedidos: u?.pedidos ?? 0, arquivos, naoUsadosBytes: arquivos.filter((a) => !a.emUso).reduce((s, a) => s + a.tamanho, 0),
    };
  }
  try {
    for (const nome of await fs.readdir(UPLOAD_DIR)) {
      if (nome.startsWith(".")) continue;
      arquivos.push({ nome, tamanho: (await fs.stat(path.join(UPLOAD_DIR, nome))).size, emUso: usados.has(nome) });
    }
  } catch { /* pasta ainda não existe */ }
  return {
    modo: "arquivos", semFuncaoSql: false, painelUrl: null, banco: null,
    storage: { usado: arquivos.reduce((s, a) => s + a.tamanho, 0), limite: null, qtd: arquivos.length },
    pedidos: (await listarPedidos()).length, arquivos, naoUsadosBytes: arquivos.filter((a) => !a.emUso).reduce((s, a) => s + a.tamanho, 0),
  };
}

/** Apaga só as fotos que nenhum produto usa. */
export async function limparNaoUsadas() {
  const uso = await obterUso();
  const nomes = uso.arquivos.filter((a) => !a.emUso).map((a) => a.nome);
  if (!nomes.length) return { removidos: 0, bytes: 0 };
  if (supabaseOn) {
    for (let i = 0; i < nomes.length; i += 100) {
      const r = await fetch(`${SB_URL}/storage/v1/object/produtos`, { method: "DELETE", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: nomes.slice(i, i + 100) }) });
      if (!r.ok) throw new Error("Não foi possível apagar as fotos no Supabase.");
    }
  } else for (const n of nomes) await fs.rm(path.join(UPLOAD_DIR, n), { force: true });
  return { removidos: nomes.length, bytes: uso.naoUsadosBytes };
}
