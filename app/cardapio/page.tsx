import type { Metadata } from "next";
import Image from "next/image";
import CardapioPedidos from "./cardapio-pedidos";
import InstallApp from "../components/install-app";
import { SABORES_CAIXINHA } from "./caixinha-config";
import { classesFontes } from "./fontes";
import "./cardapio.css";

export const metadata: Metadata = {
  title: "Cardápio · Doces da Chrys",
  description:
    "Explore potinhos, mousses, cheesecakes, pavês, pudins e Encantos de Neve da Doces da Chrys. Encomendas pelo WhatsApp.",
  openGraph: {
    title: "Cardápio · Doces da Chrys",
    description:
      "Explore a vitrine de potinhos, mousses, cheesecakes, pavês e pudins feitos com carinho.",
    images: ["/images/logo_chrys.png"],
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
  {
    id: "encantos-neve-50ml",
    titulo: "Linha Encantos de Neve · 50 ml",
    detalhe: "Potinhos individuais de 50 ml. Escolha entre os sabores da linha.",
    tamanho: "50 ml" as const,
    sabores: SABORES_CAIXINHA,
  },
];

const cheesecakes = [
  {
    nome: "Morango",
    imagem: "/images/cheesecake-1.jpg",
    descricao:
      "Um clássico irresistível: base amanteigada crocante, creme delicadamente cremoso e uma generosa cobertura de morangos frescos em calda artesanal. Cada fatia equilibra doçura e frescor na medida certa.",
  },
  {
    nome: "Maracujá",
    imagem: "/images/cheesecake-2.jpg",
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
    imagem: "/images/cheesecake-3.jpg",
    descricao:
      "Cremoso, delicado e marcante: um recheio suave inspirado no sabor inconfundível do Leite Ninho, sobre uma base crocante amanteigada. Finalizado com uma leve chuva de leite em pó, entrega doçura na medida certa e uma textura aveludada irresistível.",
  },
];

const mousses = [
  {
    nome: "Limão",
    imagem: "/images/mousse-1.jpg",
    descricao:
      "Creme clássico e refrescante, preparado com uma base suave e o toque cítrico do limão, resultando em uma mousse leve, equilibrada e cheia de aroma.",
  },
  {
    nome: "Morango",
    imagem: "/images/mousse-2.jpg",
    descricao:
      "Creme tradicional de textura leve e aveludada, preparado com uma base doce e enriquecido com morangos frescos, que realçam seu sabor natural e irresistível.",
  },
  {
    nome: "Maracujá",
    imagem: "/images/mousse-3.jpg",
    descricao:
      "Creme aerado e delicado, elaborado com uma base cremosa e maracujá puro, proporcionando frescor e um contraste elegante entre doçura e acidez. Uma combinação leve, vibrante e irresistível.",
  },
  {
    nome: "Creme de Ninho",
    descricao:
      "Creme ultra cremoso, inspirado no sabor marcante do leite em pó, com textura macia e uma finalização suave que realça sua doçura delicada.",
  },
];

const paves = [
  {
    nome: "Tradicional",
    imagem: "/images/pave-1.jpg",
    descricao:
      "Camadas suaves de biscoito delicadamente embebidas em leite, intercaladas por um creme aveludado e finalizadas com uma ganache de chocolate brilhante.",
  },
  {
    nome: "Abacaxi",
    imagem: "/images/pave-2.jpg",
    descricao:
      "Creme leve com abacaxi caramelizado, entrelaçado por camadas de biscoito e finalizado com um creme branco aerado, decorado com pedaços extras de abacaxi caramelizado.",
  },
  {
    nome: "Morango",
    imagem: "/images/pave-3.jpg",
    descricao:
      "Creme leve combinado a morangos frescos, disposto em camadas harmoniosas de biscoito e finalizado com um delicado toque de geleia artesanal.",
  },
  {
    nome: "Encantos de Neve com Suspiro",
    imagem: "/images/pave-4.png",
    descricao:
      "Camadas delicadas de creme de Ninho com o toque especial do creme da Chrys, intercaladas com suspiros leves e crocantes.",
  },
];

const pudins = [
  {
    nome: "Pudim Tradicional",
    imagem: "/images/pudim-1.jpeg",
    descricao:
      "Pudim cremoso, com textura delicada e sabor suave, coberto por uma calda de caramelo dourada.",
  },
  {
    nome: "Pudim de Frutas Vermelhas e Suspiro",
    imagem: "/images/pudim-2.jpeg",
    descricao:
      "Pudim cremoso e delicado com cobertura de frutas, que traz frescor, cor e um toque especial de sabor.",
  },
  {
    nome: "Pudim de Maracujá",
    imagem: "/images/pudim-3.webp",
    descricao:
      "Pudim cremoso e delicado com cobertura de maracujá, para uma combinação suave com um toque frutado.",
  },
  {
    nome: "Pudim de Morango",
    imagem: "/images/pudim-4.jpg",
    descricao:
      "Pudim cremoso e delicado com cobertura de morango, para uma combinação suave com um toque frutado.",
  },
];

const encantosDeNeve = [
  {
    nome: "Encantos de Pêssego",
    imagem: "/images/neve-4.png",
    descricao:
      "A suavidade do creme de Ninho combinada com o toque delicado do creme da Doces da Chrys e pedaços de pêssego.",
  },
  {
    nome: "Encantos de Morango",
    imagem: "/images/neve-5.png",
    descricao:
      "Creme de Ninho com o toque especial do creme da Doces da Chrys e o sabor marcante dos morangos.",
  },
  {
    nome: "Encantos de Frutas Vermelhas",
    imagem: "/images/neve-2.png",
    descricao:
      "A cremosidade do creme de Ninho com o toque especial do creme da Chrys e frutas vermelhas, equilibrando o doce e o levemente azedinho.",
  },
  {
    nome: "Encantos de Suspiro",
    imagem: "/images/neve-3.png",
    descricao:
      "Creme de Ninho com o toque especial do creme da Doces da Chrys e a leveza e crocância dos suspiros.",
  },
  {
    nome: "Encantos de Ameixa",
    imagem: "/images/neve-1.png",
    descricao:
      "Creme de Ninho com o toque especial do creme da Doces da Chrys e o sabor inconfundível da ameixa.",
  },
];

export default function CardapioPage() {
  return (
    <div className={`dc ${classesFontes}`}>
      <div className="dc-band">
        <header className="dc-top">
          <a className="dc-brand" href="/" aria-label="Doces da Chrys, voltar ao início">
            Doces da Chrys
          </a>
          <a className="dc-home" href="/">
            ← Início
          </a>
        </header>

        <section className="dc-hero" aria-labelledby="cardapio-title">
          <div className="dc-hero-copy">
            <h1 id="cardapio-title">Escolha seus doces</h1>
            <p>Veja os sabores e monte seu pedido do seu jeito.</p>
            <a className="dc-cta" href="#potinhos">
              Ver a vitrine
            </a>
          </div>
          <div className="dc-arch">
            <Image
              src="/images/logo_chrys.png"
              alt=""
              width={500}
              height={500}
              priority
              sizes="(max-width: 720px) 60vw, 300px"
            />
          </div>
        </section>
      </div>
      <div className="dc-scallop" aria-hidden="true" />

      <main id="menu" className="dc-main" aria-labelledby="cardapio-title">
        <section className="dc-how" aria-label="Como fazer suas compras">
          <p role="note">
            <strong>Como fazer seu pedido</strong>
            Escolha os doces, adicione ao pedido e envie pelo WhatsApp. Nós confirmamos os valores
            e a disponibilidade.
          </p>
          <ol aria-label="Etapas da sua visita à loja">
            <li><span aria-hidden="true">1</span>Escolha uma seção</li>
            <li><span aria-hidden="true">2</span>Monte o pedido</li>
            <li><span aria-hidden="true">3</span>Envie pelo WhatsApp</li>
          </ol>
        </section>

        <CardapioPedidos
          potinhos={potinhos}
          cheesecakes={cheesecakes}
          mousses={mousses}
          paves={paves}
          pudins={pudins}
          encantosDeNeve={encantosDeNeve}
        />
      </main>

      <footer className="dc-foot">
        <a className="dc-foot-brand" href="/">Doces da Chrys</a>
        <address>
          Av. Valeriano de Castro, nº 200
          <br />
          Setor Central · Formosa – GO · CEP 73801-100
        </address>
        <a href="https://www.instagram.com/docesdachrys/" target="_blank" rel="noopener noreferrer">
          Instagram
        </a>
        <a href="#cardapio-title">Voltar ao topo ↑</a>
      </footer>
      <a
        className="dc-instagram-float"
        href="https://www.instagram.com/docesdachrys/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar com a Doces da Chrys no Instagram"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      </a>
      <InstallApp />
    </div>
  );
}
