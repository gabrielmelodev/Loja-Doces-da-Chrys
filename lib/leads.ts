import crypto from "node:crypto";
import type { Campanha, Cupom, FiltroCampanha, Lead } from "./types";
import { diaBR, hojeBR, primeiroNome, somarDias, telefoneWa } from "./validacao";

/* ---------- Configuração do cupom (ajuste no .env / painel de hospedagem) ---------- */
export const CUPOM_DESCRICAO = process.env.CUPOM_DESCRICAO?.trim() || "Presente de boas-vindas";
export const CUPOM_VALIDADE_DIAS = Math.min(365, Math.max(1, Number(process.env.CUPOM_VALIDADE_DIAS) || 30));

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I para não confundir

export function gerarCodigoCupom() {
  const b = crypto.randomBytes(6);
  return "CHRYS" + Array.from(b, (x) => ALFABETO[x % ALFABETO.length]).join("");
}

export const novoToken = () => crypto.randomBytes(16).toString("hex");

export function novoCupom(): Cupom {
  return { codigo: gerarCodigoCupom(), descricao: CUPOM_DESCRICAO, criadoEm: new Date().toISOString(), validade: somarDias(hojeBR(), CUPOM_VALIDADE_DIAS) };
}

// Pedir para sair das ofertas NÃO invalida o cupom já emitido.
export type EstadoCupom = "valido" | "usado" | "expirado";
export function estadoCupom(l: Lead): EstadoCupom {
  if (l.cupom.usadoEm) return "usado";
  return l.cupom.validade < hojeBR() ? "expirado" : "valido";
}

/** Dados do cupom que podem ser vistos por quem tem o link secreto (nada de contato/CPF). */
export function cupomPublico(l: Lead) {
  return {
    codigo: l.cupom.codigo, descricao: l.cupom.descricao, validade: l.cupom.validade,
    validadeBr: diaBR(l.cupom.validade), estado: estadoCupom(l), nome: primeiroNome(l.nome),
  };
}

/** Versão para o painel (inclui contato; CPF só o final). */
export function leadParaAdmin(l: Lead) {
  return {
    token: l.token, nome: l.nome, whatsapp: l.whatsapp, email: l.email, cidade: l.cidade, uf: l.uf,
    nascimento: l.nascimento || "", cpfFim: l.cpfFim || "", criadoEm: l.criadoEm,
    optout: l.optout || null, consentimentoEm: l.consentimento.em, politica: l.consentimento.versao,
    cupom: { ...l.cupom, estado: estadoCupom(l) },
  };
}

/* ---------- Campanhas ---------- */
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Quem pode receber ofertas: deu consentimento e não pediu para sair. */
export const podeReceber = (l: Lead) => !l.optout && !!l.consentimento?.em;

export function filtrarDestinatarios(leads: Lead[], f: FiltroCampanha): Lead[] {
  const vistos = new Set<string>();
  return leads.filter((l) => {
    if (!podeReceber(l)) return false;
    if (f.uf && l.uf !== f.uf) return false;
    if (f.cidade && !norm(l.cidade).includes(norm(f.cidade))) return false;
    if (f.aniversarioMes && Number(l.nascimento?.slice(5, 7)) !== f.aniversarioMes) return false;
    const est = estadoCupom(l);
    if (f.cupom === "nao-usado" && est !== "valido") return false;
    if (f.cupom === "usado" && est !== "usado") return false;
    if (f.cupom === "vencendo" && !(est === "valido" && l.cupom.validade <= somarDias(hojeBR(), 7))) return false;
    const k = telefoneWa(l.whatsapp);
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

export function limparFiltro(b: unknown): FiltroCampanha {
  const o = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
  const f: FiltroCampanha = {};
  if (typeof o.uf === "string" && /^[A-Z]{2}$/.test(o.uf)) f.uf = o.uf;
  if (typeof o.cidade === "string" && o.cidade.trim()) f.cidade = o.cidade.trim().slice(0, 60);
  const m = Number(o.aniversarioMes); if (Number.isInteger(m) && m >= 1 && m <= 12) f.aniversarioMes = m;
  if (["todos", "nao-usado", "usado", "vencendo"].includes(String(o.cupom))) f.cupom = o.cupom as FiltroCampanha["cupom"];
  return f;
}

export const MAX_DESTINATARIOS = 500;

/** Substitui {nome}, {cupom}, {validade}, {link} e {sair}. Sempre garante o link de descadastro. */
export function renderizarMensagem(modelo: string, l: Lead, origem: string): string {
  const v: Record<string, string> = {
    nome: primeiroNome(l.nome), cupom: l.cupom.codigo, validade: diaBR(l.cupom.validade),
    link: `${origem}/cupom/${l.token}`, sair: `${origem}/descadastrar/${l.token}`,
  };
  let texto = modelo.replace(/\{(nome|cupom|validade|link|sair)\}/g, (_, k: string) => v[k]);
  if (!modelo.includes("{sair}")) texto += `\n\nNão quer mais receber ofertas? ${v.sair}`;
  return texto;
}

export function linkWhatsApp(l: Lead, texto: string) {
  return `https://wa.me/${telefoneWa(l.whatsapp)}?text=${encodeURIComponent(texto)}`;
}

export const resumoCampanha = (c: Campanha) => {
  const total = c.destinatarios.length;
  const enviados = c.destinatarios.filter((d) => d.enviadoEm).length;
  const pulados = c.destinatarios.filter((d) => d.pulado && !d.enviadoEm).length;
  return { id: c.id, titulo: c.titulo, criadoEm: c.criadoEm, filtro: c.filtro, total, enviados, pulados, pendentes: total - enviados - pulados };
};
