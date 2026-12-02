"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  api,
  CARD,
  CLARO,
  INPUT,
  LABEL,
  PERIGO,
  PRIMARIO,
  dataBr,
  foneWa,
} from "./estilos";

type Estado = "valido" | "usado" | "expirado";

type Cliente = {
  token: string;
  nome: string;
  whatsapp: string;
  email: string;
  cidade: string;
  uf: string;
  nascimento: string;
  cpfFim: string;
  criadoEm: string;
  optout: {
    em: string;
    origem: string;
  } | null;
  consentimentoEm: string;
  politica: string;
  cupom: {
    codigo: string;
    descricao: string;
    validade: string;
    usadoEm?: string;
    usadoObs?: string;
    estado: Estado;
  };
};

type Filtro = "todos" | "valido" | "usado" | "expirado" | "optout";

type Resposta<T> = {
  ok: boolean;
  dados: T;
};

const ROTULO: Record<Estado, { t: string; c: string }> = {
  valido: {
    t: "Válido",
    c: "bg-emerald-100 text-emerald-800",
  },
  usado: {
    t: "Usado",
    c: "bg-slate-200 text-slate-700",
  },
  expirado: {
    t: "Vencido",
    c: "bg-red-100 text-red-800",
  },
};

function normalizarLista(dados: unknown): Cliente[] {
  if (Array.isArray(dados)) {
    return dados as Cliente[];
  }

  if (!dados || typeof dados !== "object") {
    return [];
  }

  const objeto = dados as Record<string, unknown>;

  if (Array.isArray(objeto.leads)) {
    return objeto.leads as Cliente[];
  }

  if (Array.isArray(objeto.clientes)) {
    return objeto.clientes as Cliente[];
  }

  if (Array.isArray(objeto.dados)) {
    return objeto.dados as Cliente[];
  }

  return [];
}

function normalizarCliente(dados: unknown): Cliente | null {
  if (!dados || typeof dados !== "object") {
    return null;
  }

  const cliente = dados as Partial<Cliente>;

  if (
    typeof cliente.token !== "string" ||
    typeof cliente.nome !== "string" ||
    !cliente.cupom ||
    typeof cliente.cupom.codigo !== "string"
  ) {
    return null;
  }

  return cliente as Cliente;
}

