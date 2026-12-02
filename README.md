# Doces da Chrys — aplicativo mobile-first

Projeto em Next.js com Tailwind CSS e Framer Motion, desenvolvido com foco principal em celulares. A experiência inclui navegação inferior confortável para o polegar, botões com áreas de toque maiores, imagens adaptadas à tela, suporte a áreas seguras de aparelhos com recorte e opção de instalação como aplicativo (PWA).

## Requisitos
- Node.js 20.9 ou superior

## Executar

```bash
npm install
npm run dev
```

Abra `http://localhost:3000` no navegador. Para testar a instalação PWA e o cache offline, use uma versão HTTPS publicada ou `localhost`.

## Gerar versão de produção

```bash
npm run build
npm start
```

## Instalar no celular

Publique o projeto em HTTPS. No Android, abra o endereço no Chrome e use **Instalar app** ou **Adicionar à tela inicial**. No iPhone, abra no Safari, toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.

O service worker mantém as imagens do cardápio em cache para consultas posteriores. O envio do pedido pelo WhatsApp exige conexão com a internet.

## Controle de estoque, produção e prazo de encomendas

As configurações comerciais ficam em `public/config/controle-producao.json`. Consulte `CONTROLE-ESTOQUE-PRODUCAO.md` para editar prazo de encomendas (24/12/2026), taxa de entrega (R$ 10,00), preços, estoque por sabor e disponibilidade sem alterar o código da aplicação.

Após modificar esse JSON, publique/deploy novamente o projeto para que os clientes recebam a configuração atualizada. Os estoques iniciais de 20 unidades por sabor são valores de referência e devem ser ajustados pela loja para refletir a produção real.

**Limitação desta versão:** como os pedidos são encaminhados ao WhatsApp sem uma API/banco de dados de pedidos, o aplicativo não baixa estoque automaticamente nem coordena pedidos simultâneos. A loja deve atualizar o JSON após confirmar pedidos. Baixa automática e limite diário compartilhado exigem backend com banco de dados.

## Novidades desta versão

- **Neve interativa** (`app/components/snow-globe.tsx`): a neve foge do dedo/mouse, acompanha a inclinação do celular e voa quando ele é sacudido (no iPhone, o primeiro toque pede a permissão de movimento).
- **Contagem regressiva** (`countdown.tsx`) até o prazo definido em `public/config/controle-producao.json`.
- **Sommelier de sobremesas** (`sommelier.tsx`): 3 perguntas indicam o doce ideal e já adicionam ao carrinho.
- **Cartão de Natal para presente**: no checkout, o cliente escreve o recado, vê a prévia do cartão e a mensagem vai no pedido do WhatsApp.

## Cadastro de produtos (sem banco de dados)

O catálogo fica em `data/catalogo.json` e é lido pelo site via `/api/catalogo`.

1. Copie `.env.example` para `.env.local` e defina `ADMIN_PASSWORD`.
2. Abra `/admin`, entre com a senha, cadastre categorias e produtos (nome, descrição, estoque, disponibilidade, foto) e clique em **Salvar catálogo**. O site passa a mostrar as mudanças na hora.
3. As fotos enviadas ficam em `data/uploads/` e são servidas por `/api/imagem/...`.

**Importante:** o salvamento grava arquivos no servidor, então exige hospedagem com disco persistente (VPS, Railway/Render com volume, etc.). Em hospedagens serverless como a Vercel o disco é temporário e não guarda as mudanças; nesse caso use **Baixar catalogo.json**, substitua `data/catalogo.json` no projeto e faça um novo deploy. Use `DATA_DIR` para apontar a uma pasta persistente.

Na loja principal, preços e estoque vêm do catálogo. Na página de Natal (`/natal`), preços, estoque, prazo e taxa vêm de `public/config/controle-producao.json`; a página não consulta o Supabase nem registra pedidos no backend. Ao finalizar, ela abre o WhatsApp com a mensagem pronta. A loja deve confirmar o pedido e atualizar o JSON manualmente, pois não há baixa automática nem acompanhamento de pedidos nessa página.

