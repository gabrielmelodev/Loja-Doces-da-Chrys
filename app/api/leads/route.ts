import {
  apagarLead,
  buscarLead,
  buscarLeadPorCodigo,
  explicarErroBanco,
  listarLeads,
  origemDosDados,
  salvarLead,
} from "@/lib/db";

import { leadParaAdmin } from "@/lib/leads";

import {
  celulaCsv,
  checarAdmin,
  erro,
  lerJson,
  limpar,
  ok,
} from "@/lib/seguranca";

import { diaBR } from "@/lib/validacao";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * GET
 * /api/leads                 → Lista todos os clientes
 * /api/leads?codigo=XXXX     → Busca um cupom
 * /api/leads?formato=csv     → Exporta os cadastros
 */
export async function GET(req: Request) {
  const negado = checarAdmin(req);

  if (negado) return negado;

  const url = new URL(req.url);

  const codigo = limpar(url.searchParams.get("codigo"), 20)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

  try {
    // Consulta individual de cupom
    if (codigo) {
      const lead = await buscarLeadPorCodigo(codigo);

      if (!lead) {
        return erro("Cupom não encontrado.", 404);
      }

      return ok({
        lead: leadParaAdmin(lead),
      });
    }

    // Consulta de todos os cadastros
    const registros = await listarLeads();

    if (!Array.isArray(registros)) {
      console.error("[API LEADS] listarLeads() não retornou um array.");

      return erro("Não foi possível consultar os cadastros.", 500);
    }

    const leads = registros.map((lead) => leadParaAdmin(lead));

    // Exportação CSV
    if (url.searchParams.get("formato") === "csv") {
      const cabecalho = [
        "Nome",
        "WhatsApp",
        "E-mail",
        "Cidade",
        "UF",
        "Nascimento",
        "Cupom",
        "Situação do cupom",
        "Validade",
        "Cadastro",
        "Aceita ofertas",
      ];

      const linhas = leads.map((lead) => [
        lead.nome,
        lead.whatsapp,
        lead.email,
        lead.cidade,
        lead.uf,
        lead.nascimento ? diaBR(lead.nascimento) : "",
        lead.cupom.codigo,
        lead.cupom.estado,
        diaBR(lead.cupom.validade),
        lead.criadoEm?.slice(0, 10) || "",
        lead.optout ? "Não" : "Sim",
      ]);

      const csv =
        "\ufeff" +
        [cabecalho, ...linhas]
          .map((linha) => linha.map(celulaCsv).join(";"))
          .join("\r\n");

      return new Response(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="clientes-${new Date()
            .toISOString()
            .slice(0, 10)}.csv"`,
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      });
    }

    // Resposta utilizada pelo painel administrativo
    return ok({
      leads,
      origem: origemDosDados(),
    });
  } catch (e) {
    console.error("[API LEADS] Erro no GET:", e);

    return erro(
      `${codigo ? "Erro ao consultar o cupom." : "Erro ao carregar os cadastros."} ${explicarErroBanco(e)}`,
      500,
    );
  }
}

/**
 * PATCH
 * { token, acao: "resgatar" | "desfazer" | "sair", obs? }
 */
export async function PATCH(req: Request) {
  const negado = checarAdmin(req);

  if (negado) return negado;

  const b = await lerJson(req, 2048);

  if (!b) {
    return erro("Pedido inválido.");
  }

  const token = String(b.token || "").trim();

  if (!token) {
    return erro("Identificação do cliente não informada.");
  }

  try {
    const lead = await buscarLead(token);

    if (!lead) {
      return erro("Cliente não encontrado.", 404);
    }

    const agora = new Date().toISOString();

    switch (b.acao) {
      case "resgatar": {
        if (lead.cupom.usadoEm) {
          return erro("Este cupom já foi usado.", 409);
        }

        const hoje = new Intl.DateTimeFormat("en-CA", {
          timeZone: "America/Sao_Paulo",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date());

        if (lead.cupom.validade < hoje) {
          return erro("Este cupom está vencido.", 409);
        }

        lead.cupom.usadoEm = agora;

        lead.cupom.usadoObs = limpar(b.obs, 120) || undefined;

        break;
      }

      case "desfazer": {
        delete lead.cupom.usadoEm;
        delete lead.cupom.usadoObs;
        break;
      }

      case "sair": {
        if (!lead.optout) {
          lead.optout = {
            em: agora,
            origem: "admin",
          };
        }

        break;
      }

      default:
        return erro("Ação inválida.");
    }

    await salvarLead(lead);

    return ok({
      lead: leadParaAdmin(lead),
    });
  } catch (e) {
    console.error("[API LEADS] Erro no PATCH:", e);

    return erro("Não foi possível atualizar o cadastro.", 500);
  }
}

/**
 * DELETE
 * { token }
 *
 * Elimina definitivamente os dados do cliente.
 */
export async function DELETE(req: Request) {
  const negado = checarAdmin(req);

  if (negado) return negado;

  const b = await lerJson(req, 512);

  if (!b) {
    return erro("Pedido inválido.");
  }

  const token = String(b.token || "").trim();

  if (!token) {
    return erro("Identificação do cliente não informada.");
  }

  try {
    const lead = await buscarLead(token);

    if (!lead) {
      return erro("Cliente não encontrado.", 404);
    }

    await apagarLead(token);

    return ok();
  } catch (e) {
    console.error("[API LEADS] Erro no DELETE:", e);

    return erro("Não foi possível excluir os dados do cliente.", 500);
  }
}
