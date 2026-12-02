"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import {
  ArrowDownToLine,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CloudUpload,
  Eye,
  EyeOff,
  FileDown,
  FolderPlus,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  Plus,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
  Boxes,
  CircleAlert,
  RefreshCw,
  LockKeyhole,
  Image as ImageIcon,
  Users,
  Megaphone,
} from "lucide-react";

import Pedidos from "./pedidos";
import UsoPainel from "./uso";
import Leads from "./leads";
import Ofertas from "./ofertas";

/* =========================================================
   TIPOS
========================================================= */

type Item = {
  sabor: string;
  descricao: string;
  imagem: string;
  estoque: number;
  ativo: boolean;
};

type Cat = {
  id: string;
  nome: string;
  M: number;
  G: number;
  itens: Item[];
};

type Mensagem = {
  ok: boolean;
  texto: string;
};

type Aba = "pedidos" | "catalogo" | "clientes" | "ofertas" | "uso";

type ApiResponse = {
  erro?: string;
  mensagem?: string;
  categorias?: Cat[];
  url?: string;
  [key: string]: unknown;
};

/* =========================================================
   CONFIGURAÇÕES
========================================================= */

const MAX_IMAGE_SIZE = 3 * 1024 * 1024;

const INPUT_CLASS =
  "mt-2 h-12 w-full rounded-xl border border-[#e6e9df] bg-[#fafbf8] px-4 text-sm font-medium text-[#394331] outline-none transition placeholder:text-[#a9ae9e] hover:border-[#cbd3bf] focus:border-[#71865a] focus:bg-white focus:ring-4 focus:ring-[#71865a]/10 disabled:cursor-not-allowed disabled:opacity-50";

const LABEL_CLASS =
  "block text-[10px] font-bold tracking-[0.13em] text-[#78836a]";

const PRIMARY_BUTTON =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#465638] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#35452a] hover:shadow-lg hover:shadow-[#465638]/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#71865a]/25 disabled:pointer-events-none disabled:opacity-50";

const LIGHT_BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e5e8dd] bg-white px-4 py-2.5 text-xs font-semibold text-[#536347] transition-all hover:border-[#c8d2ba] hover:bg-[#f5f7f1] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#71865a]/15 disabled:pointer-events-none disabled:opacity-50";

const DANGER_BUTTON =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#9a7a43] transition hover:bg-[#f8f2e6] hover:text-[#80602e]";

/* =========================================================
   FUNÇÕES AUXILIARES
========================================================= */

function slug(texto: string) {
  return (
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "categoria"
  );
}

async function respostaJson(response: Response): Promise<ApiResponse> {
  try {
    return (await response.json()) as ApiResponse;
  } catch {
    return {};
  }
}

function formatarMoeda(valor: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isFinite(valor) ? valor : 0);
}

function validarCatalogo(categorias: Cat[]): string | null {
  if (!categorias.length) {
    return "Adicione pelo menos uma categoria.";
  }

  const ids = new Set<string>();

  for (const categoria of categorias) {
    if (!categoria.nome.trim()) {
      return "Todas as categorias precisam ter um nome.";
    }

    if (ids.has(categoria.id)) {
      return "Existem categorias com identificadores duplicados.";
    }

    ids.add(categoria.id);

    if (
      !Number.isFinite(categoria.M) ||
      !Number.isFinite(categoria.G) ||
      categoria.M < 0 ||
      categoria.G < 0
    ) {
      return `Verifique os preços da categoria ${categoria.nome}.`;
    }

    for (const item of categoria.itens) {
      if (!item.sabor.trim()) {
        return `Existe um produto sem nome em ${categoria.nome}.`;
      }

      if (!Number.isInteger(item.estoque) || item.estoque < 0) {
        return `O estoque de ${item.sabor} precisa ser um número inteiro não negativo.`;
      }
    }
  }

  return null;
}

async function reduzirImagem(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);

    const limite = 1200;
    const proporcao = Math.min(
      1,
      limite / Math.max(bitmap.width, bitmap.height),
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.round(bitmap.width * proporcao);
    canvas.height = Math.round(bitmap.height * proporcao);

    const contexto = canvas.getContext("2d");

    if (!contexto) {
      bitmap.close();
      return file;
    }

    contexto.fillStyle = "#ffffff";
    contexto.fillRect(0, 0, canvas.width, canvas.height);

    contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.82);
    });

    if (!blob) return file;

    return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
      type: "image/jpeg",
    });
  } catch {
    return file;
  }
}

/* =========================================================
   COMPONENTE
========================================================= */