## Pedidos, link do endereço e Supabase

**Fluxo do pedido:** ao clicar em enviar, o site registra o pedido no servidor (confere estoque, recalcula os preços, baixa o estoque e gera um código como `CH1A2B3C`) e abre o WhatsApp com a mensagem pronta. Se o cliente escolheu **entrega**, a mensagem leva um link do Google Maps com o endereço e o link da **página do pedido** (`/pedido/<código-secreto>`), com itens, endereço, botão do Maps e andamento. O cliente também usa esse link para acompanhar. Se o servidor falhar, o pedido ainda segue pelo WhatsApp (com o link do Maps), só sem registro.

**Painel `/admin` → aba Pedidos:** lista os pedidos (atualiza a cada 30 s), muda o status (novo, confirmado, em preparo, pronto, saiu para entrega, entregue, cancelado), mostra o **resumo de produção** dos pedidos em aberto e tem botão para avisar o cliente no WhatsApp. Cancelar devolve o estoque.

**Supabase (banco de dados):**
1. Crie um projeto em supabase.com e rode `supabase/schema.sql` no SQL Editor.
2. Em Project Settings > API, copie a URL e a chave `service_role` para `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` (em `.env.local` e nas variáveis da hospedagem). **Nunca** use essa chave no navegador: ela só é lida no servidor.
3. Pronto: catálogo, pedidos e fotos passam a ficar no Supabase, então funciona também na Vercel. Sem essas variáveis, tudo continua em arquivos JSON (precisa de disco persistente).

No primeiro salvamento, o catálogo de `data/catalogo.json` é copiado para o Supabase. Cada pedido baixa o estoque lendo e regravando o catálogo; com muitos pedidos simultâneos isso pode falhar em casos raros, e nesse caso vale migrar para uma função SQL.

## Controle de uso (plano gratuito do Supabase)

No `/admin`, a aba **Uso** mostra barras do **banco de dados** (limite grátis: 500 MB) e das **fotos** (1 GB), com aviso amarelo a partir de 70% e vermelho a partir de 90%. O tráfego mensal (5 GB) o Supabase não informa por API, então a aba leva ao seu painel. Também lista e **apaga as fotos que nenhum produto usa**.

Proteções automáticas: as fotos são reduzidas para até 1200 px antes do envio, ficam em cache por 1 ano (menos tráfego) e o envio é bloqueado quando o Storage passa de 95%.

Para medir o banco, rode também o trecho `uso_supabase` de `supabase/schema.sql` (vale para quem já tinha rodado o arquivo antes). Os limites ficam em `lib/uso.ts` (`LIMITES`) caso o Supabase mude o plano.

## Acompanhamento do cliente, saída para entrega e pagamento

- **Página do pedido** (`/pedido/<código-secreto>`): atualiza sozinha a cada 20 s e mostra o andamento com horários, o aviso **"saiu para entrega"** (entregador, previsão e recado) e o bloco de **pagamento na entrega**.
- **Voltar para ver o pedido** (`/acompanhar`): o cliente digita o telefone e vê o andamento dos pedidos ligados àquele número (o telefone é comparado por DDD + últimos 8 dígitos). Sem o código do pedido não aparece endereço nem link completo; com telefone + código, abre a página completa. No mesmo aparelho, o último pedido abre direto.
- **Saída para entrega:** no `/admin`, ao mudar o status para "saiu para entrega" abre um formulário (entregador, previsão, recado). A página do cliente muda na hora e o botão **Avisar que saiu para entrega** abre o WhatsApp do cliente com a mensagem pronta.
- **Pagamento só depois da entrega:** quando o pedido sai para entrega, o cliente vê **"Avisar que já paguei"** (Pix, dinheiro ou cartão), que marca o aviso e abre o WhatsApp da loja. No admin aparece o aviso; você confere e usa **Marcar como pago**. Há também **Cobrar no WhatsApp** e o total **a receber** dos pedidos entregues. Para mostrar sua chave Pix ao cliente, defina `PIX_CHAVE`.

