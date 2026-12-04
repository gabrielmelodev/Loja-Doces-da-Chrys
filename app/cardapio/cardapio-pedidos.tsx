"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Download, Gift, Minus, Plus, Search, ShoppingBag, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { WHATSAPP } from "@/lib/contato";
import { salvarImagem } from "@/lib/cupom-arte";
import {
  APRESENTACOES_CAIXINHA,
  CAPACIDADE_CAIXINHA,
  CHAVE_CARRINHO,
  CHAVE_CAIXINHA_PENDENTE,
  FINALIDADES_CAIXINHA,
  SABORES_CAIXINHA,
} from "./caixinha-config";
import type { DetalhesCaixinha, ItemPedido, Tamanho } from "./caixinha-config";
import type { Catalogo } from "@/lib/types";

type PotinhoGrupo = {
  id: string;
  titulo: string;
  detalhe: string;
  sabores: string[];
  tamanho?: Tamanho;
};

type Sobremesa = { nome: string; descricao: string; imagem?: string };

type Cliente = {
  nome: string;
  telefone: string;
  recebimento: "Entrega" | "Retirada";
  rua: string;
  numero: string;
  bairro: string;
  complemento: string;
  referencia: string;
  data: string;
  horario: string;
  pagamento: string;
  observacoes: string;
};

const CLIENTE_INICIAL: Cliente = {
  nome: "",
  telefone: "",
  recebimento: "Entrega",
  rua: "",
  numero: "",
  bairro: "",
  complemento: "",
  referencia: "",
  data: "",
  horario: "",
  pagamento: "Pix",
  observacoes: "",
};

const PAGAMENTOS = ["Pix", "Dinheiro", "Cartão de crédito", "Cartão de débito"];
const PRECO_POTINHO_50ML = 12;

function formatarPreco(valor: number) {
  return `R$ ${valor.toFixed(2).replace(".", ",")}`;
}

function dataLocal() {
  const hoje = new Date();
  hoje.setMinutes(hoje.getMinutes() - hoje.getTimezoneOffset());
  return hoje.toISOString().slice(0, 10);
}

