import { criarLead } from "@/lib/db";
import { novoCupom, novoToken } from "@/lib/leads";
import { erro, hashDado, ipDe, lerJson, limitar, limpar, mesmaOrigem, ok, origemDe } from "@/lib/seguranca";
import { POLITICA_VERSAO, type Lead } from "@/lib/types";
import { UFS, celularValido, cpfValido, diaBR, emailValido, hojeBR, nascimentoValido, soDigitos } from "@/lib/validacao";

export const dynamic = "force-dynamic";

const MIN_TEMPO_MS = 1500; // ninguém preenche 5+ campos em menos que isso: é robô

/**
 * Recebe o formulário de boas-vindas, valida TUDO no servidor, grava o cliente e emite o cupom.
 * Resposta: { coupon, token, link, validade, descricao }
 */
export async function POST(req: Request) {
  if (!mesmaOrigem(req)) return erro("Origem não autorizada.", 403);

  const ip = ipDe(req);
  const porIp = limitar(`cadastro:${ip}`, 5, 10 * 60_000);
  const global = limitar("cadastro:global", 300, 60 * 60_000); // trava de segurança contra inundação
  if (!porIp.ok || !global.ok) return erro("Muitas tentativas. Tente de novo em alguns minutos.", 429, { "Retry-After": String(porIp.esperaS || 600) });

  const b = await lerJson(req, 4096);
  if (!b) return erro("Dados inválidos.");

  // Isca para robôs: campo escondido que pessoas não preenchem. Respondemos "sucesso" para não ensinar o robô.
  if (limpar(b.site, 50)) return ok({ coupon: "CHRYS" + "X".repeat(6), token: "0".repeat(32), link: "/", validade: hojeBR(), descricao: "" });
  if (Number(b.tempoMs) < MIN_TEMPO_MS) return erro("Confira os dados e tente novamente.");

  const nome = limpar(b.nome, 80), email = limpar(b.email, 120).toLowerCase(), cidade = limpar(b.cidade, 60);
  const uf = limpar(b.uf, 2).toUpperCase(), whatsapp = soDigitos(String(b.whatsapp ?? "")), cpf = soDigitos(String(b.cpf ?? ""));
  const nascimento = limpar(b.nascimento, 10);

  if (nome.split(" ").filter(Boolean).length < 2) return erro("Informe seu nome e sobrenome.");
  if (!celularValido(whatsapp)) return erro("Informe um celular válido com DDD.");
  if (!emailValido(email)) return erro("Informe um e-mail válido.");
  if (!cidade) return erro("Informe a cidade.");
  if (!UFS.includes(uf)) return erro("Selecione o estado.");
  if (nascimento && !nascimentoValido(nascimento, hojeBR())) return erro("Informe uma data de nascimento válida.");
  if (cpf && !cpfValido(cpf)) return erro("CPF inválido (ou deixe em branco).");
  if (b.consent !== true) return erro("É necessário autorizar o uso dos dados para continuar.");

  const agora = new Date().toISOString();
  for (let tentativa = 0; tentativa < 5; tentativa++) {
    const lead: Lead = {
      token: novoToken(), nome, whatsapp, email, cidade, uf,
      ...(nascimento ? { nascimento } : {}),
      ...(cpf ? { cpfHash: hashDado("cpf", cpf), cpfFim: cpf.slice(-2) } : {}), // CPF inteiro nunca é guardado
      criadoEm: agora,
      consentimento: { em: agora, versao: POLITICA_VERSAO, ipHash: hashDado("ip", ip) },
      cupom: novoCupom(),
    };
    try {
      const r = await criarLead(lead);
      if (r === "codigo-repetido") continue; // sorteia outro código
      if (r === "duplicado") return erro("Já existe um cadastro com esses dados. Se perdeu seu cupom, fale com a gente pelo WhatsApp.", 409);
      return ok({
        coupon: lead.cupom.codigo, token: lead.token, link: `${origemDe(req)}/cupom/${lead.token}`,
        validade: lead.cupom.validade, validadeBr: diaBR(lead.cupom.validade), descricao: lead.cupom.descricao,
      }, { status: 201 });
    } catch (e) {
      console.error("[cadastro] falha ao gravar:", e instanceof Error ? e.message : e);
      return erro("Não foi possível concluir seu cadastro agora. Tente novamente em instantes.", 500);
    }
  }
  return erro("Não foi possível gerar seu cupom. Tente novamente.", 500);
}
