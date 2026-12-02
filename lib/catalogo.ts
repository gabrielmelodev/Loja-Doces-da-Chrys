import { SB_URL, lerCatalogo, salvarCatalogo } from "./db";
import { checarAdmin } from "./seguranca";
import type { Catalogo } from "./types";

export { lerCatalogo, salvarCatalogo };
export type { Item, Categoria, Catalogo } from "./types";
export { DATA_DIR, UPLOAD_DIR } from "./paths";

type CategoriaEntrada = Catalogo["categorias"][number] & { P?: number };

const okImg = (s: string) =>
  /^\/(images|icons|api\/imagem)\/[\w.\-]+$/.test(s) ||
  (SB_URL !== "" &&
    s.startsWith(`${SB_URL}/storage/v1/object/public/produtos/`) &&
    /^[\w\-./:]+$/.test(s));

const num = (v: unknown, nome: string) => {
  const n = Number(v);

  if (!Number.isFinite(n) || n < 0) {
    throw new Error(`${nome} inválido`);
  }

  return Math.round(n * 100) / 100;
};

/** Valida e normaliza o catálogo recebido. */
export function validar(input: unknown): Catalogo {
  const cats = (input as { categorias?: CategoriaEntrada[] } | null)?.categorias;

  if (!Array.isArray(cats) || cats.length === 0 || cats.length > 50) {
    throw new Error("O catálogo precisa de 1 a 50 categorias");
  }

  const ids = new Set<string>();

  return {
    categorias: cats.map((c) => {
      const id = String(c.id || "");

      if (!/^[a-z0-9-]{1,40}$/.test(id) || ids.has(id)) {
        throw new Error(
          `Identificador de categoria inválido ou repetido: "${id}"`,
        );
      }

      ids.add(id);

      const nome = String(c.nome || "")
        .trim()
        .slice(0, 60);

      if (!nome) {
        throw new Error("Toda categoria precisa de nome");
      }

      if (!Array.isArray(c.itens) || c.itens.length > 100) {
        throw new Error(`Itens inválidos em ${nome}`);
      }

      const sabores = new Set<string>();

      // Compatibilidade com dados antigos que ainda utilizam P.
      const precoM = c.M ?? c.P;

      return {
        id,
        nome,
        M: num(precoM, `Preço M de ${nome}`),
        G: num(c.G, `Preço G de ${nome}`),

        itens: c.itens.map((it) => {
          const sabor = String(it.sabor || "")
            .trim()
            .slice(0, 60);

          if (!sabor) {
            throw new Error(`Há um produto sem nome em ${nome}`);
          }

          if (sabores.has(sabor.toLowerCase())) {
            throw new Error(`Produto repetido em ${nome}: ${sabor}`);
          }

          sabores.add(sabor.toLowerCase());

          const imagem = okImg(String(it.imagem))
            ? String(it.imagem)
            : "/icons/icon.svg";

          return {
            sabor,
            descricao: String(it.descricao || "").slice(0, 600),
            imagem,
            estoque: Math.floor(num(it.estoque, `Estoque de ${sabor}`)),
            ativo: !!it.ativo,
          };
        }),
      };
    }),
  };
}

/** Retorna null se autorizado, ou uma Response de erro. */
export const checarSenha = checarAdmin;
