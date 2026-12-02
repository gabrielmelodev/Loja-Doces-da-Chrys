import { apagarCampanha, buscarCampanha, criarCampanha, listarCampanhas, listarLeads, salvarCampanha } from "@/lib/db";
import { MAX_DESTINATARIOS, filtrarDestinatarios, limparFiltro, linkWhatsApp, novoToken, renderizarMensagem, resumoCampanha } from "@/lib/leads";
import { checarAdmin, erro, lerJson, limpar, ok, origemDe } from "@/lib/seguranca";
import { primeiroNome } from "@/lib/validacao";
import type { Campanha, Lead } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Resumo com quem saiu das ofertas (ou foi removido) depois da criação descontado dos pendentes. */
function resumo(c: Campanha, leads: Map<string, Lead>) {
  const base = resumoCampanha(c);
  const bloqueados = c.destinatarios.filter((d) => !d.enviadoEm && !d.pulado && (!leads.get(d.token) || leads.get(d.token)!.optout)).length;
  return { ...base, bloqueados, pendentes: base.pendentes - bloqueados };
}
const mapaLeads = async () => new Map((await listarLeads()).map((l) => [l.token, l]));

const textoMensagem = (v: unknown) => String(v ?? "").replace(/\r/g, "").trim().slice(0, 1000);

/**
 * GET            → campanhas (com andamento)
 * GET ?id=...    → fila de envio da campanha, com o link do WhatsApp de cada pessoa já pronto
 */
export async function GET(req: Request) {
  const negado = checarAdmin(req); if (negado) return negado;
  const id = new URL(req.url).searchParams.get("id");
  const porToken = await mapaLeads();
  if (!id) return ok({ campanhas: (await listarCampanhas()).map((c) => resumo(c, porToken)) });

  const c = await buscarCampanha(id); if (!c) return erro("Campanha não encontrada.", 404);
  const origem = origemDe(req);
  const fila = c.destinatarios.map((d) => {
    const l = porToken.get(d.token);
    // Quem foi apagado ou pediu para sair depois da criação da campanha NÃO entra na fila.
    if (!l) return { token: d.token, nome: "(cliente removido)", bloqueado: "removido", enviadoEm: d.enviadoEm, pulado: !!d.pulado };
    if (l.optout) return { token: d.token, nome: primeiroNome(l.nome), bloqueado: "optout", enviadoEm: d.enviadoEm, pulado: !!d.pulado };
    return { token: d.token, nome: l.nome, whatsapp: l.whatsapp, enviadoEm: d.enviadoEm, pulado: !!d.pulado, wa: linkWhatsApp(l, renderizarMensagem(c.mensagem, l, origem)) };
  });
  return ok({ campanha: { ...resumo(c, porToken), mensagem: c.mensagem }, fila });
}

/** POST { titulo, mensagem, filtro, previa? } — cria a campanha (ou só conta quantos receberiam, com previa:true). */
export async function POST(req: Request) {
  const negado = checarAdmin(req); if (negado) return negado;
  const b = await lerJson(req, 4096); if (!b) return erro("Pedido inválido.");
  const filtro = limparFiltro(b.filtro);
  const alvo = filtrarDestinatarios(await listarLeads(), filtro);
  if (b.previa) return ok({ total: alvo.length, limite: MAX_DESTINATARIOS, amostra: alvo.slice(0, 5).map((l) => primeiroNome(l.nome)) });

  const titulo = limpar(b.titulo, 80), mensagem = textoMensagem(b.mensagem);
  if (!titulo) return erro("Dê um nome para a campanha.");
  if (mensagem.length < 10) return erro("Escreva a mensagem da oferta.");
  if (!alvo.length) return erro("Nenhum cliente com esse filtro aceita receber ofertas.");
  if (alvo.length > MAX_DESTINATARIOS) return erro(`Esse filtro tem ${alvo.length} clientes. Use filtros para ficar com até ${MAX_DESTINATARIOS} por campanha (envie em lotes).`);
  const c = { id: novoToken().slice(0, 16), titulo, mensagem, criadoEm: new Date().toISOString(), filtro, destinatarios: alvo.map((l) => ({ token: l.token })) };
  await criarCampanha(c);
  return ok({ campanha: resumo(c, await mapaLeads()) }, { status: 201 });
}

/** PATCH { id, token, acao: "enviado" | "pular" | "reabrir" } */
export async function PATCH(req: Request) {
  const negado = checarAdmin(req); if (negado) return negado;
  const b = await lerJson(req, 1024); if (!b) return erro("Pedido inválido.");
  const c = await buscarCampanha(String(b.id || "")); if (!c) return erro("Campanha não encontrada.", 404);
  const d = c.destinatarios.find((x) => x.token === b.token); if (!d) return erro("Destinatário não encontrado.", 404);
  if (b.acao === "enviado") { d.enviadoEm = new Date().toISOString(); delete d.pulado; }
  else if (b.acao === "pular") { d.pulado = true; delete d.enviadoEm; }
  else if (b.acao === "reabrir") { delete d.enviadoEm; delete d.pulado; }
  else return erro("Ação inválida.");
  await salvarCampanha(c);
  return ok({ campanha: resumo(c, await mapaLeads()) });
}

export async function DELETE(req: Request) {
  const negado = checarAdmin(req); if (negado) return negado;
  const b = await lerJson(req, 256); if (!b) return erro("Pedido inválido.");
  await apagarCampanha(String(b.id || ""));
  return ok();
}
