/**
 * Gera o cupom como imagem (para a galeria do celular) e como PDF, direto no navegador.
 * Nenhum dado do cliente sai do aparelho nesta etapa. Sem dependências externas.
 */
export type CupomArte = { codigo: string; descricao: string; validadeBr: string; nome?: string };

const LARGURA = 1080, ALTURA = 1350; // proporção 4:5 (boa para Stories, WhatsApp e impressão)
const ROSA = "#E27889", ROSA_ESCURO = "#B8475A", MARROM = "#5a3a28", CREME = "#FFF7F2";

function carregarImagem(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function retanguloArredondado(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/** Quebra o texto em linhas que caibam na largura. */
function quebrar(c: CanvasRenderingContext2D, texto: string, max: number): string[] {
  const linhas: string[] = []; let atual = "";
  for (const palavra of texto.split(/\s+/)) {
    const teste = atual ? `${atual} ${palavra}` : palavra;
    if (c.measureText(teste).width > max && atual) { linhas.push(atual); atual = palavra; } else atual = teste;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

export async function desenharCupom(cupom: CupomArte): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = LARGURA; canvas.height = ALTURA;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Seu navegador não conseguiu gerar a imagem.");

  // fundo
  const fundo = c.createLinearGradient(0, 0, 0, ALTURA);
  fundo.addColorStop(0, CREME); fundo.addColorStop(1, "#FCE6EA");
  c.fillStyle = fundo; c.fillRect(0, 0, LARGURA, ALTURA);

  // moldura
  c.lineWidth = 8; c.strokeStyle = ROSA; retanguloArredondado(c, 36, 36, LARGURA - 72, ALTURA - 72, 40); c.stroke();
  c.lineWidth = 2; c.setLineDash([14, 12]); c.strokeStyle = "rgba(226,120,137,.55)";
  retanguloArredondado(c, 64, 64, LARGURA - 128, ALTURA - 128, 28); c.stroke(); c.setLineDash([]);

  c.textAlign = "center"; c.textBaseline = "alphabetic";

  // logo
  const logo = await carregarImagem("/images/form/logo-chrys.svg");
  let y = 130;
  if (logo) {
    const lw = logo.naturalWidth || 375, lh = logo.naturalHeight || 413, escala = Math.min(300 / lw, 330 / lh);
    c.drawImage(logo, (LARGURA - lw * escala) / 2, y, lw * escala, lh * escala); y += lh * escala + 52;
  } else {
    c.fillStyle = ROSA; c.font = "italic 700 72px Georgia, serif"; c.fillText("Doces da Chrys", LARGURA / 2, y + 80); y += 150;
  }

  // título
  c.fillStyle = ROSA; c.font = "700 26px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
  (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "6px";
  c.fillText("CUPOM DE PRESENTE", LARGURA / 2, y); y += 70;
  (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px";

  c.fillStyle = MARROM; c.font = "italic 400 64px Georgia, 'Times New Roman', serif";
  const desc = quebrar(c, cupom.descricao, LARGURA - 260);
  for (const linha of desc.slice(0, 2)) { c.fillText(linha, LARGURA / 2, y); y += 76; }
  y += 10;

  if (cupom.nome) { c.fillStyle = "rgba(90,58,40,.75)"; c.font = "400 34px system-ui, sans-serif"; c.fillText(`para ${cupom.nome}`, LARGURA / 2, y); y += 40; }
  y += 30;

  // caixa do código (estilo ticket)
  const bx = 120, bw = LARGURA - 240, bh = 190;
  c.fillStyle = "#fff"; retanguloArredondado(c, bx, y, bw, bh, 28); c.fill();
  c.lineWidth = 5; c.setLineDash([22, 14]); c.strokeStyle = ROSA; retanguloArredondado(c, bx, y, bw, bh, 28); c.stroke(); c.setLineDash([]);
  c.fillStyle = "rgba(90,58,40,.6)"; c.font = "600 24px system-ui, sans-serif"; c.fillText("SEU CÓDIGO", LARGURA / 2, y + 52);
  let tam = 92; c.font = `800 ${tam}px ui-monospace, Menlo, Consolas, monospace`;
  while (c.measureText(cupom.codigo).width > bw - 60 && tam > 40) { tam -= 4; c.font = `800 ${tam}px ui-monospace, Menlo, Consolas, monospace`; }
  c.fillStyle = ROSA_ESCURO; c.fillText(cupom.codigo, LARGURA / 2, y + 140);
  y += bh + 70;

  c.fillStyle = MARROM; c.font = "600 38px system-ui, sans-serif"; c.fillText(`Válido até ${cupom.validadeBr}`, LARGURA / 2, y); y += 56;
  c.fillStyle = "rgba(90,58,40,.7)"; c.font = "400 30px system-ui, sans-serif";
  c.fillText("Mostre este cupom ou informe o código no seu pedido.", LARGURA / 2, y); y += 44;
  c.fillText("Uso único, um cupom por cliente.", LARGURA / 2, y);

  c.fillStyle = ROSA; c.font = "italic 400 34px Georgia, serif"; c.fillText("Amor em forma de doce ♥", LARGURA / 2, ALTURA - 100);
  return canvas;
}

const paraBlob = (canvas: HTMLCanvasElement, tipo: "image/png" | "image/jpeg", q = 0.92) =>
  new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Falha ao gerar a imagem."))), tipo, q));

/* ------------------------------------------------------------------ */
/*  PDF mínimo (1 página com a imagem do cupom em JPEG)                */
/* ------------------------------------------------------------------ */

/** Monta um PDF válido com uma única página contendo a imagem JPEG. Exportado para testes. */
export function montarPdf(jpeg: Uint8Array, larguraPx: number, alturaPx: number, titulo = "Cupom Doces da Chrys"): Uint8Array {
  const enc = new TextEncoder();
  const pagW = 420, pagH = Math.round((420 * alturaPx) / larguraPx); // largura A5 em pontos, altura proporcional
  const partes: Uint8Array[] = []; const offsets: number[] = []; let pos = 0;
  const push = (b: Uint8Array | string) => { const u = typeof b === "string" ? enc.encode(b) : b; partes.push(u); pos += u.length; };
  const obj = (n: number, corpo: () => void) => { offsets[n] = pos; push(`${n} 0 obj\n`); corpo(); push("\nendobj\n"); };
  const conteudo = `q ${pagW} 0 0 ${pagH} 0 0 cm /Im0 Do Q`;
  const tituloPdf = "(" + titulo.replace(/[\\()]/g, "").replace(/[^\x20-\x7e]/g, "") + ")";

  push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
  obj(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pagW} ${pagH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => { push(`<< /Type /XObject /Subtype /Image /Width ${larguraPx} /Height ${alturaPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`); push(jpeg); push("\nendstream"); });
  obj(5, () => push(`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`));
  obj(6, () => push(`<< /Title ${tituloPdf} /Producer (Doces da Chrys) >>`));

  const xref = pos;
  push(`xref\n0 7\n0000000000 65535 f \n`);
  for (let n = 1; n <= 6; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const saida = new Uint8Array(pos); let o = 0;
  for (const p of partes) { saida.set(p, o); o += p.length; }
  return saida;
}

/* ------------------------------------------------------------------ */
/*  Ações para o cliente                                              */
/* ------------------------------------------------------------------ */

const nomeArquivo = (c: CupomArte, ext: string) => `cupom-doces-da-chrys-${c.codigo}.${ext}`;

function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nome; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export type Resultado = "compartilhado" | "baixado" | "cancelado";

/** Abre a folha de compartilhar do celular (WhatsApp, "Salvar imagem" na galeria, etc.). Se não existir, baixa o arquivo. */
export async function compartilharImagem(cupom: CupomArte): Promise<Resultado> {
  const blob = await paraBlob(await desenharCupom(cupom), "image/png");
  const arquivo = new File([blob], nomeArquivo(cupom, "png"), { type: "image/png" });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: "Meu cupom Doces da Chrys", text: `Meu cupom Doces da Chrys: ${cupom.codigo}` });
      return "compartilhado";
    } catch (e) { if (e instanceof DOMException && e.name === "AbortError") return "cancelado"; }
  }
  baixar(blob, nomeArquivo(cupom, "png"));
  return "baixado";
}

/** Salva a imagem. No Android baixa direto; no iPhone/Android abre a folha de compartilhar com "Salvar imagem". */
export async function salvarImagem(cupom: CupomArte): Promise<Resultado> {
  const celular = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (celular) return compartilharImagem(cupom);
  baixar(await paraBlob(await desenharCupom(cupom), "image/png"), nomeArquivo(cupom, "png"));
  return "baixado";
}

export async function baixarPdf(cupom: CupomArte): Promise<Resultado> {
  const canvas = await desenharCupom(cupom);
  const jpeg = new Uint8Array(await (await paraBlob(canvas, "image/jpeg", 0.92)).arrayBuffer());
  const pdf = montarPdf(jpeg, canvas.width, canvas.height);
  const blob = new Blob([pdf as BlobPart], { type: "application/pdf" });
  const arquivo = new File([blob], nomeArquivo(cupom, "pdf"), { type: "application/pdf" });
  const celular = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (celular && typeof navigator.canShare === "function" && navigator.canShare({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo], title: "Meu cupom Doces da Chrys" }); return "compartilhado"; }
    catch (e) { if (e instanceof DOMException && e.name === "AbortError") return "cancelado"; }
  }
  baixar(blob, nomeArquivo(cupom, "pdf"));
  return "baixado";
}
