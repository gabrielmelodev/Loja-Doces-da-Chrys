"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { WHATSAPP } from "@/lib/contato";

type PotinhoGrupo = {
  id: string;
  titulo: string;
  detalhe: string;
  sabores: string[];
};

type Sobremesa = { nome: string; descricao: string };
type Foto = { titulo: string; imagem: string; alt: string };
type ItemPedido = {
  id: string;
  categoria: string;
  nome: string;
  quantidade: number;
};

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

export default function CardapioPedidos({
  potinhos,
  cheesecakes,
  mousses,
  sobremesasVisuais,
}: {
  potinhos: PotinhoGrupo[];
  cheesecakes: Sobremesa[];
  mousses: Sobremesa[];
  sobremesasVisuais: Foto[];
}) {
  const [carrinho, setCarrinho] = useState<ItemPedido[]>([]);
  const [cliente, setCliente] = useState<Cliente>(CLIENTE_INICIAL);
  const [checkoutAberto, setCheckoutAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [codigoPedido, setCodigoPedido] = useState("");
  const [avisoWhatsApp, setAvisoWhatsApp] = useState(false);
  const quantidadeTotal = useMemo(
    () => carrinho.reduce((total, item) => total + item.quantidade, 0),
    [carrinho],
  );
  const precisaEndereco = cliente.recebimento === "Entrega";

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

  function adicionarItem(categoria: string, nome: string) {
    const id = `${categoria}|${nome}`;
    setCarrinho((atual) => {
      const existente = atual.find((item) => item.id === id);
      if (existente) {
        return atual.map((item) =>
          item.id === id ? { ...item, quantidade: item.quantidade + 1 } : item,
        );
      }
      return [...atual, { id, categoria, nome, quantidade: 1 }];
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
        .map((item) => `• ${item.quantidade} × ${item.nome} (${item.categoria})`)
        .join("\n");
      const dadosEndereco = precisaEndereco
        ? `\n*Endereço:* ${endereco}${cliente.complemento ? `, ${cliente.complemento}` : ""}${cliente.referencia ? `\n*Ponto de referência:* ${cliente.referencia}` : ""}${mapa ? `\n*Localização:* ${mapa}` : ""}`
        : "\n*Retirada:* combinar local com a loja";
      const dataAgendada = new Date(`${cliente.data}T00:00:00`).toLocaleDateString("pt-BR");
      const mensagem = `Olá! Gostaria de fazer uma encomenda da Doces da Chrys.\n\n*PEDIDO Nº ${resultado.codigo}*\n\n*ITENS*\n${itens}\n\n*DADOS DO CLIENTE*\n*Nome:* ${cliente.nome.trim()}\n*Telefone:* ${cliente.telefone}${dadosEndereco}\n*Data desejada:* ${dataAgendada}\n*Horário desejado:* ${cliente.horario}\n*Forma de pagamento preferida:* ${cliente.pagamento}${cliente.observacoes.trim() ? `\n*Observações:* ${cliente.observacoes.trim()}` : ""}\n\nPor favor, confirme a disponibilidade, os valores e os detalhes da encomenda. Obrigado(a)!`;
      const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;
      if (popup) popup.location.href = url;
      else window.location.href = url;

      setCodigoPedido(resultado.codigo);
      setAvisoWhatsApp(true);
      setCarrinho([]);
      setCheckoutAberto(false);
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

  return (
    <>
      <section className="cardapio-section cardapio-potinhos" id="potinhos">
        <div className="cardapio-section-heading">
          <span className="cardapio-kicker">Feitos para se apaixonar</span>
          <h2>Potinhos recheados</h2>
          <p>Escolha seus sabores e adicione ao pedido.</p>
        </div>

        <div className="cardapio-potinho-grid">
          {potinhos.map((grupo, index) => (
            <article
              className={`cardapio-potinho-card${index === 0 ? " cardapio-potinho-featured" : ""}`}
              id={grupo.id}
              key={grupo.id}
            >
              <span className="cardapio-card-index">0{index + 1}</span>
              <span className="cardapio-potinho-ornament" aria-hidden="true">✿</span>
              <h3>{grupo.titulo}</h3>
              <p className="cardapio-card-detail">{grupo.detalhe}</p>
              <ul>
                {grupo.sabores.map((sabor) => {
                  const id = `${grupo.titulo}|${sabor}`;
                  const quantidade = carrinho.find((item) => item.id === id)?.quantidade ?? 0;
                  return (
                    <li key={sabor}>
                      <span className="cardapio-potinho-flavor">
                        <span aria-hidden="true">✧</span>{sabor}
                      </span>
                      <button
                        className="cardapio-add-button"
                        type="button"
                        aria-label={`Adicionar ${sabor}, ${grupo.titulo}, ao pedido`}
                        onClick={() => adicionarItem(grupo.titulo, sabor)}
                      >
                        {quantidade ? `+ ${quantidade}` : "+"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="cardapio-section cardapio-travessas" id="travessas">
        <div className="cardapio-section-heading">
          <span className="cardapio-kicker">Para compartilhar — ou não</span>
          <h2>Travessas &amp; taças</h2>
          <p>Escolha suas sobremesas e adicione ao pedido.</p>
        </div>

        <div className="cardapio-gallery" aria-label="Nossas sobremesas">
          {sobremesasVisuais.map((item, index) => (
            <figure className={`cardapio-gallery-item cardapio-gallery-item-${index + 1}`} key={item.imagem}>
              <Image src={item.imagem} alt={item.alt} width={420} height={300} sizes="(max-width: 700px) 33vw, 360px" />
              <figcaption>{item.titulo}</figcaption>
            </figure>
          ))}
        </div>

        <div className="cardapio-dessert-groups">
          <DessertGroup
            titulo="Cheesecake"
            subtitulo="Crocante por fora, cremoso por dentro"
            itens={cheesecakes}
            onAdd={adicionarItem}
            carrinho={carrinho}
          />
          <DessertGroup
            titulo="Mousse"
            subtitulo="Leveza e frescor em cada colherada"
            itens={mousses}
            onAdd={adicionarItem}
            carrinho={carrinho}
          />
        </div>
      </section>

      {avisoWhatsApp && (
        <div className="cardapio-order-status" role="status">
          Pedido nº {codigoPedido} preparado. Envie a mensagem aberta no WhatsApp
          para confirmar sua encomenda.
          <button type="button" onClick={() => setAvisoWhatsApp(false)} aria-label="Fechar aviso">×</button>
        </div>
      )}

      {quantidadeTotal > 0 && !checkoutAberto && (
        <div className="cardapio-cart-bar">
          <span>
            <strong>{quantidadeTotal}</strong>{" "}
            {quantidadeTotal === 1 ? "item no pedido" : "itens no pedido"}
          </span>
          <button type="button" onClick={() => setCheckoutAberto(true)}>
            Revisar e pedir <span aria-hidden="true">↗</span>
          </button>
        </div>
      )}

      {checkoutAberto && (
        <div
          className="cardapio-checkout-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCheckoutAberto(false);
          }}
        >
          <section
            className="cardapio-checkout"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cardapio-checkout-title"
          >
            <div className="cardapio-checkout-accent" />
            <header className="cardapio-checkout-header">
              <div>
                <span className="cardapio-kicker">Sua encomenda</span>
                <h2 id="cardapio-checkout-title">Quase pronto!</h2>
                <p>Confira os itens e conte como podemos preparar seu pedido.</p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutAberto(false)}
                aria-label="Fechar pedido"
              >
                ×
              </button>
            </header>

            <div className="cardapio-checkout-content">
              <section className="cardapio-checkout-block" aria-labelledby="pedido-itens-title">
                <h3 id="pedido-itens-title">Seu pedido</h3>
                {carrinho.map((item) => (
                  <div className="cardapio-cart-line" key={item.id}>
                    <div className="cardapio-cart-item-name">
                      <strong>{item.nome}</strong>
                      <small>{item.categoria}</small>
                    </div>
                    <div className="cardapio-quantity-control" aria-label={`Quantidade de ${item.nome}`}>
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.id, -1)}
                        aria-label={`Remover uma unidade de ${item.nome}`}
                      >−</button>
                      <span>{item.quantidade}</span>
                      <button
                        type="button"
                        onClick={() => alterarQuantidade(item.id, 1)}
                        aria-label={`Adicionar uma unidade de ${item.nome}`}
                      >+</button>
                    </div>
                  </div>
                ))}
                <p className="cardapio-price-note">
                  A loja confirmará os valores e a disponibilidade dos itens pelo WhatsApp.
                </p>
              </section>

              <section className="cardapio-checkout-block">
                <h3>Seus dados</h3>
                <div className="cardapio-field-grid">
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

              <section className="cardapio-checkout-block">
                <h3>Como prefere receber?</h3>
                <div className="cardapio-fulfillment-control">
                  {(["Entrega", "Retirada"] as const).map((modo) => (
                    <button
                      type="button"
                      key={modo}
                      aria-pressed={cliente.recebimento === modo}
                      onClick={() => atualizarCliente("recebimento", modo)}
                    >
                      {modo === "Entrega" ? "♧ Entrega" : "⌂ Retirada"}
                    </button>
                  ))}
                </div>
                {precisaEndereco && (
                  <div className="cardapio-field-grid cardapio-address-grid">
                    <label className="cardapio-field-wide">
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
                    <label className="cardapio-field-wide">
                      Complemento (opcional)
                      <input
                        value={cliente.complemento}
                        onChange={(event) => atualizarCliente("complemento", event.target.value)}
                        placeholder="Apto, casa, bloco..."
                      />
                    </label>
                    <label className="cardapio-field-wide">
                      Ponto de referência (opcional)
                      <input
                        value={cliente.referencia}
                        onChange={(event) => atualizarCliente("referencia", event.target.value)}
                        placeholder="Próximo a..."
                      />
                    </label>
                    <p className="cardapio-address-note">
                      A loja confirmará a disponibilidade da entrega e a taxa pelo WhatsApp.
                    </p>
                  </div>
                )}
              </section>

              <section className="cardapio-checkout-block">
                <h3>Agende sua encomenda</h3>
                <div className="cardapio-field-grid">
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
                <p className="cardapio-form-note">
                  A data e o horário serão confirmados pela loja.
                </p>
              </section>

              <section className="cardapio-checkout-block">
                <h3>Forma de pagamento preferida</h3>
                <div className="cardapio-payment-options">
                  {PAGAMENTOS.map((pagamento) => (
                    <button
                      type="button"
                      key={pagamento}
                      aria-pressed={cliente.pagamento === pagamento}
                      onClick={() => atualizarCliente("pagamento", pagamento)}
                    >
                      <span aria-hidden="true" />
                      {pagamento}
                    </button>
                  ))}
                </div>
                <p className="cardapio-form-note">
                  O pagamento será combinado diretamente com a loja.
                </p>
              </section>

              <section className="cardapio-checkout-block">
                <h3>Alguma observação?</h3>
                <label className="cardapio-notes-label">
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

            <footer className="cardapio-checkout-footer">
              <p>
                O WhatsApp abrirá com a mensagem pronta. Toque em Enviar para a
                loja receber o pedido; a confirmação vem depois do retorno da loja.
              </p>
              <button
                type="button"
                disabled={enviando}
                onClick={enviarPedido}
              >
                {enviando ? "Preparando pedido..." : "Enviar encomenda pelo WhatsApp"}
                <span aria-hidden="true">↗</span>
              </button>
              {erro && <p className="cardapio-order-error" role="alert">{erro}</p>}
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

function DessertGroup({
  titulo,
  subtitulo,
  itens,
  onAdd,
  carrinho,
}: {
  titulo: string;
  subtitulo: string;
  itens: Sobremesa[];
  onAdd: (categoria: string, nome: string) => void;
  carrinho: ItemPedido[];
}) {
  return (
    <section className="cardapio-dessert-group" aria-labelledby={`titulo-${titulo.toLowerCase()}`}>
      <div className="cardapio-dessert-heading">
        <div>
          <span className="cardapio-dessert-mark" aria-hidden="true">✧</span>
          <h3 id={`titulo-${titulo.toLowerCase()}`}>{titulo}</h3>
        </div>
        <p>{subtitulo}</p>
      </div>
      <div className="cardapio-dessert-grid">
        {itens.map((item) => {
          const id = `${titulo}|${item.nome}`;
          const quantidade = carrinho.find((produto) => produto.id === id)?.quantidade ?? 0;
          return (
            <article className="cardapio-dessert-card" key={item.nome}>
              <span className="cardapio-dessert-dot" aria-hidden="true" />
              <div>
                <h4>{item.nome}</h4>
                <p>{item.descricao}</p>
                <button
                  className="cardapio-dessert-add"
                  type="button"
                  aria-label={`Adicionar ${item.nome} de ${titulo} ao pedido`}
                  onClick={() => onAdd(titulo, item.nome)}
                >
                  {quantidade ? `Adicionar mais · ${quantidade} no pedido` : "Adicionar ao pedido"}
                  <span aria-hidden="true">+</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
