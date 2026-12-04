export type FinalidadeCaixinha =
  | "Presente"
  | "Equipe / colaboradores"
  | "Evento"
  | "Empresa"
  | "Outra ocasião";

export type DetalhesCaixinha = {
  finalidade: FinalidadeCaixinha;
  apresentacao: string;
  mensagem: string;
  sabores: { sabor: string; quantidade: number }[];
};

export type Tamanho = "50 ml" | "200 ml" | "480 ml";

export type ItemPedido = {
  id: string;
  categoria: string;
  nome: string;
  tamanho?: Tamanho;
  quantidade: number;
  preco?: number;
  caixinha?: DetalhesCaixinha;
};

export const CAPACIDADE_CAIXINHA = 24;
export const CHAVE_CARRINHO = "doces-da-chrys:carrinho";
export const CHAVE_CAIXINHA_PENDENTE = "doces-da-chrys:caixinha-pendente";
export const SABORES_CAIXINHA = [
  "Pêssego",
  "Morango",
  "Frutas Vermelhas",
  "Suspiro",
  "Ameixa",
];
export const FINALIDADES_CAIXINHA: FinalidadeCaixinha[] = [
  "Presente",
  "Equipe / colaboradores",
  "Evento",
  "Empresa",
  "Outra ocasião",
];

export const APRESENTACOES_CAIXINHA: Record<FinalidadeCaixinha, string[]> = {
  Presente: ["Cartão com mensagem", "Etiqueta personalizada", "Embalagem para presente"],
  "Equipe / colaboradores": [
    "Cartão de agradecimento",
    "Mensagem para a equipe",
    "Identificação individual",
  ],
  Evento: ["Tag do evento", "Mensagem para convidados", "Tema visual do evento"],
  Empresa: ["Mensagem institucional", "Identificação da empresa", "Kit individual"],
  "Outra ocasião": ["Cartão com mensagem", "Etiqueta personalizada", "Tema a combinar"],
};
