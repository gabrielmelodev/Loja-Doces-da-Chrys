export type Item = { sabor: string; descricao: string; imagem: string; estoque: number; ativo: boolean };
export type Categoria = { id: string; nome: string; M: number; G: number; itens: Item[] };
export type Catalogo = { categorias: Categoria[] };

export type PedidoItem = { categoria: string; categoriaNome: string; sabor: string; tamanho: "M" | "G"; preco: number };
export type Pedido = {
  codigo: string; token: string; status: string; criadoEm: string;
  cliente: { nome: string; telefone: string };
  entrega: { tipo: "Entrega" | "Retirada"; rua?: string; numero?: string; bairro?: string; complemento?: string; referencia?: string; mapsUrl?: string };
  data: string; hora: string; pagamento: string; observacao?: string;
  presente?: { para: string; mensagem: string };
  itens: PedidoItem[]; subtotal: number; taxa: number; total: number;
  historico?: { status: string; em: string }[];
  saida?: { entregador?: string; previsao?: string; mensagem?: string; em: string };
  avisoPagamento?: { forma: string; em: string };
  pago?: { em: string };
};
export const STATUS = ["novo", "confirmado", "em preparo", "pronto", "saiu para entrega", "entregue", "cancelado"];

/* ---------- Clientes (cadastro de boas-vindas), cupons e campanhas ---------- */
export type Cupom = {
  codigo: string; descricao: string; criadoEm: string;
  validade: string; // AAAA-MM-DD (último dia de uso)
  usadoEm?: string; usadoObs?: string;
};
export type Lead = {
  token: string; // segredo da página do cupom (/cupom/<token>) e do link de descadastro
  nome: string; whatsapp: string; email: string; cidade: string; uf: string;
  nascimento?: string; // AAAA-MM-DD
  cpfHash?: string; cpfFim?: string; // CPF nunca é guardado por inteiro
  criadoEm: string;
  consentimento: { em: string; versao: string; ipHash: string };
  optout?: { em: string; origem: "cliente" | "admin" };
  cupom: Cupom;
};
export type Campanha = {
  id: string; titulo: string; mensagem: string; criadoEm: string;
  filtro: FiltroCampanha;
  destinatarios: { token: string; enviadoEm?: string; pulado?: boolean }[];
};
export type FiltroCampanha = {
  uf?: string; cidade?: string;
  aniversarioMes?: number; // 1-12
  cupom?: "todos" | "nao-usado" | "usado" | "vencendo";
};
export const POLITICA_VERSAO = "2026-11-26";