export default function Leads({ senha }: { senha: string }) {
  const chamar = useMemo(() => api(senha), [senha]);

  const [lista, setLista] = useState<Cliente[]>([]);
  const [origem, setOrigem] = useState("");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const [msg, setMsg] = useState<{
    ok: boolean;
    t: string;
  } | null>(null);

  const [codigo, setCodigo] = useState("");
  const [achado, setAchado] = useState<Cliente | null>(null);

  const [ocupado, setOcupado] = useState("");
  const [carregando, setCarregando] = useState(true);

  const [erroInicial, setErroInicial] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErroInicial(false);

    try {
      const resposta = await chamar<unknown>("/api/leads");

      if (!resposta.ok) {
        throw new Error(
          (resposta.dados as { erro?: string })?.erro ||
            "Não foi possível carregar os clientes.",
        );
      }

      const clientes = normalizarLista(resposta.dados)
        .map(normalizarCliente)
        .filter((cliente): cliente is Cliente => cliente !== null);

      setLista(clientes);
      setOrigem((resposta.dados as { origem?: string })?.origem || "");
      setMsg(null);
    } catch (erro) {
      console.error("Erro ao carregar cadastros:", erro);

      setErroInicial(true);

      setMsg({
        ok: false,
        t:
          erro instanceof Error
            ? erro.message
            : "Não foi possível carregar os clientes.",
      });
    } finally {
      setCarregando(false);
    }
  }, [chamar]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  async function acao(
    cliente: Cliente,
    acaoTipo: "resgatar" | "desfazer" | "sair",
  ) {
    if (
      acaoTipo === "sair" &&
      !confirm(
        `Tirar ${cliente.nome} da lista de ofertas? O cupom continua valendo.`,
      )
    ) {
      return;
    }

    let obs = "";

    if (acaoTipo === "resgatar") {
      obs =
        prompt("Observação do resgate (opcional, ex.: nº do pedido):") ?? "";
    }

    setOcupado(cliente.token);
    setMsg(null);

    try {
      const resposta = await chamar<{
        lead?: Cliente;
        erro?: string;
      }>("/api/leads", {
        method: "PATCH",
        body: JSON.stringify({
          token: cliente.token,
          acao: acaoTipo,
          obs,
        }),
      });

      if (!resposta.ok) {
        throw new Error(resposta.dados?.erro || "Não foi possível salvar.");
      }

      const atualizado = normalizarCliente(resposta.dados?.lead);

      if (!atualizado) {
        throw new Error("A API não retornou o cadastro atualizado.");
      }

      setLista((anterior) =>
        anterior.map((item) =>
          item.token === cliente.token ? atualizado : item,
        ),
      );

      setAchado((anterior) =>
        anterior?.token === cliente.token ? atualizado : anterior,
      );

      setMsg({
        ok: true,
        t:
          acaoTipo === "resgatar"
            ? `Cupom ${atualizado.cupom.codigo} resgatado.`
            : "Cadastro atualizado.",
      });
    } catch (erro) {
      console.error("Erro na operação:", erro);

      setMsg({
        ok: false,
        t: erro instanceof Error ? erro.message : "Não foi possível salvar.",
      });
    } finally {
      setOcupado("");
    }
  }

  async function excluir(cliente: Cliente) {
    if (
      !confirm(
        `Excluir DEFINITIVAMENTE os dados de ${cliente.nome}? Isso atende um pedido de eliminação (LGPD) e não pode ser desfeito.`,
      )
    ) {
      return;
    }

    setOcupado(cliente.token);
    setMsg(null);

    try {
      const resposta = await chamar<{
        erro?: string;
      }>("/api/leads", {
        method: "DELETE",
        body: JSON.stringify({
          token: cliente.token,
        }),
      });

      if (!resposta.ok) {
        throw new Error(resposta.dados?.erro || "Não foi possível excluir.");
      }

      setLista((anterior) =>
        anterior.filter((item) => item.token !== cliente.token),
      );

      setAchado((anterior) =>
        anterior?.token === cliente.token ? null : anterior,
      );

      setMsg({
        ok: true,
        t: "Dados excluídos.",
      });
    } catch (erro) {
      console.error("Erro ao excluir cadastro:", erro);

      setMsg({
        ok: false,
        t: erro instanceof Error ? erro.message : "Não foi possível excluir.",
      });
    } finally {
      setOcupado("");
    }
  }

  async function conferir(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setAchado(null);

    const cod = codigo.trim().toUpperCase();

    if (!cod) {
      setMsg({
        ok: false,
        t: "Informe o código do cupom.",
      });
      return;
    }

    try {
      const resposta = await chamar<{
        lead?: Cliente;
        erro?: string;
      }>(`/api/leads?codigo=${encodeURIComponent(cod)}`);

      if (!resposta.ok) {
        throw new Error(resposta.dados?.erro || "Cupom não encontrado.");
      }

      const cliente = normalizarCliente(resposta.dados?.lead);

      if (!cliente) {
        throw new Error("A API não retornou um cadastro válido.");
      }

      setAchado(cliente);
      setMsg(null);
    } catch (erro) {
      console.error("Erro ao conferir cupom:", erro);

      setMsg({
        ok: false,
        t: erro instanceof Error ? erro.message : "Cupom não encontrado.",
      });
    }
  }

  async function exportar() {
    try {
      const resposta = await fetch("/api/leads?formato=csv", {
        headers: senha
          ? {
              "x-admin-password": senha,
            }
          : {},
        cache: "no-store",
      });

      if (!resposta.ok) {
        throw new Error("Não foi possível exportar os cadastros.");
      }

      const blob = await resposta.blob();

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `clientes-${new Date().toISOString().slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 10000);

      setMsg({
        ok: true,
        t: "Arquivo CSV exportado.",
      });
    } catch (erro) {
      console.error("Erro ao exportar:", erro);

      setMsg({
        ok: false,
        t: erro instanceof Error ? erro.message : "Não foi possível exportar.",
      });
    }
  }

  const norm = (texto: string) =>
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const visiveis = lista.filter((cliente) => {
    if (
      filtro === "optout"
        ? !cliente.optout
        : filtro !== "todos" && cliente.cupom.estado !== filtro
    ) {
      return false;
    }

    const consulta = norm(busca.trim());

    if (!consulta) {
      return true;
    }

    const digitos = busca.replace(/\D/g, "");

    return (
      norm(cliente.nome).includes(consulta) ||
      norm(cliente.email || "").includes(consulta) ||
      norm(cliente.cidade || "").includes(consulta) ||
      (cliente.cupom.codigo || "").toLowerCase().includes(consulta) ||
      (digitos.length >= 3 &&
        (cliente.whatsapp || "").replace(/\D/g, "").includes(digitos))
    );
  });

  const cont = (tipo: Filtro) =>
    lista.filter((cliente) =>
      tipo === "optout"
        ? !!cliente.optout
        : tipo === "todos"
          ? true
          : cliente.cupom.estado === tipo,
    ).length;

  const cartao = (cliente: Cliente, destaque = false) => {
    const estado = ROTULO[cliente.cupom.estado];

    return (
      <li
        key={cliente.token}
        className={`${CARD} ${
          destaque ? "border-[#71865a] ring-2 ring-[#71865a]/15" : ""
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <strong className="block truncate text-sm text-[#394331]">
              {cliente.nome}
            </strong>

            <span className="block text-xs text-[#8a8f7d]">
              {cliente.cidade}/{cliente.uf} · cadastro{" "}
              {new Date(cliente.criadoEm).toLocaleString("pt-BR", {
                timeZone: "America/Sao_Paulo",
                dateStyle: "short",
                timeStyle: "short",
              })}
            </span>
          </div>

          <div className="text-right">
            <span className="block font-mono text-sm font-extrabold tracking-wider text-[#465638]">
              {cliente.cupom.codigo}
            </span>

            <span
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                estado?.c || "bg-slate-100 text-slate-700"
              }`}
            >
              {estado?.t || "Indefinido"}
            </span>
          </div>
        </div>

        <p className="mt-2 text-xs text-[#6b7160]">
          <a
            className="font-semibold text-[#2f7d4f] underline"
            href={`https://wa.me/${foneWa(cliente.whatsapp)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {cliente.whatsapp}
          </a>

          {" · "}
          {cliente.email}

          {cliente.cpfFim ? ` · CPF final ${cliente.cpfFim}` : ""}
        </p>

        <p className="mt-1 text-xs font-medium text-[#536347]">
          Benefício: {cliente.cupom.descricao}
        </p>

        <p className="mt-1 text-[11px] text-[#9b9e91]">
          Validade {dataBr(cliente.cupom.validade)}
          {cliente.cupom.usadoEm
            ? ` · usado em ${dataBr(cliente.cupom.usadoEm)}${
                cliente.cupom.usadoObs ? ` (${cliente.cupom.usadoObs})` : ""
              }`
            : ""}
          {cliente.optout
            ? ` · pediu para sair das ofertas em ${dataBr(cliente.optout.em)}`
            : ""}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {cliente.cupom.estado === "valido" && (
            <button
              type="button"
              className={PRIMARIO}
              disabled={ocupado === cliente.token}
              onClick={() => acao(cliente, "resgatar")}
            >
              Resgatar cupom
            </button>
          )}

          {cliente.cupom.usadoEm && (
            <button
              type="button"
              className={CLARO}
              disabled={ocupado === cliente.token}
              onClick={() => acao(cliente, "desfazer")}
            >
              Desfazer resgate
            </button>
          )}

          {!cliente.optout && (
            <button
              type="button"
              className={CLARO}
              disabled={ocupado === cliente.token}
              onClick={() => acao(cliente, "sair")}
            >
              Parar ofertas
            </button>
          )}

          <button
            type="button"
            className={PERIGO}
            disabled={ocupado === cliente.token}
            onClick={() => excluir(cliente)}
          >
            Excluir dados (LGPD)
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      {msg && (
        <p
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
          }`}
        >
          {msg.t}
        </p>
      )}

      {origem && <p className="break-words text-xs text-[#6b7160]">{origem}</p>}

      <form onSubmit={conferir} className={CARD}>
        <label className={LABEL} htmlFor="cod">
          CONFERIR CUPOM NO BALCÃO
        </label>

        <div className="mt-1 flex gap-2">
          <input
            id="cod"
            className={INPUT + " mt-0 font-mono uppercase"}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="CHRYS……"
            autoCapitalize="characters"
            autoComplete="off"
          />

          <button className={PRIMARIO} type="submit">
            Buscar
          </button>
        </div>

        {achado && <ul className="mt-3">{cartao(achado, true)}</ul>}
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["todos", "Todos"],
            ["valido", "Válidos"],
            ["usado", "Usados"],
            ["expirado", "Vencidos"],
            ["optout", "Sem ofertas"],
          ] as [Filtro, string][]
        ).map(([tipo, titulo]) => (
          <button
            key={tipo}
            type="button"
            onClick={() => setFiltro(tipo)}
            aria-pressed={filtro === tipo}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              filtro === tipo
                ? "border-[#465638] bg-[#465638] text-white"
                : "border-[#e5e8dd] bg-white text-[#536347] hover:bg-[#f5f7f1]"
            }`}
          >
            {titulo} ({cont(tipo)})
          </button>
        ))}

        <span className="flex-1" />

        <button
          type="button"
          className={CLARO}
          onClick={carregar}
          disabled={carregando}
        >
          {carregando ? "Carregando..." : "Atualizar"}
        </button>

        <button type="button" className={CLARO} onClick={exportar}>
          Exportar CSV
        </button>
      </div>

      <input
        className={INPUT + " mt-0"}
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar por nome, telefone, e-mail, cidade ou cupom"
        aria-label="Buscar clientes"
      />

      {carregando && lista.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm font-medium text-[#536347]">
            Carregando cadastros...
          </p>
          <p className="mt-1 text-xs text-[#9b9e91]">
            Aguarde enquanto consultamos os clientes.
          </p>
        </div>
      ) : erroInicial && lista.length === 0 ? (
        <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-center">
          <p className="text-sm font-semibold text-red-800">
            Não foi possível carregar os cadastros.
          </p>

          <button type="button" className={`${CLARO} mt-3`} onClick={carregar}>
            Tentar novamente
          </button>
        </div>
      ) : visiveis.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm font-medium text-[#536347]">
            Nenhum cliente encontrado.
          </p>

          <p className="mt-1 text-xs text-[#9b9e91]">
            {lista.length === 0
              ? "A API não retornou nenhum cadastro."
              : "Experimente alterar os filtros ou a busca."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visiveis.slice(0, 200).map((cliente) => cartao(cliente))}
        </ul>
      )}

      {visiveis.length > 200 && (
        <p className="text-center text-xs text-[#9b9e91]">
          Mostrando 200 de {visiveis.length}. Use a busca para filtrar.
        </p>
      )}

      {carregando && lista.length > 0 && (
        <p className="text-center text-xs text-[#9b9e91]">
          Atualizando cadastros...
        </p>
      )}
    </div>
  );
}
