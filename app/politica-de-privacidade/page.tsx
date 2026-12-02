import type { Metadata } from "next";
import Link from "next/link";
import { WHATSAPP } from "@/lib/paths";
import { POLITICA_VERSAO } from "@/lib/types";
import { CUPOM_VALIDADE_DIAS } from "@/lib/leads";

export const metadata: Metadata = {
  title: "Política de Privacidade · Doces da Chrys",
  description: "Como a Doces da Chrys coleta, usa, protege e elimina os seus dados pessoais, conforme a LGPD (Lei nº 13.709/2018).",
};

const email = process.env.CONTATO_EMAIL?.trim();
const razao = process.env.RAZAO_SOCIAL?.trim() || "Doces da Chrys";
const cnpj = process.env.CNPJ?.trim();
const foneBr = `(${WHATSAPP.slice(2, 4)}) ${WHATSAPP.slice(4, 9)}-${WHATSAPP.slice(9)}`;
const dataBr = POLITICA_VERSAO.split("-").reverse().join("/");

function Secao({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-9" aria-labelledby={`s${n}`}>
      <h2 id={`s${n}`} className="font-serif text-2xl text-[#B8475A]">{n}. {titulo}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-slate-600">{children}</div>
    </section>
  );
}

const Linha = ({ dado, finalidade, base }: { dado: string; finalidade: string; base: string }) => (
  <tr className="border-t border-[#E27889]/20 align-top">
    <td className="py-2.5 pr-3 font-medium text-slate-700">{dado}</td>
    <td className="py-2.5 pr-3">{finalidade}</td>
    <td className="py-2.5">{base}</td>
  </tr>
);

