import { randomInt } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./paths";

const CONTADOR_FILE = path.join(DATA_DIR, "pedido-numero.json");

let fila: Promise<unknown> = Promise.resolve();
const exclusivo = <T,>(fn: () => Promise<T>): Promise<T> => {
  const resultado = fila.then(fn, fn);
  fila = resultado.catch(() => undefined);
  return resultado;
};

async function gravarContador(valor: number) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temporario = `${CONTADOR_FILE}.${process.pid}.tmp`;
  await fs.writeFile(temporario, JSON.stringify(valor, null, 2), "utf8");
  await fs.rename(temporario, CONTADOR_FILE);
}

function gerarCodigoAlternativo() {
  return String(randomInt(1_000_000_000, 10_000_000_000));
}

/** Gera números sequenciais em disco e usa um código aleatório em hospedagem sem disco gravável. */
export async function proximoNumeroPedido(): Promise<string> {
  return exclusivo(async () => {
    if (process.env.VERCEL) return gerarCodigoAlternativo();

    let atual = 0;
    try {
      const valor: unknown = JSON.parse(await fs.readFile(CONTADOR_FILE, "utf8"));
      if (typeof valor !== "number" || !Number.isSafeInteger(valor) || valor < 0) {
        throw new Error("Contador de pedidos inválido.");
      }
      atual = valor;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === "EROFS" || code === "EACCES" || code === "EPERM" || code === "ENOTDIR") {
        return gerarCodigoAlternativo();
      }
      if (code !== "ENOENT") throw e;
    }

    const seguinte = atual + 1;
    if (!Number.isSafeInteger(seguinte)) {
      throw new Error("Limite do contador de pedidos atingido.");
    }
    try {
      await gravarContador(seguinte);
      return String(seguinte).padStart(2, "0");
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === "EROFS" || code === "EACCES" || code === "EPERM" || code === "ENOTDIR") {
        return gerarCodigoAlternativo();
      }
      throw e;
    }
  });
}
