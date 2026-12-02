"use client";

import { useEffect, useMemo, useState, type MouseEvent } from "react";
import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
} from "framer-motion";
import SnowGlobe, { requestMotionPermission } from "../components/snow-globe";
import DeadlineCountdown from "../components/countdown";
import Sommelier from "../components/sommelier";
import InstallApp from "../components/install-app";
import ChristmasBackdrop from "../components/christmas-backdrop";

type CategoryId = string;
type Size = "M" | "G";

type SaborCaixa = { sabor: string; nome: string; quantidade: number };

type Product = {
  id: string;
  category: CategoryId;
  flavor: string;
  nomeExibicao: string;
  size: Size | "50 ml";
  price: number;
  caixaNatal?: {
    unidades: number;
    camadas: number;
    unidadesPorCamada: number;
    volumeMl: number;
    precoUnidade: number;
    composicao: SaborCaixa[];
  };
};

type MenuItem = {
  sabor: string;
  nomeExibicao?: string;
  descricao: string;
  imagem: string;
  ativo: boolean;
};

type Category = {
  id: CategoryId;
  nome: string;
  icone?: string;
  M: number;
  G: number;
  itens: MenuItem[];
};

type StoreConfig = {
  prazoEncomendas: string;
  taxaEntrega: number;
  entregaAtiva: boolean;
  caixaNatal?: {
    ativo: boolean;
    capacidade: number;
    camadas: number;
    unidadesPorCamada: number;
    volumeMl: number;
    precoUnidade: number;
    sabores: string[];
  };
  categorias?: Category[];
  produtos?: Record<
    CategoryId,
    {
      M: number;
      G: number;
      itens: Record<string, { ativo: boolean }>;
    }
  >;
};

const MENU: Category[] = [
  {
    id: "mousse",
    nome: "Mousse",
    M: 140,
    G: 160,
    itens: [
      {
        sabor: "Limão",
        descricao:
          "Creme clássico e refrescante, preparado com uma base suave e o toque cítrico do limão, resultando em uma mousse leve, equilibrada e cheia de aroma.",
        imagem: "/images/mousse-1.jpg",
        ativo: true,
      },
      {
        sabor: "Morango",
        descricao:
          "Creme tradicional de textura leve e aveludada, preparado com uma base doce e enriquecido com morangos frescos, que realçam seu sabor natural e irresistível.",
        imagem: "/images/mousse-2.jpg",
        ativo: true,
      },
      {
        sabor: "Maracujá",
        descricao:
          "Creme aerado e delicado, elaborado com uma base cremosa e maracujá puro, proporcionando frescor e um contraste elegante entre doçura e acidez.",
        imagem: "/images/mousse-3.jpg",
        ativo: true,
      },
    ],
  },
  {
    id: "cheesecake",
    nome: "Cheesecake",
    M: 150,
    G: 180,
    itens: [
      {
        sabor: "Morango",
        descricao:
          "Um clássico irresistível: base amanteigada crocante, creme delicadamente cremoso e uma generosa cobertura de morangos frescos em calda artesanal.",
        imagem: "/images/cheesecake-1.jpg",
        ativo: true,
      },
      {
        sabor: "Maracujá",
        descricao:
          "Perfeitamente equilibrado entre doçura e acidez, combina um creme suave com o sabor vibrante do maracujá puro. Finalizado com calda artesanal e sementes crocantes.",
        imagem: "/images/cheesecake-2.jpg",
        ativo: true,
      },
      {
        sabor: "Creme de Ninho",
        descricao:
          "Cremoso, delicado e marcante: um recheio suave inspirado no sabor inconfundível do Leite Ninho, sobre uma base crocante amanteigada, finalizado com uma leve chuva de leite em pó.",
        imagem: "/images/cheesecake-3.jpg",
        ativo: true,
      },
    ],
  },
  {
    id: "pave",
    nome: "Pavê",
    M: 140,
    G: 170,
    itens: [
      {
        sabor: "Tradicional",
        descricao:
          "Camadas suaves de biscoito delicadamente embebidas em leite, intercaladas por um creme aveludado e finalizadas com uma ganache de chocolate brilhante.",
        imagem: "/images/pave-1.jpg",
        ativo: true,
      },
      {
        sabor: "Abacaxi",
        descricao:
          "Creme leve com abacaxi caramelizado, entrelaçado por camadas de biscoito e finalizado com um creme branco aerado, decorado com pedaços extras de abacaxi caramelizado.",
        imagem: "/images/pave-2.jpg",
        ativo: true,
      },
      {
        sabor: "Morango",
        descricao:
          "Creme leve combinado a morangos frescos, disposto em camadas harmoniosas de biscoito e finalizado com um delicado toque de geleia artesanal.",
        imagem: "/images/pave-3.jpg",
        ativo: true,
      },
    ],
  },
];

const WHATSAPP = "5561998474648";

const brl = (n: number | string) => {
  const value = Number(n);

  if (!Number.isFinite(value)) {
    return "Preço indisponível";
  }

  return `R$ ${value.toFixed(2).replace(".", ",")}`;
};

const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const TAB_ICONS: Record<string, string> = {
  mousse: "🍮",
  cheesecake: "🍰",
  pave: "🥧",
};

/** Vibração curtinha (Android) para dar sensação de toque de app nativo. */
const haptic = (ms = 10) => {
  try {
    navigator.vibrate?.(ms);
  } catch {}
};

/* ───────── Estilos (Tailwind) ─────────
   Pinheiro #17402f · verde #1f6b4a · cranberry #b1263a · dourado #f6d36b / #c9a45c
   Só tema claro: grupos brancos sobre o verde de Natal. */

const muted = "text-[#6e6e73]";
const hairline = "border-black/10";
const fillBg = "bg-[#efeff4]";
const candy =
  "bg-[repeating-linear-gradient(135deg,#b1263a_0_8px,#ffffff_8px_16px)]";
const block = "mt-3.5 rounded-[18px] bg-white px-4 py-3.5";
const blockTitle = `mb-2.5 text-[13px] font-semibold ${muted}`;
const fieldLabel = `grid gap-1 text-[12px] font-medium ${muted}`;
const input = `min-h-[46px] w-full rounded-xl border-0 px-3.5 py-3 text-[17px] text-[#1d1d1f] outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-[#1f6b4a] ${fillBg}`;
const segActive = "bg-white text-[#1d1d1f] shadow";
const totalRow = "flex items-baseline justify-between pt-2.5 text-[15px]";

