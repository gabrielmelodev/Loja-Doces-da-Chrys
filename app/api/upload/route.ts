import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { UPLOAD_DIR, checarSenha } from "@/lib/catalogo";
import { supabaseOn, SB_URL } from "@/lib/db";
import { bytesStorage } from "@/lib/uso";

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function POST(req: Request) {
  const negado = checarSenha(req); if (negado) return negado;
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ erro: "Envie uma imagem." }, { status: 400 });
  const ext = TIPOS[file.type];
  if (!ext) return Response.json({ erro: "Use imagem JPG, PNG ou WEBP." }, { status: 400 });
  if (file.size > 3 * 1024 * 1024) return Response.json({ erro: "A imagem deve ter até 3 MB." }, { status: 400 });
  if (supabaseOn) {
    const usado = await bytesStorage();
    if (usado !== null && usado + file.size > 1024 * 1048576 * 0.95) return Response.json({ erro: "O armazenamento gratuito do Supabase está quase cheio. Apague fotos sem uso na aba Uso." }, { status: 507 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const cabeca = bytes.subarray(0, 12);
  const assinaturaOk = ext === "jpg" ? cabeca[0] === 0xff && cabeca[1] === 0xd8 && cabeca[2] === 0xff
    : ext === "png" ? cabeca.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    : cabeca.subarray(0, 4).toString("latin1") === "RIFF" && cabeca.subarray(8, 12).toString("latin1") === "WEBP";
  if (!assinaturaOk) return Response.json({ erro: "O arquivo não parece ser uma imagem válida." }, { status: 400 });
  const nome = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  if (supabaseOn) {
    const r = await fetch(`${SB_URL}/storage/v1/object/produtos/${nome}`, {
      method: "POST", body: bytes,
      headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": file.type, "cache-control": "max-age=31536000" },
    });
    if (!r.ok) return Response.json({ erro: "Falha ao enviar a foto ao Supabase Storage. Confira se o bucket 'produtos' existe." }, { status: 502 });
    return Response.json({ url: `${SB_URL}/storage/v1/object/public/produtos/${nome}` });
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, nome), bytes);
  return Response.json({ url: `/api/imagem/${nome}` });
}