export default function Admin() {
  const [senha, setSenha] = useState("");
  const [logado, setLogado] = useState(false);
  const [senhaFraca, setSenhaFraca] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [cats, setCats] = useState<Cat[]>([]);
  const [aba, setAba] = useState<Aba>("pedidos");

  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [autenticando, setAutenticando] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState<string | null>(null);

  const [categoriaExpandida, setCategoriaExpandida] = useState<string | null>(
    null,
  );

  /* =======================================================
     RESUMO DO CATÁLOGO
  ======================================================= */

  const totalProdutos = useMemo(
    () => cats.reduce((total, categoria) => total + categoria.itens.length, 0),
    [cats],
  );

  const totalDisponiveis = useMemo(
    () =>
      cats.reduce(
        (total, categoria) =>
          total + categoria.itens.filter((item) => item.ativo).length,
        0,
      ),
    [cats],
  );

  const totalEstoque = useMemo(
    () =>
      cats.reduce(
        (total, categoria) =>
          total +
          categoria.itens.reduce((soma, item) => soma + item.estoque, 0),
        0,
      ),
    [cats],
  );

  /* =======================================================
     AUTENTICAÇÃO
  ======================================================= */

  const headersAdmin = useCallback(
    () => ({
      "x-admin-password": senha,
    }),
    [senha],
  );

  const carregarCatalogo = useCallback(async () => {
    setCarregando(true);

    try {
      const response = await fetch("/api/catalogo", {
        method: "GET",
        cache: "no-store",
        headers: headersAdmin(),
      });

      const data = await respostaJson(response);

      if (!response.ok) {
        throw new Error(data.erro || "Não foi possível carregar o catálogo.");
      }

      setCats(Array.isArray(data.categorias) ? data.categorias : []);
      setMensagem(null);
    } catch (error) {
      setMensagem({
        ok: false,
        texto:
          error instanceof Error
            ? error.message
            : "Erro ao carregar o catálogo.",
      });
    } finally {
      setCarregando(false);
    }
  }, [headersAdmin]);

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!senha.trim() || autenticando) return;

    setAutenticando(true);
    setMensagem(null);

    try {
      const response = await fetch("/api/admin", {
        method: "POST",
        cache: "no-store",
        headers: {
          "x-admin-password": senha,
        },
      });

      const data = await respostaJson(response);

      if (!response.ok) {
        throw new Error(data.erro || "Senha incorreta ou acesso negado.");
      }

      setSenhaFraca(!!data.avisoSenhaFraca);
      setLogado(true);
      setAba("pedidos");

      await carregarCatalogo();
      // A partir daqui a sessão é um cookie HttpOnly: a senha não precisa mais ficar na memória da página.
      setSenha("");
    } catch (error) {
      setMensagem({
        ok: false,
        texto:
          error instanceof Error
            ? error.message
            : "Não foi possível realizar o acesso.",
      });
    } finally {
      setAutenticando(false);
    }
  }

  // Ao recarregar a página, retoma a sessão se o cookie ainda for válido.
  useEffect(() => {
    let ativo = true;
    fetch("/api/admin", { cache: "no-store" })
      .then((r) => {
        if (r.ok && ativo) {
          setLogado(true);
          carregarCatalogo();
        }
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function sair() {
    fetch("/api/admin", { method: "DELETE" }).catch(() => undefined);
    setLogado(false);
    setSenha("");
    setCats([]);
    setMensagem(null);
    setAba("pedidos");
    setCategoriaExpandida(null);
  }

  /* =======================================================
     CATEGORIAS
  ======================================================= */

  function novaCategoria() {
    const nome = window.prompt("Digite o nome da nova categoria:");

    if (!nome?.trim()) return;

    const identificador = slug(nome);

    if (cats.some((categoria) => categoria.id === identificador)) {
      setMensagem({
        ok: false,
        texto: "Já existe uma categoria com esse nome.",
      });
      return;
    }

    const nova: Cat = {
      id: identificador,
      nome: nome.trim(),
      M: 0,
      G: 0,
      itens: [],
    };

    setCats((atual) => [...atual, nova]);
    setCategoriaExpandida(identificador);
    setMensagem(null);
  }

  function removerCategoria(index: number) {
    const categoria = cats[index];

    if (!categoria) return;

    const confirmar = window.confirm(
      `Deseja remover a categoria "${categoria.nome}" e todos os seus produtos?`,
    );

    if (!confirmar) return;

    setCats((atual) => atual.filter((_, i) => i !== index));
    setMensagem(null);
  }

  function atualizarCategoria(index: number, dados: Partial<Cat>) {
    setCats((atual) =>
      atual.map((categoria, i) =>
        i === index ? { ...categoria, ...dados } : categoria,
      ),
    );
  }

  /* =======================================================
     PRODUTOS
  ======================================================= */

  function novoItem(index: number) {
    const novo: Item = {
      sabor: "",
      descricao: "",
      imagem: "/icons/icon.svg",
      estoque: 0,
      ativo: true,
    };

    setCats((atual) =>
      atual.map((categoria, i) =>
        i === index
          ? {
              ...categoria,
              itens: [...categoria.itens, novo],
            }
          : categoria,
      ),
    );
  }

  function atualizarItem(
    categoriaIndex: number,
    itemIndex: number,
    dados: Partial<Item>,
  ) {
    setCats((atual) =>
      atual.map((categoria, i) => {
        if (i !== categoriaIndex) return categoria;

        return {
          ...categoria,
          itens: categoria.itens.map((item, j) =>
            j === itemIndex ? { ...item, ...dados } : item,
          ),
        };
      }),
    );
  }

  function removerItem(categoriaIndex: number, itemIndex: number) {
    const item = cats[categoriaIndex]?.itens[itemIndex];

    if (!item) return;

    if (
      !window.confirm(`Deseja remover o produto "${item.sabor || "sem nome"}"?`)
    ) {
      return;
    }

    setCats((atual) =>
      atual.map((categoria, i) =>
        i === categoriaIndex
          ? {
              ...categoria,
              itens: categoria.itens.filter((_, j) => j !== itemIndex),
            }
          : categoria,
      ),
    );
  }

  /* =======================================================
     UPLOAD DE IMAGENS
  ======================================================= */

  async function enviarFoto(
    categoriaIndex: number,
    itemIndex: number,
    file?: File,
  ) {
    if (!file) return;

    const chave = `${categoriaIndex}-${itemIndex}`;

    if (enviandoFoto) {
      setMensagem({
        ok: false,
        texto: "Aguarde o envio da imagem atual.",
      });
      return;
    }

    const tiposPermitidos = ["image/jpeg", "image/png", "image/webp"];

    if (!tiposPermitidos.includes(file.type)) {
      setMensagem({
        ok: false,
        texto: "Formato inválido. Utilize JPG, PNG ou WEBP.",
      });
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setMensagem({
        ok: false,
        texto: "A imagem deve ter no máximo 3 MB.",
      });
      return;
    }

    setEnviandoFoto(chave);
    setMensagem(null);

    try {
      const imagem = await reduzirImagem(file);

      const formulario = new FormData();
      formulario.append("file", imagem);

      const response = await fetch("/api/upload", {
        method: "POST",
        headers: headersAdmin(),
        body: formulario,
      });

      const data = await respostaJson(response);

      if (!response.ok || !data.url) {
        throw new Error(data.erro || "Falha ao enviar a imagem.");
      }

      atualizarItem(categoriaIndex, itemIndex, {
        imagem: data.url,
      });

      setMensagem({
        ok: true,
        texto: "Imagem atualizada com sucesso.",
      });
    } catch (error) {
      setMensagem({
        ok: false,
        texto:
          error instanceof Error ? error.message : "Erro ao enviar a imagem.",
      });
    } finally {
      setEnviandoFoto(null);
    }
  }

  /* =======================================================
     SALVAR CATÁLOGO
  ======================================================= */

  async function salvarCatalogo() {
    if (salvando || carregando || enviandoFoto) return;

    const erro = validarCatalogo(cats);

    if (erro) {
      setMensagem({ ok: false, texto: erro });
      return;
    }

    if (
      !window.confirm("Deseja salvar e publicar as alterações do catálogo?")
    ) {
      return;
    }

    setSalvando(true);
    setMensagem(null);

    try {
      const response = await fetch("/api/catalogo", {
        method: "PUT",
        headers: {
          ...headersAdmin(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          categorias: cats,
        }),
      });

      const data = await respostaJson(response);

      if (!response.ok) {
        throw new Error(data.erro || "Não foi possível salvar o catálogo.");
      }

      if (Array.isArray(data.categorias)) {
        setCats(data.categorias);
      }

      setMensagem({
        ok: true,
        texto: "Catálogo salvo e publicado com sucesso!",
      });
    } catch (error) {
      setMensagem({
        ok: false,
        texto:
          error instanceof Error ? error.message : "Erro ao salvar o catálogo.",
      });
    } finally {
      setSalvando(false);
    }
  }

  /* =======================================================
     EXPORTAÇÃO
  ======================================================= */

  function baixarCatalogo() {
    const arquivo = new Blob(
      [
        JSON.stringify(
          {
            atualizadoEm: new Date().toISOString(),
            categorias: cats,
          },
          null,
          2,
        ),
      ],
      { type: "application/json;charset=utf-8" },
    );

    const url = URL.createObjectURL(arquivo);
    const link = document.createElement("a");

    link.href = url;
    link.download = "catalogo.json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* =======================================================
     ALERTA
  ======================================================= */

  const aviso = mensagem && (
    <div
      role="status"
      className={`flex items-start gap-3 rounded-2xl border p-4 ${
        mensagem.ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-amber-200 bg-amber-50 text-amber-900"
      }`}
    >
      {mensagem.ok ? (
        <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
      ) : (
        <CircleAlert size={19} className="mt-0.5 shrink-0" />
      )}

      <p className="flex-1 text-sm font-medium leading-6">{mensagem.texto}</p>

      <button
        type="button"
        onClick={() => setMensagem(null)}
        aria-label="Fechar mensagem"
        className="rounded-lg p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100"
      >
        <X size={16} />
      </button>
    </div>
  );

  /* =======================================================
     TELA DE LOGIN
  ======================================================= */

  if (!logado) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#263321] px-4 py-10">
        <div className="pointer-events-none absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full border border-white/[0.06]" />
        <div className="pointer-events-none absolute -left-24 -top-24 h-[360px] w-[360px] rounded-full border border-white/[0.06]" />
        <div className="pointer-events-none absolute -bottom-48 -right-32 h-[600px] w-[600px] rounded-full bg-[#899d66]/20 blur-[100px]" />
        <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-[#c7a66a]/10 blur-[100px]" />

        <div className="relative z-10 w-full max-w-[440px]">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-[22px] border border-white/15 bg-white/10 text-[#e3d5ad] shadow-2xl backdrop-blur-xl">
              <Sparkles size={29} />
            </div>

            <span className="text-[10px] font-bold tracking-[0.3em] text-[#c7d2ae]">
              DOCES DA CHRYS
            </span>

            <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-white sm:text-5xl">
              Área administrativa
            </h1>

            <p className="mt-3 text-sm leading-6 text-white/55">
              Um espaço exclusivo para cuidar de cada detalhe da sua loja.
            </p>
          </div>

          <form
            onSubmit={entrar}
            className="rounded-[2rem] border border-white/10 bg-[#fdfdf9] p-6 shadow-[0_30px_100px_-30px_rgba(0,0,0,0.55)] sm:p-9"
          >
            <div className="mb-7">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf1e6] text-[#52643c]">
                <LockKeyhole size={22} />
              </div>

              <h2 className="text-xl font-semibold tracking-tight text-[#30392b]">
                Bem-vindo de volta
              </h2>

              <p className="mt-1 text-xs leading-5 text-[#929889]">
                Informe sua senha para acessar o painel.
              </p>
            </div>

            {aviso && <div className="mb-5">{aviso}</div>}

            <label className={LABEL_CLASS}>
              SENHA DE ADMINISTRAÇÃO
              <div className="relative mt-2">
                <input
                  type={mostrarSenha ? "text" : "password"}
                  value={senha}
                  onChange={(event) => setSenha(event.target.value)}
                  placeholder="Digite sua senha"
                  autoComplete="current-password"
                  required
                  className="h-13 w-full rounded-xl border border-[#e5e8df] bg-white px-4 pr-12 text-sm text-[#394331] outline-none transition placeholder:text-[#b0b5a9] focus:border-[#71865a] focus:ring-4 focus:ring-[#71865a]/10"
                />

                <button
                  type="button"
                  onClick={() => setMostrarSenha((valor) => !valor)}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#9aa28e] transition hover:text-[#465638]"
                >
                  {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={autenticando || !senha.trim()}
              className="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#465638] px-5 text-sm font-semibold text-white shadow-lg shadow-[#465638]/15 transition-all hover:-translate-y-0.5 hover:bg-[#35452a] hover:shadow-xl disabled:pointer-events-none disabled:opacity-50"
            >
              {autenticando ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Verificando acesso...
                </>
              ) : (
                <>
                  Acessar painel
                  <ArrowLeft size={17} className="rotate-180" />
                </>
              )}
            </button>

            <div className="mt-7 flex items-center justify-center gap-2 border-t border-[#eceee7] pt-5 text-[10px] text-[#a2a899]">
              <ShieldCheck size={14} />
              Acesso restrito à administração
            </div>
          </form>

          <p className="mt-7 text-center text-[10px] tracking-wide text-white/30">
            DOCES DA CHRYS · ADMINISTRAÇÃO
          </p>
        </div>
      </main>
    );
  }

  /* =======================================================
     PAINEL PRINCIPAL
  ======================================================= */

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f5f6f1] text-[#35402f]">
      <header className="sticky top-0 z-40 border-b border-[#e7e9df] bg-[#fbfcf8]/90 backdrop-blur-xl">
        <div className="mx-auto flex min-h-[72px] max-w-[1500px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#465638] text-[#e7dfc5]">
              <Sparkles size={20} />
            </div>

            <div className="min-w-0">
              <strong className="block truncate font-serif text-lg font-semibold tracking-tight text-[#35402f]">
                Doces da Chrys
              </strong>
              <span className="block text-[9px] font-bold tracking-[0.17em] text-[#9ba38e]">
                PAINEL ADMINISTRATIVO
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-[#e3e9dc] bg-white px-3 py-2 text-[10px] font-semibold text-[#758466] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Ambiente administrativo
            </span>

            <button
              type="button"
              onClick={sair}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e8e9e1] bg-white px-3 text-xs font-semibold text-[#7c8274] transition hover:border-[#e8dfcb] hover:bg-[#f8f5ed] hover:text-[#80602e]"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1500px] px-3 py-4 sm:px-6 sm:py-8 lg:px-10">
        {/* HERO */}

        <section className="relative mb-6 overflow-hidden rounded-[1.5rem] bg-[#465638] p-5 text-white shadow-[0_20px_50px_-28px_rgba(45,58,34,0.55)] sm:mb-8 sm:rounded-[2rem] sm:p-9 lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-36 h-80 w-80 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-5 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-36 right-1/4 h-72 w-72 rounded-full bg-[#91a176]/20 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-[0.12em] text-[#e5eadb]">
                <Sparkles size={13} />
                PAINEL DE CONTROLE
              </div>

              <h1 className="max-w-2xl mt-8 right font-serif leading-7 text-3xl font-normal sm:text-4xl lg:text-[2.8rem]">
                Tudo em ordem,
                <br className="hidden sm:block" />
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-7 text-[#e0e5d7]/75">
                Gerencie sua operação, acompanhe encomendas e mantenha seus
                produtos sempre atualizados.
              </p>
            </div>

            <div className="relative flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md lg:min-w-[235px]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                <ShieldCheck size={22} />
              </div>

              <div>
                <span className="block text-[10px] tracking-wide text-white/60">
                  AMBIENTE
                </span>
                <strong className="mt-1 block text-sm font-semibold">
                  Administração
                </strong>
              </div>

              <CheckCircle2 size={17} className="ml-auto text-[#c7d2ae]" />
            </div>
          </div>
        </section>

        {senhaFraca && (
          <p
            role="alert"
            className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            <strong>Atenção:</strong> sua senha do painel (ADMIN_PASSWORD) tem
            menos de 12 caracteres. Troque por uma senha longa e única nas
            variáveis do servidor.
          </p>
        )}

        {/* NAVEGAÇÃO */}

        <nav
          aria-label="Navegação administrativa"
          className="mb-6 grid grid-cols-2 gap-2 sm:mb-8 sm:gap-3 lg:grid-cols-5"
        >
          {[
            {
              id: "pedidos",
              nome: "Pedidos",
              descricao: "Encomendas recebidas",
              icone: ShoppingBag,
            },
            {
              id: "catalogo",
              nome: "Produtos",
              descricao: "Catálogo e estoque",
              icone: Package,
            },
            {
              id: "clientes",
              nome: "Clientes e cupons",
              descricao: "Cadastros e resgates",
              icone: Users,
            },
            {
              id: "ofertas",
              nome: "Ofertas",
              descricao: "Envio em massa",
              icone: Megaphone,
            },
            {
              id: "uso",
              nome: "Armazenamento",
              descricao: "Recursos da loja",
              icone: LayoutDashboard,
            },
          ].map((item) => {
            const Icone = item.icone;
            const ativo = aba === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setAba(item.id as Aba);
                  setMensagem(null);
                }}
                aria-current={ativo ? "page" : undefined}
                className={`group flex min-w-0 items-center gap-2 rounded-2xl border p-3 text-left transition-all duration-200 sm:gap-4 sm:p-4 lg:flex-col lg:items-start lg:p-5 ${
                  ativo
                    ? "border-[#52643c] bg-white shadow-[0_10px_30px_-18px_rgba(45,58,34,0.3)] ring-1 ring-[#52643c]/10"
                    : "border-[#e8e8df] bg-white/65 hover:border-[#c8d0ba] hover:bg-white"
                }`}
              >
                <div
                  className={`hidden h-12 w-12 shrink-0 items-center sm:flex justify-center rounded-2xl transition ${
                    ativo
                      ? "bg-[#52643c] text-white"
                      : "bg-[#eff1e8] text-[#71805b] group-hover:bg-[#e7ebdd]"
                  }`}
                >
                  <Icone size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <strong
                    className={`block text-sm font-semibold ${
                      ativo ? "text-[#465638]" : "text-[#52594a]"
                    }`}
                  >
                    {item.nome}
                  </strong>
                  <span className="mt-1 block text-[11px] text-[#9b9e91]">
                    {item.descricao}
                  </span>
                </div>

                <ChevronRight
                  size={17}
                  className={`hidden shrink-0 transition sm:block lg:ml-auto ${
                    ativo
                      ? "translate-x-0.5 text-[#52643c]"
                      : "text-[#c1c4b8] group-hover:translate-x-1"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* MENSAGENS */}

        {aba === "catalogo" && aviso && <div className="mb-6">{aviso}</div>}

        {/* PEDIDOS */}

        {aba === "pedidos" && (
          <section className="min-w-0 space-y-5 sm:space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <span className="text-[10px] font-bold tracking-[0.22em] text-[#89966f]">
                  OPERAÇÃO DA LOJA
                </span>

                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#363c30] sm:text-3xl">
                  Gerenciamento de pedidos
                </h2>

                <p className="mt-2 text-sm text-[#939688]">
                  Acompanhe e organize as encomendas recebidas.
                </p>
              </div>

              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#e4e9dc] bg-white px-3 py-2 text-[11px] font-medium text-[#73805f]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Operação da loja
              </span>
            </div>

            <div className="min-w-0 rounded-[1.25rem] border border-[#e9e9df] bg-white p-2.5 shadow-sm sm:rounded-[1.75rem] sm:p-5">
              <Pedidos senha={senha} />
            </div>
          </section>
        )}

        {/* CLIENTES E CUPONS */}

        {aba === "clientes" && (
          <section className="min-w-0 space-y-5 sm:space-y-6">
            <div>
              <span className="text-[10px] font-bold tracking-[0.22em] text-[#89966f]">
                CADASTRO DE BOAS-VINDAS
              </span>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#363c30] sm:text-3xl">
                Clientes e cupons
              </h2>
              <p className="mt-2 text-sm text-[#939688]">
                Quem se cadastrou no formulário, o cupom de cada um e o resgate
                no balcão.
              </p>
            </div>
            <div className="min-w-0 rounded-[1.25rem] border border-[#e9e9df] bg-white p-2.5 shadow-sm sm:rounded-[1.75rem] sm:p-5">
              <Leads senha={senha} />
            </div>
          </section>
        )}

        {/* OFERTAS EM MASSA */}

        {aba === "ofertas" && (
          <section className="min-w-0 space-y-5 sm:space-y-6">
            <div>
              <span className="text-[10px] font-bold tracking-[0.22em] text-[#89966f]">
                MARKETING
              </span>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#363c30] sm:text-3xl">
                Envio de ofertas
              </h2>
              <p className="mt-2 text-sm text-[#939688]">
                Monte a mensagem, escolha o público e envie pelo WhatsApp, um
                por vez, só para quem autorizou.
              </p>
            </div>
            <div className="min-w-0 rounded-[1.25rem] border border-[#e9e9df] bg-white p-2.5 shadow-sm sm:rounded-[1.75rem] sm:p-5">
              <Ofertas senha={senha} />
            </div>
          </section>
        )}

        {/* ARMAZENAMENTO */}

        {aba === "uso" && (
          <section className="min-w-0 space-y-5 sm:space-y-6">
            <div>
              <span className="text-[10px] font-bold tracking-[0.22em] text-[#89966f]">
                RECURSOS DA LOJA
              </span>

              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#363c30] sm:text-3xl">
                Armazenamento e utilização
              </h2>

              <p className="mt-2 text-sm text-[#939688]">
                Acompanhe o uso dos recursos disponíveis.
              </p>
            </div>

            <div className="min-w-0 rounded-[1.25rem] border border-[#e9e9df] bg-white p-2.5 shadow-sm sm:rounded-[1.75rem] sm:p-5">
              <UsoPainel senha={senha} />
            </div>
          </section>
        )}

        {/* CATÁLOGO */}

        {aba === "catalogo" && (
          <section className="min-w-0 space-y-6 sm:space-y-7">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <span className="text-[10px] font-bold tracking-[0.22em] text-[#89966f]">
                  GESTÃO DE PRODUTOS
                </span>

                <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[#363c30] sm:text-3xl">
                  Seu catálogo
                </h2>

                <p className="mt-2 text-sm text-[#939688]">
                  Produtos, sabores, preços e disponibilidade em um só lugar.
                </p>
              </div>

              <button
                className={`${PRIMARY_BUTTON} w-full sm:w-auto`}
                onClick={salvarCatalogo}
                disabled={salvando || carregando || !!enviandoFoto}
              >
                {salvando ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  <Save size={18} />
                )}
                {salvando ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>

            {/* INDICADORES */}

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[
                {
                  nome: "Categorias",
                  valor: cats.length,
                  detalhe: "Grupos de produtos",
                  icone: LayoutDashboard,
                },
                {
                  nome: "Produtos",
                  valor: totalProdutos,
                  detalhe: "Itens cadastrados",
                  icone: Package,
                },
                {
                  nome: "Disponíveis",
                  valor: totalDisponiveis,
                  detalhe: "Liberados na loja",
                  icone: CheckCircle2,
                },
                {
                  nome: "Estoque total",
                  valor: totalEstoque,
                  detalhe: "Unidades registradas",
                  icone: ShoppingBag,
                },
              ].map((stat, index) => {
                const Icone = stat.icone;

                return (
                  <div
                    key={stat.nome}
                    className="relative overflow-hidden rounded-2xl border border-[#e8e8df] bg-white p-4 shadow-[0_5px_20px_-15px_rgba(45,55,35,0.2)] transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eff2e9] text-[#64784d]">
                        <Icone size={19} />
                      </div>

                      <span className="text-[10px] font-semibold text-[#b0b3a7]">
                        0{index + 1}
                      </span>
                    </div>

                    <strong className="mt-5 block text-3xl font-semibold tracking-tight text-[#343a2e] sm:text-4xl">
                      {stat.valor}
                    </strong>

                    <span className="mt-1 block text-xs font-semibold text-[#737968]">
                      {stat.nome}
                    </span>

                    <span className="mt-1 block text-[10px] text-[#a4a799]">
                      {stat.detalhe}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* CARREGAMENTO */}

            {carregando ? (
              <div className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-[1.75rem] border border-[#e8e8df] bg-white">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eff2e9] text-[#52643c]">
                  <Loader2 className="animate-spin" size={26} />
                </div>

                <div className="text-center">
                  <strong className="text-sm font-semibold text-[#4a5140]">
                    Preparando seu catálogo
                  </strong>
                  <p className="mt-1 text-xs text-[#a0a394]">
                    Aguarde enquanto carregamos os produtos.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {cats.map((categoria, i) => {
                  const expandida =
                    categoriaExpandida === null
                      ? true
                      : categoriaExpandida === categoria.id;

                  const disponiveis = categoria.itens.filter(
                    (item) => item.ativo,
                  ).length;

                  return (
                    <article
                      className="group overflow-hidden rounded-[1.75rem] border border-[#e7e9df] bg-white shadow-[0_8px_30px_-24px_rgba(35,48,25,0.35)] transition-all duration-300 hover:border-[#c5d0b5] hover:shadow-[0_18px_40px_-25px_rgba(35,48,25,0.35)]"
                      key={categoria.id}
                    >
                      {/* CABEÇALHO DA CATEGORIA */}

                      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-6">
                        <button
                          type="button"
                          className="flex min-w-0 flex-1 items-center gap-4 text-left"
                          onClick={() =>
                            setCategoriaExpandida(
                              expandida ? categoria.id : categoria.id,
                            )
                          }
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#52643c] text-sm font-bold text-white shadow-md shadow-[#52643c]/15">
                            {String(i + 1).padStart(2, "0")}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate text-base font-semibold text-[#394032] sm:text-lg">
                                {categoria.nome}
                              </h3>

                              <span className="rounded-full bg-[#eff2e9] px-2.5 py-1 text-[9px] font-bold text-[#687c51]">
                                {disponiveis} disponíveis
                              </span>
                            </div>

                            <p className="mt-1 text-xs text-[#a0a394]">
                              {categoria.itens.length} produto(s) · Tamanhos M e
                              G
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <div className="flex gap-2">
                            <span className="rounded-xl border border-[#ecece4] bg-[#fafaf7] px-3 py-2 text-[11px] font-semibold text-[#747b67]">
                              M · {formatarMoeda(categoria.M)}
                            </span>

                            <span className="rounded-xl border border-[#ecece4] bg-[#fafaf7] px-3 py-2 text-[11px] font-semibold text-[#747b67]">
                              G · {formatarMoeda(categoria.G)}
                            </span>
                          </div>

                          <button
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#a5a99d] transition hover:bg-[#f8f5ed] hover:text-[#80602e]"
                            type="button"
                            onClick={() => removerCategoria(i)}
                            title="Remover categoria"
                            aria-label={`Remover categoria ${categoria.nome}`}
                          >
                            <Trash2 size={17} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setCategoriaExpandida(
                                expandida ? null : categoria.id,
                              )
                            }
                            aria-label={
                              expandida
                                ? "Recolher categoria"
                                : "Expandir categoria"
                            }
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f4f6ef] text-[#64784d] transition hover:bg-[#e9eee1]"
                          >
                            <ChevronDown
                              size={19}
                              className={`transition-transform ${
                                expandida ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* CONTEÚDO DA CATEGORIA */}

                      {expandida && (
                        <div className="border-t border-[#eeeee8] bg-[#fcfcfa] p-5 sm:p-7">
                          {/* DADOS E PREÇOS */}

                          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#ebebe3] bg-white p-4 sm:grid-cols-3 sm:p-5">
                            <label className={LABEL_CLASS}>
                              NOME DA CATEGORIA
                              <input
                                className={INPUT_CLASS}
                                value={categoria.nome}
                                maxLength={60}
                                onChange={(event) =>
                                  atualizarCategoria(i, {
                                    nome: event.target.value,
                                  })
                                }
                                placeholder="Nome da categoria"
                              />
                            </label>

                            <label className={LABEL_CLASS}>
                              PREÇO TAMANHO M (R$)
                              <input
                                className={INPUT_CLASS}
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                value={categoria.M}
                                onChange={(event) =>
                                  atualizarCategoria(i, {
                                    M: Number(event.target.value),
                                  })
                                }
                              />
                            </label>

                            <label className={LABEL_CLASS}>
                              PREÇO TAMANHO G (R$)
                              <input
                                className={INPUT_CLASS}
                                type="number"
                                min="0"
                                step="0.01"
                                inputMode="decimal"
                                value={categoria.G}
                                onChange={(event) =>
                                  atualizarCategoria(i, {
                                    G: Number(event.target.value),
                                  })
                                }
                              />
                            </label>
                          </div>

                          {/* LISTA DE PRODUTOS */}

                          <div className="mb-5 mt-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div>
                              <h4 className="text-sm font-semibold text-[#41483a]">
                                Produtos desta categoria
                              </h4>
                              <p className="mt-1 text-xs text-[#a0a394]">
                                Personalize imagens, descrições e estoque.
                              </p>
                            </div>

                            <button
                              type="button"
                              className={LIGHT_BUTTON}
                              onClick={() => novoItem(i)}
                              disabled={!!enviandoFoto}
                            >
                              <Plus size={17} />
                              Adicionar produto
                            </button>
                          </div>

                          <div className="space-y-4">
                            {categoria.itens.map((item, j) => {
                              const chave = `${i}-${j}`;
                              const fotoCarregando = enviandoFoto === chave;

                              return (
                                <div
                                  className="overflow-hidden rounded-2xl border border-[#e9e9e1] bg-white transition hover:border-[#d3d9c8]"
                                  key={chave}
                                >
                                  <div className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row">
                                    {/* IMAGEM */}

                                    <div className="relative h-48 w-full shrink-0 overflow-hidden rounded-xl border border-[#ededdf] bg-[#f4f4ee] sm:h-44 sm:w-44">
                                      {item.imagem ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={item.imagem}
                                          alt={
                                            item.sabor || "Imagem do produto"
                                          }
                                          loading="lazy"
                                          className="h-full w-full object-cover transition duration-500 hover:scale-105"
                                        />
                                      ) : (
                                        <div className="flex h-full items-center justify-center text-[#bdc3b2]">
                                          <ImagePlus size={34} />
                                        </div>
                                      )}

                                      <div className="absolute bottom-2 left-2 rounded-lg bg-white/90 px-2.5 py-1 text-[9px] font-bold text-[#68744f] shadow-sm backdrop-blur">
                                        PRODUTO {j + 1}
                                      </div>

                                      {fotoCarregando && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/90">
                                          <Loader2
                                            className="animate-spin text-[#52643c]"
                                            size={26}
                                          />
                                          <span className="text-[10px] font-semibold text-[#68744f]">
                                            Enviando imagem
                                          </span>
                                        </div>
                                      )}
                                    </div>

                                    {/* INFORMAÇÕES */}

                                    <div className="min-w-0 flex-1 space-y-4">
                                      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_120px_150px]">
                                        <label className={LABEL_CLASS}>
                                          NOME DO PRODUTO / SABOR
                                          <input
                                            className={INPUT_CLASS}
                                            value={item.sabor}
                                            maxLength={80}
                                            onChange={(event) =>
                                              atualizarItem(i, j, {
                                                sabor: event.target.value,
                                              })
                                            }
                                            placeholder="Ex.: Morango"
                                          />
                                        </label>

                                        <label className={LABEL_CLASS}>
                                          ESTOQUE
                                          <input
                                            className={INPUT_CLASS}
                                            type="number"
                                            min="0"
                                            step="1"
                                            inputMode="numeric"
                                            value={item.estoque}
                                            onChange={(event) =>
                                              atualizarItem(i, j, {
                                                estoque: Number(
                                                  event.target.value,
                                                ),
                                              })
                                            }
                                          />
                                        </label>

                                        <div className="flex flex-col gap-2">
                                          <span className={LABEL_CLASS}>
                                            DISPONIBILIDADE
                                          </span>

                                          <label className="flex h-12 cursor-pointer items-center justify-between rounded-xl border border-[#e8e8df] bg-[#fafaf7] px-3">
                                            <span
                                              className={`text-xs font-semibold ${
                                                item.ativo
                                                  ? "text-emerald-700"
                                                  : "text-stone-400"
                                              }`}
                                            >
                                              {item.ativo
                                                ? "Disponível"
                                                : "Indisponível"}
                                            </span>

                                            <input
                                              type="checkbox"
                                              checked={item.ativo}
                                              onChange={(event) =>
                                                atualizarItem(i, j, {
                                                  ativo: event.target.checked,
                                                })
                                              }
                                              className="h-4 w-4 accent-[#52643c]"
                                            />
                                          </label>
                                        </div>
                                      </div>

                                      <label className={LABEL_CLASS}>
                                        DESCRIÇÃO DO PRODUTO
                                        <textarea
                                          className={`${INPUT_CLASS} resize-y py-3`}
                                          rows={2}
                                          maxLength={500}
                                          value={item.descricao}
                                          onChange={(event) =>
                                            atualizarItem(i, j, {
                                              descricao: event.target.value,
                                            })
                                          }
                                          placeholder="Descreva os ingredientes e características do produto..."
                                        />
                                        <span className="mt-1 block text-right text-[10px] font-normal tracking-normal text-[#a5aa9b]">
                                          {item.descricao.length}/500
                                        </span>
                                      </label>

                                      {/* AÇÕES */}

                                      <div className="flex flex-col gap-3 border-t border-[#eeeeea] pt-4 sm:flex-row sm:items-center">
                                        <label
                                          className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#52643c] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#435332] ${
                                            fotoCarregando
                                              ? "pointer-events-none opacity-70"
                                              : ""
                                          }`}
                                        >
                                          {fotoCarregando ? (
                                            <Loader2
                                              className="animate-spin"
                                              size={16}
                                            />
                                          ) : (
                                            <CloudUpload size={16} />
                                          )}

                                          {fotoCarregando
                                            ? "Enviando..."
                                            : "Alterar fotografia"}

                                          <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            disabled={!!enviandoFoto}
                                            className="hidden"
                                            onChange={(
                                              event: ChangeEvent<HTMLInputElement>,
                                            ) => {
                                              const file =
                                                event.target.files?.[0];

                                              void enviarFoto(i, j, file);
                                              event.target.value = "";
                                            }}
                                          />
                                        </label>

                                        <span className="text-[10px] text-[#a5a899]">
                                          JPG, PNG ou WEBP · até 3 MB
                                        </span>

                                        <button
                                          type="button"
                                          className={`${DANGER_BUTTON} sm:ml-auto`}
                                          onClick={() => removerItem(i, j)}
                                          disabled={!!enviandoFoto}
                                        >
                                          <Trash2 size={15} />
                                          Remover produto
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}

                            {categoria.itens.length === 0 && (
                              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#dfe2d5] bg-white px-5 py-12 text-center">
                                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eff2e9] text-[#75865d]">
                                  <Package size={27} />
                                </div>

                                <strong className="text-sm font-semibold text-[#505747]">
                                  Sua categoria está vazia
                                </strong>

                                <span className="mt-1 text-xs text-[#a1a596]">
                                  Adicione produtos para começar.
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}

                {cats.length === 0 && (
                  <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-[#dfe2d5] bg-white px-5 py-16 text-center">
                    <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eff2e9] text-[#75865d]">
                      <Boxes size={30} />
                    </div>

                    <h3 className="text-lg font-semibold text-[#46513c]">
                      Seu catálogo está vazio
                    </h3>

                    <p className="mt-2 max-w-sm text-sm leading-6 text-[#9b9f91]">
                      Comece criando uma categoria para organizar seus produtos.
                    </p>

                    <button
                      type="button"
                      onClick={novaCategoria}
                      className={`${PRIMARY_BUTTON} mt-6`}
                    >
                      <Plus size={17} />
                      Criar primeira categoria
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* AÇÕES DO CATÁLOGO */}

            <div className="flex flex-col gap-3 rounded-[1.75rem] border border-[#e8e8df] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  className={LIGHT_BUTTON}
                  onClick={novaCategoria}
                  disabled={!!enviandoFoto}
                >
                  <FolderPlus size={17} />
                  Nova categoria
                </button>

                <button
                  type="button"
                  className={LIGHT_BUTTON}
                  onClick={baixarCatalogo}
                  disabled={!cats.length}
                >
                  <FileDown size={17} />
                  Exportar catálogo
                </button>
              </div>

              <button
                type="button"
                className={`${PRIMARY_BUTTON} w-full sm:w-auto`}
                onClick={salvarCatalogo}
                disabled={salvando || carregando || !!enviandoFoto}
              >
                {salvando ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  <Check size={18} />
                )}
                {salvando ? "Publicando..." : "Salvar e publicar"}
              </button>
            </div>
          </section>
        )}
      </div>

      {/* RODAPÉ */}

      <footer className="border-t border-[#e7e9df] bg-[#fbfcf8]">
        <div className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-2 px-4 py-6 text-center sm:flex-row sm:px-6 sm:text-left lg:px-10">
          <span className="font-serif text-sm font-semibold text-[#59674b]">
            Doces da Chrys
          </span>

          <span className="text-[10px] text-[#a0a596]">
            Painel administrativo · Gestão da loja
          </span>
        </div>
      </footer>
    </main>
  );
}