function Bulbs() {
  const tones = [
    "text-[#ff5b6b]",
    "text-[#f6d36b]",
    "text-[#52d69a]",
    "text-[#fff1c9]",
  ];

  return (
    <div
      className="mx-auto mt-3.5 flex h-2.5 max-w-[640px] justify-between px-[22px]"
      aria-hidden="true"
    >
      {Array.from({ length: 22 }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 w-1.5 animate-pulse rounded-full bg-current shadow-[0_0_8px_1px_currentColor] motion-reduce:animate-none ${tones[i % 4]} ${i % 2 === 0 ? "translate-y-[3px]" : ""}`}
          style={{ animationDelay: `${(i % 5) * 0.4}s` }}
        />
      ))}
    </div>
  );
}

function aplicarControleLocal(config: StoreConfig): Category[] {
  const caixa = config.caixaNatal;
  if (
    caixa &&
    (typeof caixa.ativo !== "boolean" ||
      !Number.isInteger(caixa.capacidade) ||
      caixa.capacidade < 1 ||
    !Number.isInteger(caixa.camadas) ||
    caixa.camadas < 1 ||
    !Number.isInteger(caixa.unidadesPorCamada) ||
    caixa.unidadesPorCamada < 1 ||
    caixa.capacidade !== caixa.camadas * caixa.unidadesPorCamada ||
      !Number.isInteger(caixa.volumeMl) ||
      caixa.volumeMl < 1 ||
      !Number.isFinite(caixa.precoUnidade) ||
      caixa.precoUnidade <= 0 ||
      !Array.isArray(caixa.sabores) ||
      caixa.sabores.length === 0 ||
      caixa.sabores.some((sabor) => typeof sabor !== "string" || !sabor.trim()) ||
      new Set(caixa.sabores.map((sabor) => sabor.trim().toLowerCase())).size !==
        caixa.sabores.length)
  ) {
    throw new Error("Confira as configurações da Caixa de Natal.");
  }

  if (Array.isArray(config.categorias)) {
    const ids = new Set<string>();

    return config.categorias.map((categoria) => {
      if (
        !categoria ||
        typeof categoria.id !== "string" ||
        !/^[a-z0-9-]{1,40}$/.test(categoria.id) ||
        ids.has(categoria.id) ||
        typeof categoria.nome !== "string" ||
        !categoria.nome.trim() ||
        !Number.isFinite(categoria.M) ||
        categoria.M < 0 ||
        !Number.isFinite(categoria.G) ||
        categoria.G < 0 ||
        !Array.isArray(categoria.itens)
      ) {
        throw new Error("Confira os dados das categorias no controle da loja.");
      }

      ids.add(categoria.id);
      const sabores = new Set<string>();
      const itens = categoria.itens.map((item) => {
        if (
          !item ||
          typeof item.sabor !== "string" ||
          !item.sabor.trim() ||
          sabores.has(item.sabor.trim().toLowerCase()) ||
          (item.nomeExibicao !== undefined &&
            (typeof item.nomeExibicao !== "string" || !item.nomeExibicao.trim())) ||
          typeof item.descricao !== "string" ||
          typeof item.imagem !== "string" ||
          !item.imagem.startsWith("/") ||
          item.imagem.startsWith("//") ||
          typeof item.ativo !== "boolean"
        ) {
          throw new Error(`Confira os produtos da categoria ${categoria.nome}.`);
        }

        sabores.add(item.sabor.trim().toLowerCase());
        return { ...item, sabor: item.sabor.trim() };
      });

      return {
        ...categoria,
        id: categoria.id,
        nome: categoria.nome.trim(),
        icone: typeof categoria.icone === "string" ? categoria.icone : undefined,
        itens,
      };
    });
  }

  return MENU.map((categoria) => {
    const produto = config.produtos?.[categoria.id];

    return {
      ...categoria,
      M:
        typeof produto?.M === "number" &&
        Number.isFinite(produto.M) &&
        produto.M >= 0
          ? produto.M
          : categoria.M,
      G:
        typeof produto?.G === "number" &&
        Number.isFinite(produto.G) &&
        produto.G >= 0
          ? produto.G
          : categoria.G,
      itens: categoria.itens.map((item) => {
        const controle = produto?.itens?.[item.sabor];

        return {
          ...item,
          ativo:
            typeof controle?.ativo === "boolean"
              ? controle.ativo
              : item.ativo,
        };
      }),
    };
  });
}

export default function HomePage() {
  const [sizes, setSizes] = useState<Partial<Record<CategoryId, Size>>>({});
  const [menu, setMenu] = useState<Category[]>(MENU);
  const [storeConfig, setStoreConfig] = useState<StoreConfig | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadStoreConfig() {
      try {
        const response = await fetch("/config/controle-producao.json", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Não foi possível carregar o controle da loja");
        }

        const config = (await response.json()) as StoreConfig;

        if (!cancelled) {
          setStoreConfig(config);
          setMenu(aplicarControleLocal(config));
        }
      } catch (error) {
        console.error("Erro ao carregar configuração local da loja:", error);

        if (!cancelled) {
          setStoreConfig(null);
          setMenu(MENU);
        }
      }
    }

    loadStoreConfig();

    return () => {
      cancelled = true;
    };
  }, []);

  const [cart, setCart] = useState<Product[]>([]);
  const [saboresCaixa, setSaboresCaixa] = useState<Record<string, number>>({});
  const [capacidadeEscolhida, setCapacidadeEscolhida] = useState<number | null>(
    null,
  );
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [caixaOpen, setCaixaOpen] = useState(false);

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    fulfillment: "Entrega",
    street: "",
    number: "",
    neighborhood: "",
    complement: "",
    reference: "",
    date: "",
    time: "",
    payment: "Pix",
    notes: "",
    gift: "",
    giftTo: "",
    giftMsg: "",
  });

  const [sending, setSending] = useState(false);

  const [whatsappReady, setWhatsappReady] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [locationUrl, setLocationUrl] = useState("");
  const [orderError, setOrderError] = useState("");

  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();

  const [snowOn, setSnowOn] = useState(true);

  const [toast, setToast] = useState<{
    id: number;
    text: string;
  } | null>(null);

  const [activeCat, setActiveCat] = useState("");

  useEffect(() => {
    try {
      if (localStorage.getItem("doces-neve") === "0") setSnowOn(false);
    } catch {}
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  // Checkout aberto: trava a rolagem do fundo e fecha com a tecla Esc.
  useEffect(() => {
    if (!checkoutOpen && !caixaOpen) return;

    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCheckoutOpen(false);
        setCaixaOpen(false);
      }
    };

    addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      removeEventListener("keydown", onKey);
    };
  }, [checkoutOpen, caixaOpen]);

  // Destaca na barra inferior a categoria que está na tela.
  useEffect(() => {
    const els = menu
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => !!el);

    if (!els.length || !("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => e.isIntersecting && setActiveCat(e.target.id)),
      { rootMargin: "-35% 0px -55% 0px" },
    );

    els.forEach((el) => io.observe(el));

    return () => io.disconnect();
  }, [menu]);

  function toggleSnow() {
    const next = !snowOn;
    setSnowOn(next);
    haptic(8);

    try {
      localStorage.setItem("doces-neve", next ? "1" : "0");
    } catch {}

    if (next) requestMotionPermission();
  }

  function goToCategory(event: MouseEvent<HTMLAnchorElement>, id: string) {
    event.preventDefault();
    haptic(6);
    setActiveCat(id);

    document.getElementById(id)?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price, 0),
    [cart],
  );

  const quantity = cart.length;

  const deliveryFee =
    customer.fulfillment === "Entrega" ? (storeConfig?.taxaEntrega ?? 10) : 0;

  const finalTotal = total + deliveryFee;
  const caixaNatal = storeConfig?.caixaNatal;
  const unidadesSelecionadas = Object.values(saboresCaixa).reduce(
    (soma, quantidade) => soma + quantidade,
    0,
  );
  const totalCaixa = caixaNatal
    ? unidadesSelecionadas * caixaNatal.precoUnidade
    : 0;
  const unidadesFechamento = capacidadeEscolhida ?? caixaNatal?.capacidade ?? 0;
  const perguntarFechamentoCom12 =
    !!caixaNatal &&
    unidadesSelecionadas === caixaNatal.unidadesPorCamada &&
    capacidadeEscolhida === null;

  const orderDeadline = storeConfig?.prazoEncomendas ?? "2026-12-24";

  const deadlineReached = today() > orderDeadline;

  const dateIsValid =
    !!customer.date &&
    customer.date >= today() &&
    customer.date <= orderDeadline;

  const dateLimitLabel = orderDeadline.split("-").reverse().join("/");

  const updateCustomer = (field: keyof typeof customer, value: string) =>
    setCustomer((current) => ({ ...current, [field]: value }));

  const needsAddress = customer.fulfillment === "Entrega";

  const formIncomplete =
    !cart.length ||
    deadlineReached ||
    !dateIsValid ||
    !customer.name.trim() ||
    !customer.phone.trim() ||
    !customer.time ||
    (needsAddress &&
      (!customer.street.trim() ||
        !customer.number.trim() ||
        !customer.neighborhood.trim()));

  function addToCart(category: Category, flavor: string) {
    const item = category.itens.find((entry) => entry.sabor === flavor);

    if (!item || !item.ativo) return;

    const size = sizes[category.id] || "M";
    const price = Number(category[size]);

    if (!Number.isFinite(price) || price <= 0) {
      console.error("Preço inválido:", {
        categoria: category.nome,
        tamanho: size,
        preco: category[size],
      });

      setToast({
        id: Date.now(),
        text: "Preço indisponível. Tente novamente.",
      });

      return;
    }

    haptic();
    const nomeExibicao =
      item.nomeExibicao || `${category.nome} de ${flavor}`;

    setToast({
      id: Date.now(),
      text: `${nomeExibicao} (${size}) adicionado`,
    });

    setCart((current) => [
      ...current,
      {
        id: `${category.id}-${flavor}-${size}-${Date.now()}-${Math.random()}`,
        category: category.id,
        flavor,
        nomeExibicao,
        size,
        price,
      },
    ]);
  }

  function recommend(categoryId: string, flavor: string) {
    const category = menu.find((c) => c.id === categoryId);
    if (category) addToCart(category, flavor);
  }

  function removeFromCart(id: string) {
    setCart((current) => current.filter((item) => item.id !== id));
  }

  function alterarSaborCaixa(sabor: string, quantidade: number) {
    if (!caixaNatal) return;
    setCapacidadeEscolhida(null);
    setSaboresCaixa((atual) => {
      const totalAtual = Object.values(atual).reduce((soma, valor) => soma + valor, 0);
      if (
        quantidade > 0 &&
        (totalAtual >= caixaNatal.capacidade ||
          (totalAtual === caixaNatal.unidadesPorCamada &&
            capacidadeEscolhida === null))
      ) {
        return atual;
      }
      const novoValor = Math.max(0, (atual[sabor] || 0) + quantidade);
      return { ...atual, [sabor]: novoValor };
    });
  }

  function adicionarCaixaNatal() {
    if (!caixaNatal || unidadesSelecionadas !== unidadesFechamento) return;
    const categoria = menu.find((item) => item.id === "encantos-de-neve");
    const composicao = caixaNatal.sabores
      .map((sabor) => {
        const quantidade = saboresCaixa[sabor] || 0;
        const item = categoria?.itens.find((produto) => produto.sabor === sabor);
        return quantidade > 0
          ? {
              sabor,
              nome: item?.nomeExibicao || `Encantos de ${sabor}`,
              quantidade,
            }
          : null;
      })
      .filter((item): item is SaborCaixa => item !== null);

    setCart((atual) => [
      ...atual,
      {
        id: `caixa-natal-${Date.now()}-${Math.random()}`,
        category: "caixa-natal",
        flavor: "Caixa de Natal",
        nomeExibicao: "Caixa de Natal",
        size: "50 ml",
        price: totalCaixa,
        caixaNatal: {
          unidades: unidadesSelecionadas,
          camadas: unidadesSelecionadas / caixaNatal.unidadesPorCamada,
          unidadesPorCamada: caixaNatal.unidadesPorCamada,
          volumeMl: caixaNatal.volumeMl,
          precoUnidade: caixaNatal.precoUnidade,
          composicao,
        },
      },
    ]);
    setSaboresCaixa({});
    setCapacidadeEscolhida(null);
    setCaixaOpen(false);
    setToast({
      id: Date.now(),
      text: `Caixa de Natal montada · ${brl(totalCaixa)}`,
    });
  }

  async function sendOrder() {
    if (sending || formIncomplete) return;

    setSending(true);
    setWhatsappReady(false);
    setOrderError("");

    const popup = window.open("about:blank", "_blank");
    const mapsUrl = needsAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${customer.street}, ${customer.number}, ${customer.neighborhood}, Formosa - GO`)}`
      : "";

    try {
      const response = await fetch("/api/pedidos/numero", { method: "POST" });
      const resultado = (await response.json()) as {
        codigo?: unknown;
        erro?: unknown;
      };
      if (!response.ok) {
        throw new Error(
          typeof resultado.erro === "string"
            ? resultado.erro
            : "Não foi possível preparar o pedido.",
        );
      }
      if (typeof resultado.codigo !== "string" || !/^\d{2,}$/.test(resultado.codigo)) {
        throw new Error("O servidor retornou um número de pedido inválido.");
      }

      const codigo = resultado.codigo;
      const lines = cart.map((item) => {
        if (item.caixaNatal) {
          const sabores = item.caixaNatal.composicao
            .map((sabor) => `${sabor.quantidade} × ${sabor.nome}`)
            .join(", ");
          return `• Caixa de Natal — ${item.caixaNatal.unidades} unidades de ${item.caixaNatal.volumeMl} ml (${item.caixaNatal.camadas} camadas de ${item.caixaNatal.unidadesPorCamada}, ${brl(item.caixaNatal.precoUnidade)} cada): ${sabores} — ${brl(item.price)}`;
        }
        return `• ${item.nomeExibicao} — tamanho ${item.size} — ${brl(item.price)}`;
      });

      const address = needsAddress
        ? `\n*Endereço:* ${customer.street}, ${customer.number} — ${customer.neighborhood}${customer.complement ? `, ${customer.complement}` : ""}${customer.reference ? `\n*Referência:* ${customer.reference}` : ""}`
        : "\n*Retirada:* combinar local com a loja";

      const message = `Olá! Gostaria de confirmar esta encomenda da Doces da Chrys.\n\n*PEDIDO Nº ${codigo}*\n\n${lines.join("\n")}\n\n*Subtotal dos produtos: ${brl(total)}*\n*Taxa de entrega: ${brl(deliveryFee)}*\n*TOTAL: ${brl(finalTotal)}*\n\n*DADOS DO CLIENTE*\n*Nome:* ${customer.name}\n*Telefone:* ${customer.phone}${address}\n*Data agendada:* ${customer.date.split("-").reverse().join("/")}\n*Horário desejado:* ${customer.time}\n*Forma de pagamento:* ${customer.payment}${customer.notes.trim() ? `\n*Observações:* ${customer.notes}` : ""}${customer.gift ? `\n\n*🎁 É PRESENTE!*\n*Para:* ${customer.giftTo || "—"}\n*Cartão de Natal:* ${customer.giftMsg || "—"}` : ""}\n\nPor favor, confirme a disponibilidade, o valor final e os detalhes para pagamento. Obrigado(a)!`;

      const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
      if (popup) popup.location.href = url;
      else window.location.href = url;

      setOrderNumber(codigo);
      setLocationUrl(mapsUrl);
      setWhatsappReady(true);
      setCart([]);
      setCheckoutOpen(false);
    } catch (e) {
      popup?.close();
      console.error("Erro ao preparar o pedido:", e);
      setOrderError(
        e instanceof Error ? e.message : "Não foi possível preparar o pedido.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="natal-app relative isolate min-h-screen overflow-x-hidden bg-[#17402f] pb-[calc(72px+env(safe-area-inset-bottom))] pt-[calc(env(safe-area-inset-top)+30px)] font-sans text-[17px] leading-[1.4] tracking-[-0.01em] text-[#1d1d1f] antialiased [-webkit-tap-highlight-color:transparent] [&_:focus-visible]:outline [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#f6d36b] [&_button:disabled]:cursor-not-allowed [&_button]:cursor-pointer [&_button]:touch-manipulation">
      <ChristmasBackdrop />

      {snowOn && <SnowGlobe paused={checkoutOpen || caixaOpen} />}

      {whatsappReady && (
        <div
          className="mx-4 mt-3 flex flex-col items-start gap-3 rounded-2xl bg-white px-3.5 py-3 text-[15px] text-[#1d1d1f] shadow-lg"
          role="status"
        >
          <div className="flex w-full items-start justify-between gap-3">
            <span>
              Pedido nº {orderNumber}: envie a mensagem aberta no WhatsApp para
              confirmar com a loja.
            </span>
            <button
              type="button"
              className={`px-1 text-[22px] leading-none ${muted}`}
              aria-label="Fechar aviso"
              onClick={() => setWhatsappReady(false)}
            >
              ×
            </button>
          </div>
          {locationUrl && (
            <a
              className="rounded-xl bg-[#1f6b4a] px-4 py-2.5 font-semibold text-white"
              href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`📍 Localização do pedido nº ${orderNumber}: ${locationUrl}`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Enviar localização em outra mensagem
            </a>
          )}
        </div>
      )}

      {/* Abertura */}
      <header className="mx-auto max-w-[640px] px-4 pb-2 pt-3 text-center">
        <Image
          className="block h-auto w-full mb-8 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,.45)]"
          src="/images/banner.jpg"
          alt="Doces da Chrys, com luzinhas e árvore de Natal ao fundo"
          width={1080}
          height={518}
          priority
          unoptimized
        />

        <motion.h1
          className="mb-2 mt-8 text-[clamp(36px,10vw,52px)] font-bold leading-[1.04] tracking-[-0.035em] text-white"
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
        >
          <span>Encomendas</span> <em className="not-italic">para o</em>{" "}
          <span>Natal</span>
        </motion.h1>

        <div
          aria-hidden="true"
          className="mx-auto mb-3 flex w-44 items-center gap-3 text-[#f6d36b]"
        >
          <span className="h-px flex-1 bg-[#c9a45c]/60" />
          <span>✦</span>
          <span className="h-px flex-1 bg-[#c9a45c]/60" />
        </div>

        <p className="mx-auto mb-4 max-w-[34ch] leading-[1.45] text-white/80">
          Mousses, cheesecakes e pavês feitos sob encomenda para a sua ceia.
          Escolha seus sabores, monte o pedido e agende a entrega.
        </p>

        <div className="mb-3.5 flex flex-col gap-0.5 rounded-2xl bg-white/10 px-4 py-3 text-left ring-1 ring-inset ring-[#c9a45c]/45 backdrop-blur-sm">
          <strong className="text-[15px] font-semibold text-[#f6d36b]">
            🎄 Encomendas até 24/12
          </strong>
          <span className="text-[13px] text-white/70">
            Pedidos para produção de Natal sujeitos à disponibilidade.
          </span>
        </div>

        <DeadlineCountdown deadline={orderDeadline} />

        <InstallApp />

        <button
          className="mx-auto mb-2 mt-3.5 block h-[52px] w-[min(100%,360px)] rounded-full bg-[#f6d36b] text-[17px] font-semibold text-[#17402f] shadow-[0_8px_24px_rgba(246,211,107,.28)] transition-transform active:scale-[.98]"
          onClick={() =>
            document
              .getElementById("menu")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          Escolher meus doces
        </button>
      </header>

      <Bulbs />

      {/* Barra de abas (inferior) */}
      <nav
        aria-label="Categorias"
        className="fixed inset-x-0 bottom-0 z-50 flex justify-start overflow-x-auto border-t border-white/10 bg-[#0f2f22]/80 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150"
      >
        {menu.map((category) => {
          const active = activeCat === category.id;

          return (
            <a
              key={category.id}
              href={`#${category.id}`}
              aria-current={active ? "true" : undefined}
              onClick={(event) => goToCategory(event, category.id)}
              className={`flex h-14 min-w-[72px] max-w-[150px] flex-1 flex-col items-center justify-center text-[10px] font-medium tracking-[0.01em] ${
                active ? "text-[#f6d36b]" : "text-white/60"
              }`}
            >
              <span
                className={`text-[22px] leading-[1.1] transition ${active ? "scale-110" : "opacity-70 grayscale"}`}
                aria-hidden="true"
              >
                {category.icone || TAB_ICONS[category.id] || "✦"}
              </span>
              {category.nome}
            </a>
          );
        })}
      </nav>

      <Sommelier menu={menu} onPick={recommend} />

      {/* Cardápio */}
      <main id="menu" className="mx-auto max-w-[640px] px-4 pt-3">
        {caixaNatal?.ativo && (
          <section
            id="caixa-de-natal"
            className="mb-[22px] overflow-hidden rounded-[22px] bg-white p-4 shadow-[0_12px_32px_rgba(0,0,0,.28)] ring-1 ring-[#c9a45c]/40"
          >
            <div aria-hidden="true" className={`-mx-4 -mt-4 mb-4 h-1.5 ${candy}`} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[24px] font-bold tracking-[-0.03em]">
                  🎁 Caixa de Natal
                </h2>
                <p className={`mt-1 text-sm ${muted}`}>
                  {caixaNatal.camadas} camadas de {caixaNatal.unidadesPorCamada}{" "}
                  · {caixaNatal.capacidade} potinhos de {caixaNatal.volumeMl} ml
                </p>
              </div>
              <button
                type="button"
                className="min-h-12 rounded-xl bg-[#1f6b4a] px-5 py-3 text-sm font-semibold text-white"
                onClick={() => {
                  setCapacidadeEscolhida(null);
                  setCaixaOpen(true);
                }}
              >
                Montar minha caixa
              </button>
            </div>
            <p className={`mt-2 text-sm ${muted}`}>
              {brl(caixaNatal.precoUnidade)} por potinho · Caixa completa:{" "}
              {brl(caixaNatal.capacidade * caixaNatal.precoUnidade)}
            </p>
          </section>
        )}

        {menu.map((category, categoryIndex) => {
          const selected = sizes[category.id] || "M";

          return (
            <motion.section
              id={category.id}
              key={category.id}
              className="mb-[22px] scroll-mt-[calc(env(safe-area-inset-top)+40px)] overflow-hidden rounded-[22px] bg-white px-4 pb-1.5 shadow-[0_12px_32px_rgba(0,0,0,.28)] ring-1 ring-[#c9a45c]/40"
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{
                duration: 0.5,
                delay: categoryIndex * 0.04,
              }}
            >
              <div aria-hidden="true" className={`-mx-4 h-1.5 ${candy}`} />

              <div
                className={`flex items-center justify-between gap-3 border-b pb-3 pt-3.5 ${hairline}`}
              >
                <h2 className="flex items-center gap-2 text-[28px] font-bold tracking-[-0.03em]">
                  <span aria-hidden="true" className="text-[24px]">
                    {category.icone || TAB_ICONS[category.id] || "✦"}
                  </span>
                  {category.nome}
                </h2>

                <div
                  className={`inline-grid grid-cols-2 rounded-[10px] p-0.5 ${fillBg}`}
                  role="group"
                  aria-label={`Tamanho de ${category.nome}`}
                >
                  {(["M", "G"] as Size[]).map((size) => (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={size === selected}
                      className={`grid min-w-[70px] rounded-lg px-2.5 py-[5px] text-[14px] font-semibold leading-tight ${
                        size === selected ? segActive : muted
                      }`}
                      onClick={() =>
                        setSizes((current) => ({
                          ...current,
                          [category.id]: size,
                        }))
                      }
                    >
                      {size}
                      <span className="text-[11px] font-medium">
                        {brl(category[size])}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {category.itens.map((item, itemIndex) => {
                const unavailable = !item.ativo;

                return (
                  <motion.article
                    key={item.sabor}
                    className={`grid grid-cols-[96px_1fr] items-start gap-x-3.5 gap-y-2.5 border-b py-4 last:border-b-0 ${hairline}`}
                    initial={reduceMotion ? false : { opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: 0.35,
                      delay: itemIndex * 0.06,
                    }}
                  >
                    <Image
                      className="row-span-2 h-24 w-24 rounded-2xl object-cover"
                      src={item.imagem}
                      alt={item.nomeExibicao || `${category.nome} de ${item.sabor}`}
                      width={210}
                      height={140}
                      loading="lazy"
                      unoptimized
                    />

                    <div>
                      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">
                        {item.nomeExibicao || item.sabor}
                      </h3>

                      <p
                        className={`mt-0.5 line-clamp-3 text-[14px] leading-snug ${muted}`}
                      >
                        {item.descricao}
                      </p>

                    </div>

                    <button
                      className="col-start-2 min-h-[36px] self-end justify-self-start rounded-full bg-[#b1263a] px-4 text-[15px] font-semibold text-white shadow-[0_4px_12px_rgba(177,38,58,.3)] transition-transform active:scale-95 disabled:bg-[#efeff4] disabled:text-[#6e6e73] disabled:shadow-none"
                      type="button"
                      disabled={unavailable || deadlineReached}
                      onClick={() => addToCart(category, item.sabor)}
                    >
                      {deadlineReached
                        ? "Prazo encerrado"
                        : unavailable
                          ? "Indisponível"
                          : `Adicionar ${selected} · ${brl(category[selected])}`}
                    </button>
                  </motion.article>
                );
              })}
            </motion.section>
          );
        })}
      </main>

      {/* Aviso rápido */}
      <AnimatePresence>
        {toast && !checkoutOpen && !caixaOpen && (
          <motion.div
            key={toast.id}
            className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+48px)] z-[60] mx-auto w-fit max-w-[calc(100%-32px)] rounded-full bg-[#1d1d1f]/90 px-[18px] py-2.5 text-[14px] font-medium text-white shadow-xl backdrop-blur-lg"
            role="status"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
          >
            ✓ {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Carrinho */}
      <AnimatePresence>
        {quantity > 0 && !checkoutOpen && !caixaOpen && (
          <motion.div
            className="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom)+10px)] z-[45] mx-auto flex w-[min(calc(100%-24px),600px)] items-center justify-between gap-3 rounded-[20px] bg-[#0f2f22] py-2.5 pl-[18px] pr-2.5 text-white shadow-[0_10px_30px_rgba(0,0,0,.45)] ring-1 ring-inset ring-[#c9a45c]/60"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
          >
            <div className="grid leading-tight">
              <strong className="text-[15px] font-semibold">
                {quantity} {quantity === 1 ? "item" : "itens"} no pedido
              </strong>

              <span className="text-[13px] text-[#f6d36b]">{brl(total)}</span>
            </div>

            <button
              className="h-10 rounded-full bg-[#f6d36b] px-4 text-[15px] font-semibold text-[#17402f] transition-transform active:scale-95"
              onClick={() => setCheckoutOpen(true)}
            >
              Revisar e agendar
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Montador animado da Caixa de Natal */}
      <AnimatePresence>
        {caixaOpen && caixaNatal?.ativo && (
          <motion.div
            className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setCaixaOpen(false);
            }}
          >
            <motion.section
              className="flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[28px] bg-white text-[#1d1d1f] shadow-2xl sm:rounded-[28px]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="caixa-natal-title"
              initial={{ y: 70, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 50, opacity: 0, scale: 0.98 }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
            >
              <div aria-hidden="true" className={`h-1.5 shrink-0 ${candy}`} />
              <header className="flex items-start justify-between gap-3 px-5 pb-3 pt-4">
                <div>
                  <h2
                    id="caixa-natal-title"
                    className="text-2xl font-bold tracking-[-0.03em]"
                  >
                    🎁 Monte sua Caixa de Natal
                  </h2>
                  <p className={`mt-1 text-sm ${muted}`}>
                    {Array.from(
                      { length: caixaNatal.camadas },
                      () => caixaNatal.unidadesPorCamada,
                    ).join(" + ")}{" "}
                    = {caixaNatal.capacidade} potinhos de {caixaNatal.volumeMl} ml
                    · {brl(caixaNatal.precoUnidade)} cada
                  </p>
                </div>
                <button
                  type="button"
                  className={`h-9 w-9 shrink-0 rounded-full text-xl ${fillBg} ${muted}`}
                  aria-label="Fechar montador da Caixa de Natal"
                  onClick={() => setCaixaOpen(false)}
                >
                  ×
                </button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
                <div className="mb-2 flex items-center justify-between rounded-xl bg-[#f6d36b]/25 px-3 py-2 text-sm">
                  <span className="font-semibold">Unidades selecionadas</span>
                  <strong>
                    {unidadesSelecionadas}/{unidadesFechamento}
                  </strong>
                </div>

                {perguntarFechamentoCom12 && (
                  <motion.div
                    className="mb-3 rounded-2xl border border-[#c9a45c]/50 bg-[#f6d36b]/20 p-3"
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <p className="text-sm font-semibold">
                      Quer fechar a caixa com {caixaNatal.unidadesPorCamada} potinhos
                      por {brl(caixaNatal.unidadesPorCamada * caixaNatal.precoUnidade)}
                      {" "}ou adicionar mais{" "}
                      {caixaNatal.capacidade - caixaNatal.unidadesPorCamada}?
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        className="min-h-11 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-[#1f6b4a] ring-1 ring-[#1f6b4a]/30"
                        onClick={() =>
                          setCapacidadeEscolhida(caixaNatal.unidadesPorCamada)
                        }
                      >
                        Fechar com {caixaNatal.unidadesPorCamada}
                      </button>
                      <button
                        type="button"
                        className="min-h-11 rounded-xl bg-[#1f6b4a] px-3 py-2 text-sm font-semibold text-white"
                        onClick={() =>
                          setCapacidadeEscolhida(caixaNatal.capacidade)
                        }
                      >
                        Quero mais {caixaNatal.capacidade - caixaNatal.unidadesPorCamada}
                      </button>
                    </div>
                  </motion.div>
                )}

                <div className="divide-y divide-black/10">
                  {caixaNatal.sabores.map((sabor) => {
                    const selecionados = saboresCaixa[sabor] || 0;
                    const produto = menu
                      .find((categoria) => categoria.id === "encantos-de-neve")
                      ?.itens.find((item) => item.sabor === sabor);
                    const nome = produto?.nomeExibicao || `Encantos de ${sabor}`;

                    return (
                      <div
                        key={sabor}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <strong className="block text-[15px] font-semibold">
                            {nome}
                          </strong>
                          <span className={`text-xs ${muted}`}>
                            {brl(caixaNatal.precoUnidade)} · {caixaNatal.volumeMl} ml
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <button
                            type="button"
                            className="h-10 w-10 rounded-full bg-[#efeff4] text-xl font-semibold disabled:opacity-40"
                            aria-label={`Remover uma unidade de ${nome}`}
                            disabled={selecionados === 0}
                            onClick={() => alterarSaborCaixa(sabor, -1)}
                          >
                            −
                          </button>
                          <span className="w-5 text-center font-semibold">
                            {selecionados}
                          </span>
                          <button
                            type="button"
                            className="h-10 w-10 rounded-full bg-[#1f6b4a] text-xl font-semibold text-white disabled:bg-[#efeff4] disabled:text-[#6e6e73]"
                            aria-label={`Adicionar uma unidade de ${nome}`}
                            disabled={
                              unidadesSelecionadas >= unidadesFechamento ||
                              (perguntarFechamentoCom12 &&
                                unidadesSelecionadas ===
                                  caixaNatal.unidadesPorCamada)
                            }
                            onClick={() => alterarSaborCaixa(sabor, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <footer className="border-t border-black/10 bg-white px-5 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Total da caixa</span>
                  <strong className="text-xl text-[#b1263a]">
                    {brl(totalCaixa)}
                  </strong>
                </div>
                <p className={`mt-1 text-right text-xs ${muted}`}>
                  {unidadesSelecionadas} × {brl(caixaNatal.precoUnidade)} por unidade
                </p>
                <button
                  type="button"
                  className="mt-3 min-h-12 w-full rounded-xl bg-[#1f6b4a] px-4 py-3 text-sm font-semibold text-white disabled:bg-[#efeff4] disabled:text-[#6e6e73]"
                  disabled={unidadesSelecionadas !== unidadesFechamento}
                  onClick={adicionarCaixaNatal}
                >
                  {unidadesSelecionadas === unidadesFechamento
                    ? `Adicionar caixa com ${unidadesFechamento} potinhos`
                    : `Escolha mais ${unidadesFechamento - unidadesSelecionadas} unidades`}
                </button>
              </footer>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checkout: bottom sheet */}
      <AnimatePresence>
        {checkoutOpen && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setCheckoutOpen(false);
            }}
          >
            <motion.section
              className="flex max-h-[94dvh] w-full max-w-[600px] flex-col overflow-hidden rounded-t-[28px] bg-[#f5f5f7] text-[#1d1d1f]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="checkout-title"
              initial={reduceMotion ? false : { y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{
                type: "spring",
                damping: 30,
                stiffness: 300,
              }}
              drag="y"
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.7 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 110 || info.velocity.y > 600)
                  setCheckoutOpen(false);
              }}
            >
              <div aria-hidden="true" className={`h-1.5 shrink-0 ${candy}`} />

              <div
                className="grid h-[22px] shrink-0 cursor-grab touch-none place-items-center"
                aria-hidden="true"
                onPointerDown={(event) => dragControls.start(event)}
              >
                <span className="h-[5px] w-9 rounded-full bg-zinc-400/50" />
              </div>

              <div
                className="flex touch-none items-start justify-between gap-3 px-[18px] pb-2.5 pt-0.5"
                onPointerDown={(event) => dragControls.start(event)}
              >
                <div>
                  <h2
                    id="checkout-title"
                    className="text-2xl font-bold tracking-[-0.03em]"
                  >
                    🎁 Finalizar encomenda
                  </h2>

                  <p className={`mt-0.5 text-[14px] ${muted}`}>
                    Confira os itens e informe os dados para combinar seu
                    pedido.
                  </p>
                </div>

                <button
                  className={`h-[30px] w-[30px] shrink-0 rounded-full text-xl leading-none ${fillBg} ${muted}`}
                  onClick={() => setCheckoutOpen(false)}
                  aria-label="Fechar"
                >
                  ×
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-5">
                <div className={block}>
                  <h3 className={blockTitle}>Seu pedido</h3>

                  {cart.length === 0 ? (
                    <p className={`text-[15px] ${muted}`}>
                      Seu carrinho está vazio.
                    </p>
                  ) : (
                    cart.map((item) => (
                      <div
                        className={`flex items-center justify-between gap-3 border-b py-2.5 ${hairline}`}
                        key={item.id}
                      >
                        <div>
                          <strong className="block text-[15px] font-semibold">
                            {item.nomeExibicao}
                          </strong>

                          <span className={`text-[13px] ${muted}`}>
                            {item.caixaNatal
                              ? `${item.caixaNatal.unidades} unidades · ${item.caixaNatal.camadas} camadas de ${item.caixaNatal.unidadesPorCamada} · ${item.caixaNatal.volumeMl} ml · ${brl(item.caixaNatal.precoUnidade)} cada`
                              : `Tamanho ${item.size} · ${brl(item.price)}`}
                          </span>
                          {item.caixaNatal && (
                            <span className={`block text-xs ${muted}`}>
                              {item.caixaNatal.composicao
                                .map(
                                  (sabor) =>
                                    `${sabor.quantidade} × ${sabor.nome}`,
                                )
                                .join(" · ")}
                            </span>
                          )}
                        </div>

                        <button
                          className="text-[15px] text-[#b1263a]"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remover ${item.flavor}`}
                        >
                          Remover
                        </button>
                      </div>
                    ))
                  )}

                  <div className={totalRow}>
                    <span className={muted}>Total dos produtos</span>
                    <strong className="font-semibold">{brl(total)}</strong>
                  </div>
                </div>

                <div className={block}>
                  <h3 className={blockTitle}>Seus dados</h3>

                  <div className="grid gap-2.5">
                    <label className={fieldLabel}>
                      Nome completo
                      <input
                        className={input}
                        autoComplete="name"
                        value={customer.name}
                        onChange={(e) => updateCustomer("name", e.target.value)}
                        placeholder="Como podemos chamar você?"
                        required
                      />
                    </label>

                    <label className={fieldLabel}>
                      WhatsApp para contato
                      <input
                        className={input}
                        type="tel"
                        autoComplete="tel"
                        value={customer.phone}
                        onChange={(e) =>
                          updateCustomer("phone", e.target.value)
                        }
                        placeholder="(61) 9 9999-9999"
                        required
                      />
                    </label>
                  </div>
                </div>

                <div className={block}>
                  <h3 className={blockTitle}>Como prefere receber?</h3>

                  <div
                    className={`grid grid-cols-2 rounded-xl p-[3px] ${fillBg}`}
                  >
                    {["Entrega", "Retirada"].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        className={`rounded-[10px] py-2.5 text-[15px] font-semibold ${
                          customer.fulfillment === mode ? segActive : muted
                        }`}
                        onClick={() => updateCustomer("fulfillment", mode)}
                      >
                        {mode === "Entrega" ? "♧ Entrega" : "⌂ Retirada"}
                      </button>
                    ))}
                  </div>

                  {needsAddress && (
                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      <label className={`col-span-2 ${fieldLabel}`}>
                        Rua / Avenida
                        <input
                          className={input}
                          autoComplete="street-address"
                          value={customer.street}
                          onChange={(e) =>
                            updateCustomer("street", e.target.value)
                          }
                          placeholder="Nome da rua ou avenida"
                          required
                        />
                      </label>

                      <label className={fieldLabel}>
                        Número
                        <input
                          className={input}
                          value={customer.number}
                          onChange={(e) =>
                            updateCustomer("number", e.target.value)
                          }
                          placeholder="Nº"
                          required
                        />
                      </label>

                      <label className={fieldLabel}>
                        Bairro
                        <input
                          className={input}
                          autoComplete="address-level3"
                          value={customer.neighborhood}
                          onChange={(e) =>
                            updateCustomer("neighborhood", e.target.value)
                          }
                          placeholder="Seu bairro"
                          required
                        />
                      </label>

                      <label className={`col-span-2 ${fieldLabel}`}>
                        Complemento (opcional)
                        <input
                          className={input}
                          value={customer.complement}
                          onChange={(e) =>
                            updateCustomer("complement", e.target.value)
                          }
                          placeholder="Apto, casa, bloco..."
                        />
                      </label>

                      <label className={`col-span-2 ${fieldLabel}`}>
                        Ponto de referência (opcional)
                        <input
                          className={input}
                          value={customer.reference}
                          onChange={(e) =>
                            updateCustomer("reference", e.target.value)
                          }
                          placeholder="Próximo a..."
                        />
                      </label>

                      <p
                        className={`col-span-2 text-[13px] leading-snug ${muted}`}
                      >
                        Entrega em Formosa – GO. Taxa fixa de entrega:{" "}
                        <strong>{brl(deliveryFee)}</strong>. A loja confirmará a
                        cobertura do endereço informado.
                      </p>
                    </div>
                  )}
                </div>

                <div className={block}>
                  <h3 className={blockTitle}>Agende sua encomenda</h3>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className={fieldLabel}>
                      Data desejada
                      <input
                        className={input}
                        type="date"
                        min={today()}
                        max={orderDeadline}
                        value={customer.date}
                        onChange={(e) => updateCustomer("date", e.target.value)}
                        required
                      />
                    </label>

                    <label className={fieldLabel}>
                      Horário desejado
                      <input
                        className={input}
                        type="time"
                        value={customer.time}
                        onChange={(e) => updateCustomer("time", e.target.value)}
                        required
                      />
                    </label>
                  </div>

                  <p className={`mt-2.5 text-[13px] leading-snug ${muted}`}>
                    Prazo máximo para encomendas de Natal:{" "}
                    <strong>{dateLimitLabel}</strong>. Escolha uma data até esse
                    limite. A produção e o horário serão confirmados pela loja.
                  </p>

                  {deadlineReached && (
                    <p className="mt-2 text-[13px] font-medium text-[#b1263a]">
                      O prazo de encomendas para produção de Natal foi
                      encerrado.
                    </p>
                  )}

                  {customer.date && customer.date > orderDeadline && (
                    <p className="mt-2 text-[13px] font-medium text-[#b1263a]">
                      Selecione uma data até {dateLimitLabel}.
                    </p>
                  )}
                </div>

                <div className={block}>
                  <h3 className={blockTitle}>Forma de pagamento</h3>

                  <div className="grid">
                    {[
                      "Pix",
                      "Dinheiro",
                      "Cartão de crédito",
                      "Cartão de débito",
                    ].map((method) => (
                      <button
                        type="button"
                        key={method}
                        className={`flex items-center gap-3 border-b py-[13px] text-left text-[16px] last:border-b-0 ${hairline}`}
                        onClick={() => updateCustomer("payment", method)}
                      >
                        <span
                          className={`h-[22px] w-[22px] shrink-0 rounded-full border-[1.5px] transition ${
                            customer.payment === method
                              ? "border-[#b1263a] bg-[#b1263a] shadow-[inset_0_0_0_4px_#fff]"
                              : "border-zinc-400/60"
                          }`}
                        />

                        {method}
                      </button>
                    ))}
                  </div>

                  <p className={`mt-2.5 text-[13px] leading-snug ${muted}`}>
                    O pagamento será combinado diretamente com a loja pelo
                    WhatsApp.
                  </p>
                </div>

                <div className={block}>
                  <h3 className={blockTitle}>🎁 É um presente?</h3>

                  <button
                    type="button"
                    className={`w-full rounded-xl px-3.5 py-3 text-left text-[15px] ${
                      customer.gift
                        ? "bg-[#b1263a]/10 font-semibold text-[#b1263a]"
                        : `${fillBg} ${muted}`
                    }`}
                    aria-pressed={!!customer.gift}
                    onClick={() =>
                      updateCustomer("gift", customer.gift ? "" : "1")
                    }
                  >
                    {customer.gift
                      ? "Sim, vai com cartão de Natal"
                      : "Toque para enviar com cartão de Natal"}
                  </button>

                  {customer.gift && (
                    <>
                      <div className="mt-3 grid gap-2.5">
                        <label className={fieldLabel}>
                          Para quem?
                          <input
                            className={input}
                            value={customer.giftTo}
                            maxLength={40}
                            onChange={(e) =>
                              updateCustomer("giftTo", e.target.value)
                            }
                            placeholder="Nome de quem vai receber"
                          />
                        </label>

                        <label className={fieldLabel}>
                          Mensagem do cartão
                          <textarea
                            className={`${input} resize-none`}
                            rows={3}
                            maxLength={160}
                            value={customer.giftMsg}
                            onChange={(e) =>
                              updateCustomer("giftMsg", e.target.value)
                            }
                            placeholder="Escreva um recado carinhoso..."
                          />
                        </label>
                      </div>

                      <div
                        className="mt-3 rounded-2xl bg-[#17402f] px-[18px] py-4 text-white ring-1 ring-inset ring-[#c9a45c]/55"
                        aria-label="Prévia do cartão"
                      >
                        <small className="text-[12px] text-[#f6d36b]">
                          🎄 Cartão de Natal
                        </small>

                        <strong className="mt-1.5 block text-[17px]">
                          Para {customer.giftTo || "você"},
                        </strong>

                        <p className="mb-2.5 mt-1.5 break-words text-[15px] leading-[1.45] text-white/90">
                          {customer.giftMsg || "Sua mensagem aparece aqui."}
                        </p>

                        <em className="text-[13px] not-italic text-white/60">
                          Com carinho, {customer.name.split(" ")[0] || "—"} ·
                          Doces da Chrys
                        </em>
                      </div>
                    </>
                  )}
                </div>

                <div className={block}>
                  <h3 className={blockTitle}>Alguma observação?</h3>

                  <label className="block">
                    <span className="sr-only">Observações do pedido</span>

                    <textarea
                      className={`${input} resize-none`}
                      rows={3}
                      value={customer.notes}
                      onChange={(e) => updateCustomer("notes", e.target.value)}
                      placeholder="Deixe aqui alguma informação importante..."
                    />
                  </label>
                </div>
              </div>

              <div
                className={`border-t bg-white/80 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-2 backdrop-blur-xl backdrop-saturate-150 ${hairline}`}
              >
                <div className={`${totalRow} !pt-1`}>
                  <span className={muted}>Produtos</span>
                  <strong className="font-semibold">{brl(total)}</strong>
                </div>

                {needsAddress && (
                  <div className={`${totalRow} !pt-1`}>
                    <span className={muted}>Taxa de entrega</span>
                    <strong className="font-semibold">
                      {brl(deliveryFee)}
                    </strong>
                  </div>
                )}

                <div className={`${totalRow} !pt-1 text-[17px]`}>
                  <span className="font-semibold">Total do pedido</span>

                  <strong className="text-[22px] tracking-[-0.02em] text-[#b1263a]">
                    {brl(finalTotal)}
                  </strong>
                </div>

                <button
                  className="mt-2.5 flex h-[54px] w-full items-center justify-between rounded-2xl bg-[#1f6b4a] px-[22px] text-[17px] font-semibold text-white transition active:scale-[.99] disabled:opacity-40"
                  type="button"
                  disabled={sending || formIncomplete}
                  onClick={sendOrder}
                >
                  <span>Enviar encomenda pelo WhatsApp</span>
                  <b>↗</b>
                </button>

                {orderError && (
                  <p className="mt-2 text-center text-sm text-red-700" role="alert">
                    {orderError}
                  </p>
                )}

                <small
                  className={`mt-2 block text-center text-[12px] leading-snug ${muted}`}
                >
                  Prazo de encomendas: até 24/12. Seu pedido será enviado para
                  conferência e só estará confirmado após o retorno da loja.
                </small>
              </div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="relative mt-12 overflow-hidden bg-[#0f2f22] px-5 pb-7 pt-12 text-center text-white sm:pb-14">
        {/* Neve acumulada na borda de cima */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 40"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-0 h-5 w-full fill-white/95"
        >
          <path d="M0 0H1200V18C1100 40 1000 6 900 22S700 40 600 20 400 4 300 22 100 38 0 16Z" />
        </svg>

        <Bulbs />

        <div className="mx-auto mt-4 flex max-w-4xl flex-col items-center gap-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-300">
              Uma época de carinho e sabor
            </p>

            <p className="text-2xl font-semibold tracking-wide text-white sm:text-3xl">
              Feliz Natal!
              <span className="ml-2">🎄</span>
            </p>

            <p className="text-xl font-medium tracking-wide text-amber-200">
              Doces da Chrys
            </p>

            <p className="text-sm text-white/60">
              Feito com carinho para tornar seus momentos especiais.
            </p>
          </div>

          <div className="my-2 h-px w-16 bg-amber-300/40" />

          <div className="space-y-3 text-sm text-white/70">
            <p className="font-medium text-white/90">Endereço</p>

            <p className="leading-relaxed">
              Av. Valeriano de Castro, nº 200
              <br />
              Setor Central · Formosa – GO
              <br />
              CEP 73801-100
            </p>

            <p className="pt-1">
              <span className="font-medium text-white/90">
                Telefone e WhatsApp
              </span>

              <br />

              <a
                href="tel:+5561998474648"
                className="mt-1 inline-flex text-amber-300 transition-colors hover:text-amber-200"
              >
                (61) 99847-4648
              </a>
            </p>
          </div>

          <div className="mt-3 max-w-2xl rounded-xl border border-white/10 bg-white/[0.04] px-5 py-4">
            <p className="text-xs leading-relaxed text-white/55">
              <strong className="font-semibold text-amber-200">
                Informações importantes
              </strong>
              <br />
              As imagens apresentadas são meramente ilustrativas. Os produtos
              são preparados e servidos em travessas de acrílico.
            </p>
          </div>

          <p className="pt-3 text-[10px] uppercase tracking-[0.2em] text-white/35">
            © {new Date().getFullYear()} Doces da Chrys · Todos os direitos
            reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
