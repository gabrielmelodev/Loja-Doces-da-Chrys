import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { lerCatalogo, salvarCatalogo, checarSenha } from "@/lib/catalogo";
import { criarPedido, listarPedidos, salvarPedido, buscarPedido } from "@/lib/db";
import { CIDADE } from "@/lib/paths";
import { STATUS, type Pedido, type PedidoItem } from "@/lib/types";

export const dynamic = "force-dynamic";
const hits = new Map<string, number[]>();
const hoje = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const str = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const obj = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
const erro = (m: string, status = 400) => Response.json({ erro: m }, { status });

async function config() {
  try { return JSON.parse(await fs.readFile(path.join(process.cwd(), "public/config/controle-producao.json"), "utf8")); } catch { return {}; }
}

/** Cliente envia o pedido: o servidor confere estoque, recalcula preços, baixa o estoque e salva. */
export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const agora = Date.now();
  const recentes = (hits.get(ip) || []).filter((t) => agora - t < 600000);
  if (recentes.length >= 10) return erro("Muitos pedidos em pouco tempo. Tente de novo em alguns minutos.", 429);
  hits.set(ip, [...recentes, agora]);

  let b: Record<string, unknown>;
  try { b = obj(await req.json()); } catch { return erro("Pedido inválido."); }
  const cli = obj(b.cliente), ent = obj(b.entrega), pre = obj(b.presente);
  const nome = str(cli.nome, 80), telefone = str(cli.telefone, 25), data = str(b.data, 10), hora = str(b.hora, 5);
  const tipo = ent.tipo === "Entrega" ? "Entrega" : "Retirada";
  const cfg = await config();
  const prazo = String(cfg.prazoEncomendas ?? "2026-12-24");
  if (!nome) return erro("Informe seu nome.");
  if (telefone.replace(/\D/g, "").length < 10) return erro("Informe um telefone com DDD.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data < hoje() || data > prazo) return erro("Escolha uma data válida dentro do prazo das encomendas.");
  if (!/^\d{2}:\d{2}$/.test(hora)) return erro("Escolha o horário desejado.");
  const rua = str(ent.rua, 120), numero = str(ent.numero, 15), bairro = str(ent.bairro, 80);
  if (tipo === "Entrega" && (!rua || !numero || !bairro)) return erro("Preencha rua, número e bairro para a entrega.");

  const entradas = Array.isArray(b.itens) ? b.itens.slice(0, 60).map(obj) : [];
  if (!entradas.length) return erro("O carrinho está vazio.");
  const catalogo = await lerCatalogo();
  const contagem = new Map<string, number>();
  const itens: PedidoItem[] = [];
  for (const e of entradas) {
    const cat = catalogo.categorias.find((c) => c.id === e.categoria);
    const it = cat?.itens.find((i) => i.sabor === e.sabor);
    const tamanho = e.tamanho === "G" ? "G" : "M";
    if (!cat || !it || !it.ativo) return erro(`${str(e.sabor, 40) || "Um item"} não está mais disponível.`);
    const k = `${cat.id}|${it.sabor}`; const n = (contagem.get(k) || 0) + 1; contagem.set(k, n);
    if (n > it.estoque) return erro(`Estoque insuficiente de ${cat.nome} de ${it.sabor} (restam ${it.estoque}).`);
    itens.push({ categoria: cat.id, categoriaNome: cat.nome, sabor: it.sabor, tamanho, preco: cat[tamanho] });
  }
  for (const c of catalogo.categorias) for (const i of c.itens) i.estoque -= contagem.get(`${c.id}|${i.sabor}`) || 0;
  await salvarCatalogo(catalogo);

  const subtotal = itens.reduce((s, i) => s + i.preco, 0);
  const taxa = tipo === "Entrega" ? Number(cfg.taxaEntrega ?? 10) : 0;
  const token = crypto.randomBytes(16).toString("hex");
  const mapsUrl = tipo === "Entrega" ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rua}, ${numero}, ${bairro}, ${CIDADE}`)}` : undefined;
  const pedido: Pedido = {
    codigo: `CH${crypto.randomBytes(3).toString("hex").toUpperCase()}`, token, status: "novo", criadoEm: new Date().toISOString(), historico: [{ status: "novo", em: new Date().toISOString() }],
    cliente: { nome, telefone },
    entrega: { tipo, ...(tipo === "Entrega" ? { rua, numero, bairro, complemento: str(ent.complemento, 80), referencia: str(ent.referencia, 120), mapsUrl } : {}) },
    data, hora, pagamento: str(b.pagamento, 30) || "Pix", observacao: str(b.observacao, 300) || undefined,
    presente: pre.ativo ? { para: str(pre.para, 40), mensagem: str(pre.mensagem, 160) } : undefined,
    itens, subtotal, taxa, total: subtotal + taxa,
  };
  await criarPedido(pedido);
  const origem = process.env.SITE_URL?.replace(/\/$/, "") || `${req.headers.get("x-forwarded-proto") || "https"}://${req.headers.get("host")}`;
  return Response.json({ codigo: pedido.codigo, token, link: `${origem}/pedido/${token}`, mapsUrl, subtotal, taxa, total: pedido.total });
}

export async function GET(req: Request) {
  const negado = checarSenha(req); if (negado) return negado;
  return Response.json({ pedidos: await listarPedidos(), pix: process.env.PIX_CHAVE || "" }, { headers: { "Cache-Control": "no-store" } });
}

async function ajustarEstoque(p: Pedido, sinal: 1 | -1) {
  const cat = await lerCatalogo();
  for (const it of p.itens) { const i = cat.categorias.find((c) => c.id === it.categoria)?.itens.find((x) => x.sabor === it.sabor); if (i) i.estoque = Math.max(0, i.estoque + sinal); }
  await salvarCatalogo(cat);
}

export async function PATCH(req: Request) {
  const negado = checarSenha(req); if (negado) return negado;
  const b = obj(await req.json().catch(() => ({})));
  const p = await buscarPedido(String(b.token || ""));
  if (!p) return erro("Pedido não encontrado.", 404);
  const agora = new Date().toISOString();
  if (typeof b.status === "string") {
    const status = b.status;
    if (!STATUS.includes(status)) return erro("Status inválido.");
    if (status !== p.status) {
      if (status === "cancelado") await ajustarEstoque(p, 1);
      if (p.status === "cancelado") await ajustarEstoque(p, -1);
      p.status = status; p.historico = [...(p.historico || []), { status, em: agora }];
    }
    if (status === "saiu para entrega") {
      const s = obj(b.saida);
      p.saida = { entregador: str(s.entregador, 60), previsao: str(s.previsao, 40), mensagem: str(s.mensagem, 200), em: agora };
    }
  }
  if (typeof b.pago === "boolean") p.pago = b.pago ? { em: agora } : undefined;
  await salvarPedido(p);
  return Response.json({ ok: true });
}