function formatarTelefone(valor: string) {
  const digitos = valor.replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

function normalizarBusca(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

function ehRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null;
}

function ehCaixinhaValida(valor: unknown): valor is DetalhesCaixinha {
  if (!ehRegistro(valor) || !Array.isArray(valor.sabores)) return false;
  const finalidade = FINALIDADES_CAIXINHA.find((opcao) => opcao === valor.finalidade);
  const saboresValidos = valor.sabores.every(
    (item) =>
      ehRegistro(item) &&
      typeof item.sabor === "string" &&
      SABORES_CAIXINHA.includes(item.sabor) &&
      typeof item.quantidade === "number" &&
      Number.isInteger(item.quantidade) &&
      item.quantidade > 0,
  );
  const total = valor.sabores.reduce(
    (soma: number, item: unknown) =>
      soma + (ehRegistro(item) && typeof item.quantidade === "number" ? item.quantidade : 0),
    0,
  );

  return (
    saboresValidos &&
    total === CAPACIDADE_CAIXINHA &&
    finalidade !== undefined &&
    typeof valor.apresentacao === "string" &&
    APRESENTACOES_CAIXINHA[finalidade].includes(valor.apresentacao) &&
    typeof valor.mensagem === "string"
  );
}

function ehItemPedidoValido(valor: unknown): valor is ItemPedido {
  return (
    ehRegistro(valor) &&
    typeof valor.id === "string" &&
    typeof valor.categoria === "string" &&
    typeof valor.nome === "string" &&
    typeof valor.quantidade === "number" &&
    Number.isInteger(valor.quantidade) &&
    valor.quantidade > 0 &&
    (valor.preco === undefined ||
      (typeof valor.preco === "number" && Number.isFinite(valor.preco) && valor.preco >= 0)) &&
    (valor.tamanho === undefined ||
      valor.tamanho === "50 ml" ||
      valor.tamanho === "200 ml" ||
      valor.tamanho === "480 ml") &&
    (valor.caixinha === undefined || ehCaixinhaValida(valor.caixinha))
  );
}

function calcularPrecoItem(item: ItemPedido, catalogo: Catalogo | null) {
  if (item.caixinha) return CAPACIDADE_CAIXINHA * PRECO_POTINHO_50ML;

  if (item.tamanho === "50 ml") return PRECO_POTINHO_50ML;

  if (!catalogo) return item.preco ?? 0;

  const categoriaChave = item.categoria
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .replace(/^potinho de\s+/, "")
    .replace(/^potinho\s+/, "");
  const categoria =
    catalogo.categorias.find((opcao) =>
      opcao.nome
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("pt-BR")
        .includes(categoriaChave),
    ) ??
    catalogo.categorias.find((opcao) =>
      categoriaChave.includes(
        opcao.id.normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLocaleLowerCase("pt-BR"),
      ),
    );

  if (!categoria) return item.preco ?? 0;
  return item.tamanho === "480 ml" ? categoria.G : categoria.M;
}

const CATEGORIAS = [
  { id: "potinhos", titulo: "Potinhos" },
  { id: "encantos-neve-50ml", titulo: "50 ml" },
  { id: "caixinha", titulo: "Caixinha" },
  { id: "mousses", titulo: "Mousse" },
  { id: "cheesecakes", titulo: "Cheesecake" },
  { id: "paves", titulo: "Pavê" },
  { id: "pudins", titulo: "Pudim" },
  { id: "encantos-de-neve", titulo: "Encantos" },
];

export default function CardapioPedidos({
  potinhos,
  cheesecakes,
  mousses,
  paves,
  pudins,
  encantosDeNeve,
}: {
  potinhos: PotinhoGrupo[];
  cheesecakes: Sobremesa[];
  mousses: Sobremesa[];
  paves: Sobremesa[];
  pudins: Sobremesa[];
  encantosDeNeve: Sobremesa[];
}) {
  const [carrinho, setCarrinho] = useState<ItemPedido[]>([]);
  const [carrinhoCarregado, setCarrinhoCarregado] = useState(false);
  const [cliente, setCliente] = useState<Cliente>(CLIENTE_INICIAL);
  const [checkoutAberto, setCheckoutAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [codigoPedido, setCodigoPedido] = useState("");
  const [avisoWhatsApp, setAvisoWhatsApp] = useState(false);
  const [erroArmazenamento, setErroArmazenamento] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState("potinhos");
  const [tamanhos, setTamanhos] = useState<Record<string, Tamanho>>({});
  const [busca, setBusca] = useState("");
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null);
  const quantidadeAnterior = useRef(0);
  const [animarSacola, setAnimarSacola] = useState(false);
  const [avisosAbertos, setAvisosAbertos] = useState(true);
  const [resumoAberto, setResumoAberto] = useState(false);
  const [cupomAberto, setCupomAberto] = useState(false);
  const [cupomGerado, setCupomGerado] = useState("");
  const [cupomValidade, setCupomValidade] = useState("");
  const [salvandoCupom, setSalvandoCupom] = useState(false);
  const [erroCupom, setErroCupom] = useState("");
  const quantidadeTotal = useMemo(
    () =>
      carrinho.reduce(
        (total, item) =>
          total + item.quantidade * (item.caixinha ? CAPACIDADE_CAIXINHA : 1),
        0,
      ),
    [carrinho],
  );
  const totalCesta = useMemo(
    () =>
      carrinho.reduce(
        (total, item) =>
          total + item.quantidade * calcularPrecoItem(item, catalogo),
        0,
      ),
    [carrinho, catalogo],
  );
  const termoBusca = normalizarBusca(busca.trim());
  const potinhosVisiveis = potinhos.map((grupo) => ({
    ...grupo,
    sabores:
      !termoBusca || normalizarBusca(grupo.titulo).includes(termoBusca)
        ? grupo.sabores
        : grupo.sabores.filter((sabor) => normalizarBusca(sabor).includes(termoBusca)),
  }));
  const filtrarSobremesas = (itens: Sobremesa[], categoria: string) =>
    !termoBusca || normalizarBusca(categoria).includes(termoBusca)
      ? itens
      : itens.filter((item) =>
          normalizarBusca(`${item.nome} ${item.descricao}`).includes(termoBusca),
        );
  const cheesecakesVisiveis = filtrarSobremesas(cheesecakes, "cheesecake");
  const moussesVisiveis = filtrarSobremesas(mousses, "mousse");
  const pavesVisiveis = filtrarSobremesas(paves, "pavê");
  const pudinsVisiveis = filtrarSobremesas(pudins, "pudim");
  const encantosVisiveis = filtrarSobremesas(encantosDeNeve, "encantos de neve");
  const totalResultadosBusca =
    potinhosVisiveis.reduce((total, grupo) => total + grupo.sabores.length, 0) +
    cheesecakesVisiveis.length +
    moussesVisiveis.length +
    pavesVisiveis.length +
    pudinsVisiveis.length +
    encantosVisiveis.length;
  const precisaEndereco = cliente.recebimento === "Entrega";

  useEffect(() => {
    const secoes = [
      "potinhos",
      "encantos-neve-50ml",
      "caixinha",
      "mousses",
      "cheesecakes",
      "paves",
      "pudins",
      "encantos-de-neve",
    ]
      .map((id) => document.getElementById(id))
      .filter((elemento): elemento is HTMLElement => !!elemento);

    if (!secoes.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) setCategoriaAtiva(entrada.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );

    secoes.forEach((secao) => observer.observe(secao));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    try {
      const carrinhoSalvo = window.sessionStorage.getItem(CHAVE_CARRINHO);
      const itensSalvos: unknown = carrinhoSalvo ? JSON.parse(carrinhoSalvo) : [];
      if (!Array.isArray(itensSalvos) || !itensSalvos.every(ehItemPedidoValido)) {
        throw new Error("Os itens salvos na sacola têm um formato inválido.");
      }

      let itensRestaurados = itensSalvos;
      const caixinhaPendente = window.sessionStorage.getItem(CHAVE_CAIXINHA_PENDENTE);
      if (caixinhaPendente) {
        const detalhes: unknown = JSON.parse(caixinhaPendente);
        if (!ehCaixinhaValida(detalhes)) {
          throw new Error("A montagem da caixinha salva tem um formato inválido.");
        }

        const id = `caixinha|${JSON.stringify(detalhes)}`;
        const existente = itensRestaurados.find((item) => item.id === id);
        itensRestaurados = existente
          ? itensRestaurados.map((item) =>
              item.id === id ? { ...item, quantidade: item.quantidade + 1 } : item,
            )
          : [
              ...itensRestaurados,
              {
                id,
                categoria: "Caixinha personalizada",
                nome: `Caixinha de ${CAPACIDADE_CAIXINHA} potinhos`,
                tamanho: "50 ml",
                quantidade: 1,
                caixinha: detalhes,
              },
            ];
        window.sessionStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itensRestaurados));
        window.sessionStorage.removeItem(CHAVE_CAIXINHA_PENDENTE);
      }

      setCarrinho(itensRestaurados);
      setCarrinhoCarregado(true);
    } catch (erroRestauracao) {
      console.error("Não foi possível restaurar a sacola:", erroRestauracao);
      setErroArmazenamento(
        "Não foi possível recuperar a sacola neste navegador. Recarregue a página antes de continuar.",
      );
    }
  }, []);

  useEffect(() => {
    fetch("/api/catalogo")
      .then((resposta) => resposta.ok ? resposta.json() : null)
      .then((dados: Catalogo | null) => {
        if (dados?.categorias) setCatalogo(dados);
      })
      .catch((erroCatalogo) => {
        console.error("Não foi possível carregar os preços da sacola:", erroCatalogo);
      });
  }, []);

  useEffect(() => {
    if (!carrinhoCarregado) return;
    try {
      window.sessionStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinho));
      setErroArmazenamento("");
    } catch (erroSalvamento) {
      console.error("Não foi possível salvar a sacola:", erroSalvamento);
      setErroArmazenamento(
        "Não foi possível salvar a sacola neste navegador. Mantenha esta página aberta para não perder os itens.",
      );
    }
  }, [carrinho, carrinhoCarregado]);

  useEffect(() => {
    if (!checkoutAberto) return;
    const overflowBody = document.body.style.overflow;
    const overflowHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const fecharComEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCheckoutAberto(false);
    };
    window.addEventListener("keydown", fecharComEsc);
    return () => {
      document.body.style.overflow = overflowBody;
      document.documentElement.style.overflow = overflowHtml;
      window.removeEventListener("keydown", fecharComEsc);
    };
  }, [checkoutAberto]);

  useEffect(() => {
    if (quantidadeTotal > quantidadeAnterior.current) {
      setAnimarSacola(false);
      window.requestAnimationFrame(() => setAnimarSacola(true));
      window.setTimeout(() => setAnimarSacola(false), 650);
    }
    quantidadeAnterior.current = quantidadeTotal;
  }, [quantidadeTotal]);

  function adicionarItem(categoria: string, nome: string, tamanho?: Tamanho) {
    const id = `${categoria}|${tamanho ?? "sem-tamanho"}|${nome}`;
    setCarrinho((atual) => {
      const existente = atual.find((item) => item.id === id);
      if (existente) {
        return atual.map((item) =>
          item.id === id
            ? { ...item, quantidade: item.quantidade + 1, preco: calcularPrecoItem(item, catalogo) }
            : item,
        );
      }
      const novoItem: ItemPedido = { id, categoria, nome, tamanho, quantidade: 1 };
      return [
        ...atual,
        { ...novoItem, preco: calcularPrecoItem(novoItem, catalogo) },
      ];
    });
  }

  function alterarQuantidade(id: string, variacao: number) {
    setCarrinho((atual) =>
      atual
        .map((item) =>
          item.id === id
            ? { ...item, quantidade: item.quantidade + variacao }
            : item,
        )
        .filter((item) => item.quantidade > 0),
    );
  }

  function atualizarCliente<K extends keyof Cliente>(campo: K, valor: Cliente[K]) {
    setCliente((atual) => ({ ...atual, [campo]: valor }));
  }

  function fecharAvisos() {
    setAvisosAbertos(false);
    try {
      window.sessionStorage.setItem("doces-chrys-aviso-cardapio", "visto");
    } catch {}
  }

  function gerarCupom() {
    const letras = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const aleatorios = Array.from(
      crypto.getRandomValues(new Uint8Array(6)),
      (valor) => letras[valor % letras.length],
    ).join("");
    const codigo = `CHRYS${aleatorios}`;
    const validade = new Date();
    validade.setDate(validade.getDate() + 30);
    const validadeBr = validade.toLocaleDateString("pt-BR");
    setCupomGerado(codigo);
    setCupomValidade(validadeBr);
  }

  async function salvarCupomNaGaleria() {
    if (!cupomGerado || salvandoCupom) return;
    setSalvandoCupom(true);
    setErroCupom("");
    try {
      await salvarImagem({
        codigo: cupomGerado,
        descricao: "Presente de agradecimento",
        validadeBr: cupomValidade,
        nome: cliente.nome.trim().split(/\s+/)[0],
      });
    } catch (erroSalvar) {
      setErroCupom(
        erroSalvar instanceof Error
          ? erroSalvar.message
          : "Não foi possível salvar o cupom.",
      );
    } finally {
      setSalvandoCupom(false);
    }
  }

  async function enviarPedido() {
    if (enviando) return;

    const camposFaltando: string[] = [];
    if (!cliente.nome.trim()) camposFaltando.push("nome");
    if (cliente.telefone.replace(/\D/g, "").length < 10) camposFaltando.push("WhatsApp com DDD");
    if (!cliente.data) camposFaltando.push("data desejada");
    else if (cliente.data < dataLocal()) camposFaltando.push("uma data de hoje em diante");
    if (!cliente.horario) camposFaltando.push("horário");
    if (
      precisaEndereco &&
      (!cliente.rua.trim() || !cliente.numero.trim() || !cliente.bairro.trim())
    ) {
      camposFaltando.push("endereço completo para entrega");
    }

    if (!quantidadeTotal) {
      setErro("Adicione pelo menos um item ao pedido.");
      return;
    }
    if (camposFaltando.length) {
      setErro(`Confira os dados: preencha ${camposFaltando.join(", ")}.`);
      return;
    }

    setEnviando(true);
    setErro("");
    setAvisoWhatsApp(false);
    const popup = window.open("about:blank", "_blank");
    const endereco = precisaEndereco
      ? `${cliente.rua}, ${cliente.numero}, ${cliente.bairro}, Formosa - GO`
      : "";
    const mapa = precisaEndereco
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`
      : "";

    try {
      const resposta = await fetch("/api/pedidos/numero", { method: "POST" });
      const resultado = (await resposta.json()) as {
        codigo?: unknown;
        erro?: unknown;
      };
      if (!resposta.ok) {
        throw new Error(
          typeof resultado.erro === "string"
            ? resultado.erro
            : "Não foi possível preparar o pedido.",
        );
      }
      if (typeof resultado.codigo !== "string" || !/^\d{2,}$/.test(resultado.codigo)) {
        throw new Error("O servidor retornou um número de pedido inválido.");
      }

      const itens = carrinho
        .map((item) => {
          if (!item.caixinha) {
            const preco = calcularPrecoItem(item, catalogo);
            return `• ${item.quantidade} × ${item.nome} (${item.categoria}${item.tamanho ? ` · ${item.tamanho}` : ""}) — ${formatarPreco(preco * item.quantidade)}`;
          }

          const sabores = item.caixinha.sabores
            .map((sabor) => `${sabor.sabor}: ${sabor.quantidade}`)
            .join(", ");
          const mensagemPersonalizada = item.caixinha.mensagem
            ? `\n  Mensagem/detalhes: ${item.caixinha.mensagem}`
            : "";
          const precoCaixinha = calcularPrecoItem(item, catalogo);
          return `• ${item.quantidade} × Caixinha de ${CAPACIDADE_CAIXINHA} potinhos de 50 ml — ${formatarPreco(precoCaixinha * item.quantidade)}\n  Sabores: ${sabores}\n  Finalidade: ${item.caixinha.finalidade}\n  Apresentação desejada: ${item.caixinha.apresentacao}${mensagemPersonalizada}`;
        })
        .join("\n");
      const dadosEndereco = precisaEndereco
        ? `\n*Endereço:* ${endereco}${cliente.complemento ? `, ${cliente.complemento}` : ""}${cliente.referencia ? `\n*Ponto de referência:* ${cliente.referencia}` : ""}${mapa ? `\n*Localização:* ${mapa}` : ""}`
        : "\n*Retirada:* combinar local com a loja";
      const dataAgendada = new Date(`${cliente.data}T00:00:00`).toLocaleDateString("pt-BR");
      gerarCupom();
      const mensagem = `Olá! Gostaria de fazer uma encomenda da Doces da Chrys.\n\n*PEDIDO Nº ${resultado.codigo}*\n\n*ITENS*\n${itens}\n\n*TOTAL DA SACOLA: ${formatarPreco(totalCesta)}*\n\n*DADOS DO CLIENTE*\n*Nome:* ${cliente.nome.trim()}\n*Telefone:* ${cliente.telefone}${dadosEndereco}\n*Data desejada:* ${dataAgendada}\n*Horário desejado:* ${cliente.horario}\n*Forma de pagamento preferida:* ${cliente.pagamento}${cliente.observacoes.trim() ? `\n*Observações:* ${cliente.observacoes.trim()}` : ""}\n\nPor favor, confirme a disponibilidade, os valores e os detalhes da encomenda. Obrigado(a)!`;
      const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
      if (popup) popup.location.href = url;
      else window.location.href = url;

      setCodigoPedido(resultado.codigo);
      setAvisoWhatsApp(true);
      setCupomAberto(true);
      setCarrinho([]);
      setCheckoutAberto(false);
      setResumoAberto(false);
      setCliente(CLIENTE_INICIAL);
    } catch (erroEnvio) {
      popup?.close();
      console.error("Erro ao preparar a encomenda:", erroEnvio);
      setErro(
        erroEnvio instanceof Error
          ? erroEnvio.message
          : "Não foi possível preparar o pedido.",
      );
    } finally {
      setEnviando(false);
    }
  }

  useEffect(() => {
    document
      .querySelector<HTMLElement>('.dc-chips [aria-current="location"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [categoriaAtiva]);

  return (
    <>
      {avisosAbertos && (
        <div className="dc-backdrop dc-welcome-backdrop" role="presentation">
          <section className="dc-sheet dc-welcome" role="dialog" aria-modal="true" aria-labelledby="cardapio-aviso-title">
            <button
              className="dc-sheet-close"
              type="button"
              onClick={fecharAvisos}
              aria-label="Fechar aviso"
            >
              <X size={20} aria-hidden="true" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="dc-welcome-logo"
              src="/images/logo_chrys.png"
              alt="Doces da Chrys"
            />
            <h2 id="cardapio-aviso-title">Bem-vindo à Doces da Chrys</h2>
            <p>Escolha seus doces e monte o pedido com calma.</p>
            <ul>
              <li><strong>Pedido personalizado</strong><span>Confira sabores e tamanhos antes de adicionar.</span></li>
              <li><strong>Confirmação pelo WhatsApp</strong><span>Os valores e a disponibilidade são confirmados pela loja.</span></li>
              <li><strong>Antecedência</strong><span>Encomendas especiais podem precisar de mais tempo.</span></li>
            </ul>
            <button className="dc-cta" type="button" onClick={fecharAvisos}>
              Ver cardápio
            </button>
          </section>
        </div>
      )}

      <div className="dc-search" role="search">
        <label htmlFor="cardapio-busca">Encontre um doce na vitrine</label>
        <div className="dc-search-control">
          <Search size={18} aria-hidden="true" />
          <input
            id="cardapio-busca"
            type="search"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Busque por sabor ou sobremesa"
          />
          {busca && (
            <button type="button" onClick={() => setBusca("")} aria-label="Limpar busca">
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        {busca && (
          <p role="status" aria-live="polite">
            {totalResultadosBusca
              ? `${totalResultadosBusca} opção(ões) encontrada(s).`
              : "Não encontramos esse sabor. Tente outra busca."}
          </p>
        )}
      </div>

      {erroArmazenamento && (
        <p className="dc-alert" role="alert">{erroArmazenamento}</p>
      )}

      <nav className="dc-chips" aria-label="Seções da loja">
        {CATEGORIAS.map((categoria) => (
          <Link
            key={categoria.id}
            href={categoria.id === "caixinha" ? "/cardapio/caixinha" : `#${categoria.id}`}
            aria-current={categoriaAtiva === categoria.id ? "location" : undefined}
            onClick={() => setCategoriaAtiva(categoria.id)}
          >
            {categoria.titulo}
          </Link>
        ))}
      </nav>

      <section className="dc-section" id="potinhos" aria-labelledby="potinhos-title">
        <div className="dc-section-head">
          <h2 id="potinhos-title">Escolha seus potinhos</h2>
          <p>Veja os sabores e coloque na sacola o que você quiser levar.</p>
        </div>

        <div className="dc-lines">
          {potinhosVisiveis.map((grupo, index) => (
            <article
              className={`dc-line${index === 0 ? " is-featured" : ""}`}
              id={grupo.id}
              key={grupo.id}
              aria-labelledby={`linha-${grupo.id}`}
            >
              <h3 id={`linha-${grupo.id}`}>{grupo.titulo}</h3>
              <p className="dc-line-detail">{grupo.detalhe}</p>
              <ul aria-label={`Sabores disponíveis: ${grupo.titulo}`}>
                {grupo.sabores.length === 0 && (
                  <li className="dc-empty">Nenhum sabor nesta busca.</li>
                )}
                {grupo.sabores.map((sabor) => {
                  const id = `${grupo.titulo}|${grupo.tamanho ?? "sem-tamanho"}|${sabor}`;
                  const quantidade = carrinho.find((item) => item.id === id)?.quantidade ?? 0;
                  return (
                    <li className="dc-flavor" key={sabor}>
                      <span className="dc-flavor-name">{sabor}</span>
                      <button
                        key={`${id}-${quantidade}`}
                        className={`dc-add${quantidade ? " is-added" : ""}`}
                        type="button"
                        aria-label={`Colocar ${sabor}${grupo.tamanho ? `, ${grupo.tamanho}` : ""}, da linha ${grupo.titulo}, na sacola. Quantidade na sacola: ${quantidade}.`}
                        onClick={() => adicionarItem(grupo.titulo, sabor, grupo.tamanho)}
                      >
                        {quantidade ? (
                          `${quantidade} na sacola`
                        ) : (
                          <>
                            <Plus size={16} aria-hidden="true" />
                            Adicionar
                          </>
                        )}
                      </button>
                      <InformacoesAlimentares nome={sabor} tamanho={grupo.tamanho} />
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="dc-section dc-promo" id="caixinha" aria-labelledby="caixinha-title">
        <div className="dc-promo-copy">
          <h2 id="caixinha-title">Monte uma caixinha</h2>
          <p>
            Escolha 24 sabores, defina a apresentação e monte sua caixinha.
          </p>
          <Link className="dc-cta" href="/cardapio/caixinha">
            Começar minha caixinha
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="dc-promo-side">
          <ol aria-label="Etapas da caixinha">
            <li><span aria-hidden="true">1</span>Escolha os sabores</li>
            <li><span aria-hidden="true">2</span>Personalize a ocasião</li>
            <li><span aria-hidden="true">3</span>Coloque na sacola</li>
          </ol>
          <p role="note">
            <strong>Caixinhas sob encomenda</strong>
            Faça o pedido com pelo menos 5 dias de antecedência.
          </p>
        </div>
      </section>

      <section className="dc-section" id="travessas" aria-labelledby="travessas-title">
        <div className="dc-section-head">
          <h2 id="travessas-title">Sobremesas por categoria</h2>
          <p>Veja o sabor e o tamanho antes de colocar no pedido.</p>
        </div>

        <DessertGroup
          id="cheesecakes"
          titulo="Potinho de Cheesecake"
          subtitulo="Base amanteigada crocante e recheio cremoso"
          itens={cheesecakesVisiveis}
          onAdd={adicionarItem}
          carrinho={carrinho}
          tamanho={tamanhos.cheesecakes ?? "200 ml"}
          onTamanhoChange={(tamanho) => setTamanhos((atual) => ({ ...atual, cheesecakes: tamanho }))}
        />
        <DessertGroup
          id="mousses"
          titulo="Potinho de Mousse"
          subtitulo="Cremes leves em sabores cítricos, frutados e suaves"
          itens={moussesVisiveis}
          onAdd={adicionarItem}
          carrinho={carrinho}
          tamanho={tamanhos.mousses ?? "200 ml"}
          onTamanhoChange={(tamanho) => setTamanhos((atual) => ({ ...atual, mousses: tamanho }))}
        />
        <DessertGroup
          id="paves"
          titulo="Potinho de Pavê"
          subtitulo="Camadas de biscoito, creme e sabores para compartilhar"
          itens={pavesVisiveis}
          onAdd={adicionarItem}
          carrinho={carrinho}
          tamanho={tamanhos.paves ?? "200 ml"}
          onTamanhoChange={(tamanho) => setTamanhos((atual) => ({ ...atual, paves: tamanho }))}
        />
        <DessertGroup
          id="pudins"
          titulo="Potinho de Pudim"
          subtitulo="Opções cremosas com coberturas especiais"
          itens={pudinsVisiveis}
          onAdd={adicionarItem}
          carrinho={carrinho}
          tamanho={tamanhos.pudins ?? "200 ml"}
          onTamanhoChange={(tamanho) => setTamanhos((atual) => ({ ...atual, pudins: tamanho }))}
        />
        <DessertGroup
          id="encantos-de-neve"
          titulo="Potinho Encantos de Neve"
          subtitulo="Creme de Ninho com o toque especial da Chrys"
          itens={encantosVisiveis}
          onAdd={adicionarItem}
          carrinho={carrinho}
          tamanho={tamanhos.encantosDeNeve ?? "200 ml"}
          onTamanhoChange={(tamanho) => setTamanhos((atual) => ({ ...atual, encantosDeNeve: tamanho }))}
        />

        <p className="dc-note" role="note">
          As linhas “zero açúcar” e “zero lactose” identificam opções do cardápio, mas não substituem a
          confirmação da composição. Se você tem alergia ou restrição alimentar, consulte a loja sobre
          ingredientes e possíveis traços antes de pedir.
        </p>
      </section>

      {avisoWhatsApp && (
        <div className="dc-toast" role="status">
          <span>
            Pedido nº {codigoPedido} preparado. Envie a mensagem aberta no WhatsApp para confirmar sua
            encomenda.
          </span>
          <button type="button" onClick={() => setAvisoWhatsApp(false)} aria-label="Fechar aviso">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      {quantidadeTotal > 0 && !checkoutAberto && (
        <div className={`dc-pill${animarSacola ? " is-bouncing" : ""}`} role="status" aria-live="polite" aria-atomic="true">
          <span className="dc-pill-count">
            <b>{quantidadeTotal}</b>{" "}
            <span className="dc-bag-icon" aria-hidden="true">
              <ShoppingBag size={21} />
              <i />
              <i />
              <i />
            </span>
            {quantidadeTotal === 1 ? "doce na sacola" : "doces na sacola"}
            <small> · {formatarPreco(totalCesta)}</small>
          </span>
          <button type="button" onClick={() => setCheckoutAberto(true)}>
            <ShoppingBag size={18} aria-hidden="true" />
            Ver pedido
          </button>
        </div>
      )}

      {checkoutAberto && (
        <div
          className="dc-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCheckoutAberto(false);
          }}
        >
          <section
            className="dc-sheet dc-checkout"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cardapio-checkout-title"
          >
            <header className="dc-sheet-head">
              <div>
                <h2 id="cardapio-checkout-title">Vamos fechar seu pedido</h2>
                <p>Confira o pedido e diga como você quer receber.</p>
              </div>
              <button type="button" onClick={() => setCheckoutAberto(false)} aria-label="Fechar pedido">
                <X size={20} aria-hidden="true" />
              </button>
            </header>

            <div className="dc-sheet-body">
              <section className="dc-block" aria-labelledby="pedido-itens-title">
                <h3 id="pedido-itens-title">Sua sacola</h3>
                {carrinho.map((item) => (
                  <div className="dc-cart-line" key={item.id}>
                    <div className="dc-cart-name">
                      <strong>{item.nome}</strong>
                      <small>
                        {item.categoria}
                        {item.tamanho ? ` · ${item.tamanho}` : ""}
                      </small>
                      {item.caixinha && (
                        <small>
                          Sabores:{" "}
                          {item.caixinha.sabores
                            .map((sabor) => `${sabor.sabor} (${sabor.quantidade})`)
                            .join(", ")}
                          . Finalidade: {item.caixinha.finalidade}. Apresentação:{" "}
                          {item.caixinha.apresentacao}.
                          {item.caixinha.mensagem && ` Mensagem/detalhes: ${item.caixinha.mensagem}.`}
                        </small>
                      )}
                      <small>
                        {formatarPreco(calcularPrecoItem(item, catalogo) * item.quantidade)}
                      </small>
                    </div>
                    <div className="dc-qty" role="group" aria-label={`Quantidade de ${item.nome}`}>
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.id, -1)}
                        aria-label={`Remover uma unidade de ${item.nome}`}
                      >
                        <Minus size={16} aria-hidden="true" />
                      </button>
                      <output>{item.quantidade}</output>
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.id, 1)}
                        aria-label={`Adicionar uma unidade de ${item.nome}`}
                      >
                        <Plus size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
                <p className="dc-hint">
                  A loja confirmará os valores e a disponibilidade dos itens pelo WhatsApp.
                </p>
              </section>

              <section className="dc-block">
                <h3>Seus dados</h3>
                <div className="dc-fields">
                  <label>
                    Nome completo
                    <input
                      autoComplete="name"
                      value={cliente.nome}
                      onChange={(event) => atualizarCliente("nome", event.target.value)}
                      placeholder="Como podemos chamar você?"
                      required
                    />
                  </label>
                  <label>
                    WhatsApp para contato
                    <input
                      type="tel"
                      autoComplete="tel"
                      value={cliente.telefone}
                      maxLength={16}
                      onChange={(event) => atualizarCliente("telefone", formatarTelefone(event.target.value))}
                      placeholder="(61) 9 9999-9999"
                      required
                    />
                  </label>
                </div>
              </section>

              <section className="dc-block">
                <h3>Como prefere receber?</h3>
                <div className="dc-seg">
                  {(["Entrega", "Retirada"] as const).map((modo) => (
                    <button
                      type="button"
                      key={modo}
                      aria-pressed={cliente.recebimento === modo}
                      onClick={() => atualizarCliente("recebimento", modo)}
                    >
                      {modo}
                    </button>
                  ))}
                </div>
                {precisaEndereco && (
                  <div className="dc-fields">
                    <label className="dc-wide">
                      Rua / Avenida
                      <input
                        autoComplete="street-address"
                        value={cliente.rua}
                        onChange={(event) => atualizarCliente("rua", event.target.value)}
                        placeholder="Nome da rua ou avenida"
                        required
                      />
                    </label>
                    <label>
                      Número
                      <input
                        value={cliente.numero}
                        onChange={(event) => atualizarCliente("numero", event.target.value)}
                        placeholder="Nº"
                        required
                      />
                    </label>
                    <label>
                      Bairro
                      <input
                        autoComplete="address-level3"
                        value={cliente.bairro}
                        onChange={(event) => atualizarCliente("bairro", event.target.value)}
                        placeholder="Seu bairro"
                        required
                      />
                    </label>
                    <label className="dc-wide">
                      Complemento (opcional)
                      <input
                        value={cliente.complemento}
                        onChange={(event) => atualizarCliente("complemento", event.target.value)}
                        placeholder="Apto, casa, bloco..."
                      />
                    </label>
                    <label className="dc-wide">
                      Ponto de referência (opcional)
                      <input
                        value={cliente.referencia}
                        onChange={(event) => atualizarCliente("referencia", event.target.value)}
                        placeholder="Próximo a..."
                      />
                    </label>
                    <p className="dc-hint dc-wide">
                      A loja confirmará a disponibilidade da entrega e a taxa pelo WhatsApp.
                    </p>
                  </div>
                )}
              </section>

              <section className="dc-block">
                <h3>Agende sua encomenda</h3>
                <div className="dc-fields">
                  <label>
                    Data desejada
                    <input
                      type="date"
                      min={dataLocal()}
                      value={cliente.data}
                      onChange={(event) => atualizarCliente("data", event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Horário desejado
                    <input
                      type="time"
                      value={cliente.horario}
                      onChange={(event) => atualizarCliente("horario", event.target.value)}
                      required
                    />
                  </label>
                </div>
                <p className="dc-hint">A data e o horário serão confirmados pela loja.</p>
              </section>

              <section className="dc-block">
                <h3>Forma de pagamento preferida</h3>
                <div className="dc-seg">
                  {PAGAMENTOS.map((pagamento) => (
                    <button
                      type="button"
                      key={pagamento}
                      aria-pressed={cliente.pagamento === pagamento}
                      onClick={() => atualizarCliente("pagamento", pagamento)}
                    >
                      {pagamento}
                    </button>
                  ))}
                </div>
                <p className="dc-hint">O pagamento será combinado diretamente com a loja.</p>
              </section>

              <section className="dc-block">
                <h3>Alguma observação?</h3>
                <label className="dc-notes">
                  <span className="sr-only">Observações do pedido</span>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={cliente.observacoes}
                    onChange={(event) => atualizarCliente("observacoes", event.target.value)}
                    placeholder="Deixe aqui alguma informação importante..."
                  />
                </label>
              </section>
            </div>

            <footer className="dc-sheet-foot">
              {erro && <p className="dc-alert" role="alert">{erro}</p>}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <strong>Total do pedido</strong>
                <strong>{formatarPreco(totalCesta)}</strong>
              </div>
              <p className="dc-hint">
                O WhatsApp abrirá com a mensagem pronta. Toque em Enviar para a loja receber o pedido; a
                confirmação vem depois do retorno da loja.
              </p>
              <button className="dc-cta" type="button" disabled={enviando} onClick={() => setResumoAberto(true)}>
                {enviando ? "Preparando pedido..." : "Revisar pedido"}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </footer>
          </section>
        </div>
      )}

      {resumoAberto && (
        <div
          className="dc-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setResumoAberto(false);
          }}
        >
          <section className="dc-sheet dc-review-modal" role="dialog" aria-modal="true" aria-labelledby="pedido-resumo-title">
            <header className="dc-sheet-head">
              <div>
                <h2 id="pedido-resumo-title">Confira seu pedido</h2>
                <p>Antes de enviar, veja se está tudo certo.</p>
              </div>
              <button type="button" onClick={() => setResumoAberto(false)} aria-label="Voltar ao pedido">
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div className="dc-sheet-body">
              <ul className="dc-summary-list">
                {carrinho.map((item) => (
                  <li key={item.id}>
                    <span>
                      <strong>{item.quantidade} × {item.nome}</strong>
                      <small>{item.categoria}{item.tamanho ? ` · ${item.tamanho}` : ""}</small>
                    </span>
                    <strong>{formatarPreco(calcularPrecoItem(item, catalogo) * item.quantidade)}</strong>
                  </li>
                ))}
              </ul>
              <dl className="dc-summary-details">
                <div><dt>Nome</dt><dd>{cliente.nome}</dd></div>
                <div><dt>WhatsApp</dt><dd>{cliente.telefone}</dd></div>
                <div><dt>Recebimento</dt><dd>{cliente.recebimento}</dd></div>
                {precisaEndereco && (
                  <div>
                    <dt>Entrega</dt>
                    <dd>{cliente.rua}, {cliente.numero} · {cliente.bairro}</dd>
                  </div>
                )}
                <div><dt>Data e horário</dt><dd>{cliente.data && new Date(`${cliente.data}T00:00:00`).toLocaleDateString("pt-BR")} às {cliente.horario}</dd></div>
                <div><dt>Pagamento</dt><dd>{cliente.pagamento}</dd></div>
              </dl>
              {erro && <p className="dc-alert" role="alert">{erro}</p>}
            </div>
            <footer className="dc-sheet-foot">
              <div className="dc-summary-total">
                <strong>Total</strong>
                <strong>{formatarPreco(totalCesta)}</strong>
              </div>
              <button className="dc-cta" type="button" disabled={enviando} onClick={enviarPedido}>
                {enviando ? "Preparando pedido..." : "Confirmar e enviar no WhatsApp"}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </footer>
          </section>
        </div>
      )}

      {cupomAberto && cupomGerado && (
        <div className="dc-backdrop">
          <section className="dc-sheet dc-coupon-modal" role="dialog" aria-modal="true" aria-labelledby="cupom-title">
            <button
              className="dc-sheet-close"
              type="button"
              onClick={() => setCupomAberto(false)}
              aria-label="Fechar cupom"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <div className="dc-coupon-icon"><Gift size={30} aria-hidden="true" /></div>
            <h2 id="cupom-title">Pedido enviado</h2>
            <p>Obrigado pela preferência. Este cupom é um presente da Doces da Chrys.</p>
            <div className="dc-coupon-ticket">
              <span>Presente de agradecimento</span>
              <strong>{cupomGerado}</strong>
              <small>Válido até {cupomValidade}</small>
            </div>
            {erroCupom && <p className="dc-alert" role="alert">{erroCupom}</p>}
            <button className="dc-cta" type="button" disabled={salvandoCupom} onClick={salvarCupomNaGaleria}>
              <Download size={18} aria-hidden="true" />
              {salvandoCupom ? "Preparando imagem..." : "Salvar na galeria"}
            </button>
            <button className="dc-ghost" type="button" onClick={() => setCupomAberto(false)}>
              Continuar vendo o cardápio
            </button>
          </section>
        </div>
      )}
    </>
  );
}

function DessertGroup({
  id,
  titulo,
  subtitulo,
  itens,
  onAdd,
  carrinho,
  tamanho,
  onTamanhoChange,
}: {
  id: string;
  titulo: string;
  subtitulo: string;
  itens: Sobremesa[];
  onAdd: (categoria: string, nome: string, tamanho?: Tamanho) => void;
  carrinho: ItemPedido[];
  tamanho: Tamanho;
  onTamanhoChange: (tamanho: Tamanho) => void;
}) {
  return (
    <section className="dc-group" id={id} aria-labelledby={`titulo-${id}`}>
      <div className="dc-group-head">
        <div>
          <h3 id={`titulo-${id}`}>{titulo}</h3>
          <p>{subtitulo}</p>
        </div>
        <SeletorTamanho
          rotulo={`Tamanho da categoria ${titulo}`}
          tamanho={tamanho}
          onChange={onTamanhoChange}
        />
      </div>
      <div className="dc-grid">
        {itens.length === 0 && (
          <p className="dc-empty">Nenhum produto encontrado nesta categoria.</p>
        )}
        {itens.map((item) => {
          const itemId = `${titulo}|${tamanho}|${item.nome}`;
          const quantidade = carrinho.find((produto) => produto.id === itemId)?.quantidade ?? 0;
          return (
            <DessertProduct
              key={item.nome}
              id={itemId}
              categoria={titulo}
              item={item}
              tamanho={tamanho}
              quantidade={quantidade}
              onAdd={onAdd}
              onTamanhoChange={onTamanhoChange}
            />
          );
        })}
      </div>
    </section>
  );
}

function SeletorTamanho({
  rotulo,
  tamanho,
  onChange,
}: {
  rotulo: string;
  tamanho: Tamanho;
  onChange: (tamanho: Tamanho) => void;
}) {
  return (
    <div className="dc-seg dc-sizes" role="group" aria-label={rotulo}>
      <span>Tamanho</span>
      {(["200 ml", "480 ml"] as Tamanho[]).map((opcao) => (
        <button
          key={opcao}
          type="button"
          aria-pressed={tamanho === opcao}
          onClick={() => onChange(opcao)}
        >
          {opcao}
        </button>
      ))}
    </div>
  );
}

function DessertProduct({
  id,
  categoria,
  item,
  tamanho,
  quantidade,
  onAdd,
  onTamanhoChange,
}: {
  id: string;
  categoria: string;
  item: Sobremesa;
  tamanho: Tamanho;
  quantidade: number;
  onAdd: (categoria: string, nome: string, tamanho?: Tamanho) => void;
  onTamanhoChange: (tamanho: Tamanho) => void;
}) {
  const [visualizacaoAberta, setVisualizacaoAberta] = useState(false);
  const botaoVisualizarRef = useRef<HTMLButtonElement>(null);
  const botaoFecharRef = useRef<HTMLButtonElement>(null);
  const tituloId = `produto-${id.replace(/[^a-z0-9-]/gi, "-")}-titulo`;

  useEffect(() => {
    if (!visualizacaoAberta) return;

    const overflowBody = document.body.style.overflow;
    const overflowHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const fecharComEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVisualizacaoAberta(false);
    };

    window.addEventListener("keydown", fecharComEsc);
    botaoFecharRef.current?.focus();
    return () => {
      document.body.style.overflow = overflowBody;
      document.documentElement.style.overflow = overflowHtml;
      window.removeEventListener("keydown", fecharComEsc);
      botaoVisualizarRef.current?.focus();
    };
  }, [visualizacaoAberta]);

  return (
    <>
      <article className="dc-card">
        <button
          ref={botaoVisualizarRef}
          className="dc-card-view"
          type="button"
          aria-label={`Ver detalhes de ${item.nome}`}
          onClick={() => setVisualizacaoAberta(true)}
        >
          <span className="dc-card-media">
            {item.imagem ? (
              <Image src={item.imagem} alt="" width={480} height={360} sizes="(max-width: 640px) 100vw, 260px" />
            ) : (
              <span className="dc-card-empty" aria-hidden="true">🍰</span>
            )}
          </span>
          <span className="dc-card-body">
            <strong>{item.nome}</strong>
            <span>{item.descricao}</span>
            <span className="dc-card-more">Ver detalhes</span>
          </span>
        </button>
        <button
          key={`${id}-${quantidade}`}
          className={`dc-add dc-add-wide${quantidade ? " is-added" : ""}`}
          type="button"
          aria-label={`Colocar ${item.nome}, ${tamanho}, na sacola. Quantidade na sacola: ${quantidade}.`}
          onClick={() => onAdd(categoria, item.nome, tamanho)}
        >
          <ShoppingBag size={17} aria-hidden="true" />
          {quantidade ? `Adicionar mais · ${quantidade}` : "Adicionar"}
        </button>
      </article>

      {visualizacaoAberta && (
        <div
          className="dc-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setVisualizacaoAberta(false);
          }}
        >
          <section className="dc-sheet dc-product" role="dialog" aria-modal="true" aria-labelledby={tituloId}>
            <button
              ref={botaoFecharRef}
              className="dc-sheet-close"
              type="button"
              aria-label={`Fechar detalhes de ${item.nome}`}
              onClick={() => setVisualizacaoAberta(false)}
            >
              <X size={20} aria-hidden="true" />
            </button>
            <div className="dc-sheet-body">
              {item.imagem ? (
                <Image
                  className="dc-product-image"
                  src={item.imagem}
                  alt={`Imagem de ${item.nome}`}
                  width={640}
                  height={420}
                  sizes="(max-width: 640px) 100vw, 600px"
                />
              ) : (
                <div className="dc-product-image dc-card-empty" aria-hidden="true">🍰</div>
              )}
              <h2 id={tituloId}>{item.nome}</h2>
              <p>{item.descricao}</p>
              <SeletorTamanho
                rotulo={`Tamanho de ${item.nome}`}
                tamanho={tamanho}
                onChange={onTamanhoChange}
              />
              <InformacoesAlimentares nome={item.nome} tamanho={tamanho} />
            </div>
            <footer className="dc-sheet-foot">
              <button
                className="dc-cta"
                type="button"
                onClick={() => {
                  onAdd(categoria, item.nome, tamanho);
                  setVisualizacaoAberta(false);
                }}
              >
                <Plus size={16} aria-hidden="true" />
                Adicionar · {tamanho}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

function InformacoesAlimentares({
  nome,
  tamanho,
}: {
  nome: string;
  tamanho?: Tamanho;
}) {
  const nutrientes = [
    "Valor energético",
    "Carboidratos",
    "Açúcares totais",
    "Açúcares adicionados",
    "Proteínas",
    "Gorduras totais",
    "Gorduras saturadas",
    "Gorduras trans",
    "Fibras alimentares",
    "Sódio",
  ];

  return (
    <details className="dc-info">
      <summary>Ingredientes, restrições e nutrição</summary>
      <p>
        <strong>Ingredientes e alergênicos de {nome}:</strong> informação confirmada ainda será
        fornecida pela loja. Se você tem alergia ou restrição alimentar, confirme os ingredientes e
        possíveis traços antes de pedir.
      </p>
      <div className="dc-table-wrap">
        <table>
          <caption>
            Tabela nutricional de {nome} · porção {tamanho ?? "a confirmar"} · dados pendentes
          </caption>
          <thead>
            <tr>
              <th scope="col">Informação</th>
              <th scope="col">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Porção</th>
              <td>{tamanho ?? "A informar"}</td>
            </tr>
            {nutrientes.map((nutriente) => (
              <tr key={nutriente}>
                <th scope="row">{nutriente}</th>
                <td>A informar</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="dc-note" role="note">
        Os valores ainda não foram publicados. Para uma restrição alimentar, aguarde a confirmação
        direta da loja antes de consumir.
      </p>
    </details>
  );
}