export default function PoliticaPrivacidade() {
  return (
    <div className="min-h-dvh w-full bg-[#FFF7F2] font-sans text-slate-800">
      <main className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
        <Link href="/" className="text-sm font-semibold text-[#B8475A] underline">← Voltar</Link>
        <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.17em] text-[#E27889]">Privacidade e LGPD</p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#B8475A] sm:text-5xl">Política de Privacidade</h1>
        <p className="mt-3 text-sm text-slate-500">Última atualização: {dataBr} · Versão {POLITICA_VERSAO}</p>

        <p className="mt-6 text-[15px] leading-relaxed text-slate-600">
          A Doces da Chrys respeita a sua privacidade. Esta política explica, em linguagem simples, quais dados pessoais
          coletamos quando você se cadastra para receber o cupom de boas-vindas ou faz uma encomenda, para que usamos, com quem
          compartilhamos, por quanto tempo guardamos e como você pode exercer seus direitos, conforme a Lei Geral de Proteção
          de Dados (LGPD, Lei nº 13.709/2018).
        </p>

        <Secao n={1} titulo="Quem é o responsável pelos seus dados">
          <p>
            O <strong>controlador</strong> dos dados é <strong>{razao}</strong>{cnpj ? <> (CNPJ {cnpj})</> : null}, em Formosa – GO.
            Para qualquer assunto sobre privacidade, fale com a gente pelo WhatsApp{" "}
            <a className="font-semibold text-[#B8475A] underline" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">{foneBr}</a>
            {email ? <> ou pelo e-mail <a className="font-semibold text-[#B8475A] underline" href={`mailto:${email}`}>{email}</a></> : null}.
          </p>
        </Secao>

        <Secao n={2} titulo="Quais dados coletamos e para quê">
          <div className="overflow-x-auto rounded-xl border border-[#E27889]/25 bg-white p-4">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wider text-[#B8475A]">
                  <th className="pb-2 pr-3">Dado</th><th className="pb-2 pr-3">Para quê</th><th className="pb-2">Base legal (LGPD)</th>
                </tr>
              </thead>
              <tbody>
                <Linha dado="Nome, WhatsApp, e-mail, cidade e estado" finalidade="Emitir o seu cupom, identificar o cadastro e entrar em contato." base="Consentimento (art. 7º, I)" />
                <Linha dado="Data de nascimento (opcional)" finalidade="Enviar uma oferta no seu aniversário." base="Consentimento (art. 7º, I)" />
                <Linha dado="CPF (opcional)" finalidade="Garantir que o cupom seja de uso único por pessoa. Não guardamos o CPF inteiro: ele é transformado em um código irreversível (hash) e só mantemos os 2 últimos dígitos para conferência." base="Consentimento (art. 7º, I) e prevenção a fraudes (art. 7º, IX)" />
                <Linha dado="Aceite, data/hora, versão desta política e um código irreversível derivado do seu IP" finalidade="Comprovar que você autorizou o cadastro." base="Cumprimento de obrigação legal e exercício regular de direitos (art. 7º, II e VI)" />
                <Linha dado="Dados da encomenda: nome, telefone, endereço, itens, data, recado de presente" finalidade="Preparar, entregar e acompanhar o seu pedido; falar com você sobre ele." base="Execução de contrato (art. 7º, V)" />
              </tbody>
            </table>
          </div>
          <p>Não coletamos dados sensíveis nem dados de cartão de crédito. Pagamentos são combinados diretamente com a loja.</p>
        </Secao>

        <Secao n={3} titulo="Ofertas e novidades">
          <p>
            Ao marcar a caixa de autorização no cadastro, você aceita receber ofertas e novidades da Doces da Chrys, principalmente
            pelo WhatsApp. Toda mensagem traz um link para você <strong>parar de receber quando quiser</strong>, sem custo e sem
            precisar explicar o motivo. Pedir para sair das ofertas não cancela um cupom que você já recebeu. O cupom vale por
            {" "}{CUPOM_VALIDADE_DIAS} dias a partir do cadastro e é de uso único.
          </p>
        </Secao>

        <Secao n={4} titulo="Com quem compartilhamos">
          <p><strong>Não vendemos nem cedemos seus dados a terceiros para fins de marketing.</strong> Usamos apenas prestadores que nos ajudam a operar o serviço:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><strong>Supabase</strong> (banco de dados e armazenamento das fotos): guarda os cadastros e pedidos. Os servidores podem estar fora do Brasil; nesse caso a transferência segue o art. 33 da LGPD, com as garantias contratuais do provedor.</li>
            <li><strong>Hospedagem do site</strong>: processa as requisições e registra dados técnicos de acesso (como IP) por motivos de segurança.</li>
            <li><strong>WhatsApp (Meta)</strong>: quando você fala conosco ou recebe nossas mensagens, valem também os termos e a política do WhatsApp.</li>
            <li><strong>Google</strong>: as fontes do site são carregadas dos servidores do Google Fonts, que pode registrar o seu IP; os links de endereço abrem no Google Maps.</li>
          </ul>
          <p>Também podemos compartilhar dados se houver ordem judicial ou obrigação legal.</p>
        </Secao>

        <Secao n={5} titulo="Por quanto tempo guardamos">
          <ul className="list-disc space-y-1.5 pl-5">
            <li><strong>Cadastro e cupom:</strong> enquanto você não pedir a exclusão ou, no máximo, por 24 meses após o fim da validade do cupom sem nenhuma interação.</li>
            <li><strong>Pedidos:</strong> pelo prazo necessário para entrega, atendimento e obrigações fiscais/contábeis, quando houver.</li>
            <li><strong>Registro de consentimento:</strong> enquanto o cadastro existir, para comprovar a autorização.</li>
          </ul>
        </Secao>

        <Secao n={6} titulo="Dados guardados no seu aparelho">
          <p>
            Para facilitar, o site guarda no seu navegador (localStorage) o telefone e o último pedido, só para a página
            “Acompanhar pedido” abrir direto. Também mantemos em cache as imagens do cardápio para o site abrir mais rápido e
            funcionar com internet fraca. Não usamos cookies de publicidade nem rastreadores de terceiros. Você pode apagar esses dados
            a qualquer momento nas configurações do navegador. O painel da loja usa um cookie de sessão, seguro e restrito à administração.
          </p>
        </Secao>

        <Secao n={7} titulo="Como protegemos seus dados">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Conexão criptografada (HTTPS) e cabeçalhos de segurança no site.</li>
            <li>O banco de dados só é acessado pelo servidor, nunca diretamente pelo navegador.</li>
            <li>Painel administrativo protegido por senha, sessão com tempo limite e bloqueio após várias tentativas erradas.</li>
            <li>CPF armazenado apenas como hash irreversível; IP armazenado apenas como código irreversível.</li>
            <li>Proteção contra robôs e limite de tentativas no cadastro.</li>
          </ul>
          <p>Nenhum sistema é 100% imune a incidentes. Se ocorrer um incidente que possa causar risco relevante a você, avisaremos você e a Autoridade Nacional de Proteção de Dados (ANPD), conforme a lei.</p>
        </Secao>

        <Secao n={8} titulo="Seus direitos">
          <p>Você pode, a qualquer momento e gratuitamente, pedir (art. 18 da LGPD):</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>confirmação de que tratamos seus dados e acesso a eles;</li>
            <li>correção de dados incompletos ou errados;</li>
            <li>anonimização, bloqueio ou <strong>eliminação</strong> dos dados;</li>
            <li>portabilidade, quando aplicável;</li>
            <li>informação sobre com quem compartilhamos os dados;</li>
            <li><strong>revogação do consentimento</strong> (o link de cada mensagem de oferta já faz isso na hora);</li>
            <li>reclamação à ANPD (<a className="underline" href="https://www.gov.br/anpd" target="_blank" rel="noopener noreferrer">gov.br/anpd</a>).</li>
          </ul>
          <p>Para exercer qualquer direito, chame a gente pelo WhatsApp {foneBr}{email ? <> ou escreva para {email}</> : null}. Respondemos em até 15 dias.</p>
        </Secao>

        <Secao n={9} titulo="Crianças e adolescentes">
          <p>O cadastro é voltado a maiores de 18 anos. Se você é menor, peça a um responsável para fazer o cadastro. Se soubermos que coletamos dados de menor sem o consentimento de um responsável, eliminaremos essas informações.</p>
        </Secao>

        <Secao n={10} titulo="Mudanças nesta política">
          <p>Podemos atualizar esta política. A data e a versão no topo mostram quando ela mudou. Mudanças importantes serão comunicadas por aqui ou pelo WhatsApp.</p>
        </Secao>

        <p className="mt-12 border-t border-[#E27889]/25 pt-5 text-xs text-slate-400">
          © Doces da Chrys · Formosa – GO
        </p>
      </main>
    </div>
  );
}
