import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/catalogo";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_: Request, { params }: { params: Promise<{ nome: string }> }) {
  const { nome } = await params;
  const m = /^[\w-]+\.(jpg|png|webp)$/.exec(nome);
  if (!m) return new Response("Não encontrada", { status: 404 });
  try {
    const data = await fs.readFile(path.join(UPLOAD_DIR, nome));
    return new Response(new Uint8Array(data), { headers: { "Content-Type": MIME[m[1]], "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch { return new Response("Não encontrada", { status: 404 }); }
}