## Cadastro de boas-vindas, cupom, ofertas e privacidade (novidades)

**Formulário (`/`) → API `POST /api/cadastro`.** Valida tudo no servidor, grava o cliente (Supabase ou `data/leads.json`), emite o cupom `CHRYS…` e devolve o link `/cupom/<token>`. Proteções: só aceita requisições do próprio site, limite por IP, campo-isca e tempo mínimo anti-robô, unicidade garantida no banco (e-mail, celular e CPF). O CPF **não** é guardado: só um hash irreversível + 2 últimos dígitos; o IP também vira hash.

**Supabase:** rode de novo `supabase/schema.sql` (trecho novo: tabelas `leads` e `campanhas`).

**Cupom compartilhável:** na tela de sucesso e em `/cupom/<token>` o cliente pode *Salvar na galeria*, *Baixar PDF*, *Compartilhar* (folha nativa do celular) e copiar o link. A imagem e o PDF são gerados no navegador (`lib/cupom-arte.ts`).

**Painel `/admin`:** nova aba **Clientes e cupons** (busca, conferir/resgatar cupom no balcão, parar ofertas, excluir dados por pedido LGPD, exportar CSV) e **Ofertas** (campanha com filtros por estado, cidade, aniversariantes e situação do cupom; mensagem com `{nome} {cupom} {validade} {link} {sair}`; fila de envio pelo WhatsApp, um por vez, só para quem aceitou e não saiu). O link `/descadastrar/<token>` faz a pessoa sair com um clique.

**Segurança do painel:** login por cookie HttpOnly assinado (8 h), a senha não fica mais na memória da página nem viaja a cada requisição, bloqueio de 15 min após 5 senhas erradas, proteção contra CSRF, upload confere o conteúdo real da imagem, cabeçalhos HTTP (CSP, HSTS, X-Frame-Options etc.) em `next.config.mjs`. Defina `APP_SECRET` e uma `ADMIN_PASSWORD` longa.

**Privacidade:** página `/politica-de-privacidade` (LGPD). Revise o texto com quem cuida do jurídico da loja.

Limite conhecido: o rate limit fica na memória de cada instância; em hospedagem serverless considere um serviço como Upstash.

## Página de links (`/links`)

Página "link na bio" para colocar no Instagram, TikTok etc. Edite `public/config/links.json`: título, descrição, mensagem do WhatsApp, botões (`rotulo`, `url`, `icone`: doce, presente, caixa, link; `destaque: true` deixa o botão rosa cheio) e redes sociais (`instagram`, `facebook`, `tiktok`, `youtube`). Redes com `url` vazia ficam escondidas. Só são aceitos caminhos do próprio site (`/natal`) e endereços `https://`. Depois de editar, publique de novo.

## Modo aplicativo da página de Natal (/natal)

A página `/natal` foi preparada para parecer um app nativo quando instalada na tela inicial:

- Ao abrir o app instalado, ele já começa em `/natal` (`start_url` em `app/manifest.ts`).
- Barra superior fixa, abas de categoria na parte de baixo com destaque da seção atual, aviso rápido ao adicionar item e vibração leve no Android.
- O checkout abre como folha deslizante: dá para arrastar para baixo para fechar, e a rolagem do fundo fica travada.
- Sem "puxar para atualizar", sem seleção de texto nos botões e sem zoom automático do iPhone nos campos.
- Cartão "Instale o app da Chrys" (Android: botão Instalar; iPhone: passo a passo). Quem dispensar não vê de novo.
- Ícones PNG em `public/icons/` (192, 512, maskable e `apple-touch-icon.png`). Se trocar a logo, gere de novo a partir de `icon.svg`.
- Neve: botão ❄️ na barra liga/desliga (a escolha fica salva). Ela nunca captura toques, pausa com o checkout aberto e some em aparelhos com "reduzir movimento". No iPhone, o acesso a inclinação/sacudida é pedido só ao ligar a neve pelo botão.
- Todo o CSS dessa experiência fica preso à classe `.natal-app`, então admin, pedido e cupom não mudam.
