import type { Metadata } from "next";
import Image from "next/image";
import CardapioPedidos from "./cardapio-pedidos";
import "./cardapio.css";

export const metadata: Metadata = {
  title: "Cardápio · Doces da Chrys",
  description:
    "Conheça os potinhos recheados, mousses e cheesecakes da Doces da Chrys. Todos os pedidos são feitos sob encomenda.",
  openGraph: {
    title: "Cardápio · Doces da Chrys",
    description:
      "Potinhos recheados, mousses e cheesecakes feitos com carinho e sob encomenda.",
    images: ["/images/form/chrys-bg.jpg"],
    locale: "pt_BR",
  },
};

const potinhos = [
  {
    id: "tradicionais",
    titulo: "Potinhos recheados",
    detalhe: "Nossos sabores para adoçar qualquer momento",
    sabores: [
      "Encanto de avelã",
      "Encanto de coco",
      "Encanto de morango",
      "Encanto de uva",
      "Encanto de Leite Ninho",
    ],
  },
  {
    id: "zero-acucar",
    titulo: "Linha zero açúcar",
    detalhe: "Todo o encanto, em versões sem açúcar",
    sabores: [
      "Encanto de avelã",
      "Encanto de coco",
      "Encanto de morango",
      "Encanto de uva",
      "Encanto de Leite Ninho",
    ],
  },
  {
    id: "zero-lactose",
    titulo: "Linha zero lactose",
    detalhe: "Opções especiais, sem lactose",
    sabores: [
      "Encanto de avelã",
      "Delícia de coco",
      "Encanto de morango",
      "Encanto de uva",
      "Encanto de Leite Ninho",
    ],
  },
];

const cheesecakes = [
  {
    nome: "Morango",
    descricao:
      "Um clássico irresistível: base amanteigada crocante, creme delicadamente cremoso e uma generosa cobertura de morangos frescos em calda artesanal. Cada fatia equilibra doçura e frescor na medida certa.",
  },
  {
    nome: "Maracujá",
    descricao:
      "Perfeitamente equilibrado entre doçura e acidez, combina um creme suave com o sabor vibrante do maracujá puro. Finalizado com calda artesanal e sementes crocantes, entrega frescor e leveza em cada colherada.",
  },
  {
    nome: "Frutas vermelhas",
    descricao:
      "Uma harmonia elegante de creme macio com a intensidade das frutas vermelhas. A cobertura artesanal de morango, amora e framboesa traz cor, aroma e um toque levemente ácido que transforma cada pedaço em uma experiência sofisticada.",
  },
  {
    nome: "Creme de Ninho",
    descricao:
      "Cremoso, delicado e marcante: um recheio suave inspirado no sabor inconfundível do Leite Ninho, sobre uma base crocante amanteigada. Finalizado com uma leve chuva de leite em pó, entrega doçura na medida certa e uma textura aveludada irresistível.",
  },
];

const mousses = [
  {
    nome: "Limão",
    descricao:
      "Creme clássico e refrescante, preparado com uma base suave e o toque cítrico do limão, resultando em uma mousse leve, equilibrada e cheia de aroma.",
  },
  {
    nome: "Morango",
    descricao:
      "Creme tradicional de textura leve e aveludada, preparado com uma base doce e enriquecido com morangos frescos, que realçam seu sabor natural e irresistível.",
  },
  {
    nome: "Maracujá",
    descricao:
      "Creme aerado e delicado, elaborado com uma base cremosa e maracujá puro, proporcionando frescor e um contraste elegante entre doçura e acidez. Uma combinação leve, vibrante e irresistível.",
  },
  {
    nome: "Creme de Ninho",
    descricao:
      "Creme ultra cremoso, inspirado no sabor marcante do leite em pó, com textura macia e uma finalização suave que realça sua doçura delicada.",
  },
];

const sobremesasVisuais = [
  {
    titulo: "Cheesecakes",
    imagem: "/images/cheesecake-1.jpg",
    alt: "Fatia cremosa de cheesecake com morangos frescos",
  },
  {
    titulo: "Cheesecakes",
    imagem: "/images/cheesecake-2.jpg",
    alt: "Cheesecake com cobertura artesanal",
  },
  {
    titulo: "Mousses",
    imagem: "/images/mousse-2.jpg",
    alt: "Mousse cremosa com frutas frescas",
  },
];

function EncomendarLink({ destaque = false }: { destaque?: boolean }) {
  return (
    <a
      className={destaque ? "cardapio-order cardapio-order-primary" : "cardapio-order"}
      href="#potinhos"
    >
      Montar meu pedido <span aria-hidden="true">↓</span>
    </a>
  );
}

export default function CardapioPage() {
  return (
    <main className="cardapio">
      <header className="cardapio-header">
        <a className="cardapio-brand" href="/" aria-label="Doces da Chrys — início">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/form/logo-chrys.svg" alt="" width="44" height="48" />
          <span>
            <strong>Doces da Chrys</strong>
            <small>feito com carinho</small>
          </span>
        </a>
        <nav className="cardapio-nav" aria-label="Navegação do cardápio">
          <a href="#potinhos">Potinhos</a>
          <a href="#travessas">Travessas &amp; taças</a>
          <EncomendarLink />
        </nav>
      </header>

      <section className="cardapio-hero" aria-labelledby="cardapio-title">
        <Image
          className="cardapio-hero-image"
          src="/images/form/chrys-bg.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 760px) 100vw, 1200px"
        />
        <div className="cardapio-hero-shade" />
        <div className="cardapio-hero-content">
          <span className="cardapio-eyebrow">Pequenos momentos, grandes sabores</span>
          <h1 id="cardapio-title">Um carinho em cada colherada.</h1>
          <p>
            Descubra nossos doces feitos à mão, com ingredientes escolhidos e
            aquele toque especial da Chrys.
          </p>
          <a className="cardapio-hero-link" href="#potinhos">
            Conheça o cardápio <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <div className="cardapio-notice" role="note">
        <span className="cardapio-notice-icon" aria-hidden="true">✦</span>
        <p><strong>Todos os pedidos são para encomendas.</strong> Consulte a disponibilidade pelo WhatsApp.</p>
      </div>

      <CardapioPedidos
        potinhos={potinhos}
        cheesecakes={cheesecakes}
        mousses={mousses}
        sobremesasVisuais={sobremesasVisuais}
      />

      <section className="cardapio-cta">
        <span className="cardapio-kicker">Seu próximo momento especial começa aqui</span>
        <h2>Vamos adoçar o seu dia?</h2>
        <p>Conte pra gente o que você deseja. Será um prazer preparar sua encomenda.</p>
        <EncomendarLink destaque />
      </section>

      <footer className="cardapio-footer">
        <a className="cardapio-footer-brand" href="/">Doces da Chrys</a>
        <span>Feito com carinho em Formosa – GO</span>
        <a href="#cardapio-title">Voltar ao topo ↑</a>
      </footer>
    </main>
  );
}
