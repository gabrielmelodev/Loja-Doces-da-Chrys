# Cardápio e produção — Doces da Chrys

O arquivo que controla as opções exibidas na página de Natal é:

`public/config/controle-producao.json`

Ele pode ser editado sem alterar os componentes ou o código da aplicação. Depois de salvar a alteração no projeto e publicar a nova versão, o aplicativo carrega os novos valores.

## O que pode ser alterado

- `prazoEncomendas`: último dia para aceitar encomendas (formato `AAAA-MM-DD`). Está configurado para **24/12/2026**.
- `taxaEntrega`: valor cobrado quando o cliente seleciona entrega. Está configurado em **R$ 10,00**. Para retirada, a taxa é automaticamente zerada.
- `entregaAtiva`: permite manter a opção de entrega ativa ou desativá-la no controle da loja.
- `caixaNatal`: ativa a caixa, define quantos potinhos de 50 ml cabem, o preço unitário e os sabores disponíveis.
- `categorias`: cadastro completo do cardápio de Natal: categorias, preços M/G, descrição, imagem e disponibilidade.

## Como cadastrar produto ou categoria

Edite somente `public/config/controle-producao.json` e publique a alteração. Cada categoria fica dentro da lista `categorias`; para criar outra, copie uma categoria e troque `id`, `nome`, ícone, preços e produtos. Para criar um produto, copie um item dentro de `itens` e altere:

```json
{
  "sabor": "Doce de leite",
  "nomeExibicao": "Doce de leite",
  "descricao": "Descrição do produto.",
  "imagem": "/images/doce-de-leite.jpg",
  "ativo": true
}
```

Coloque a imagem em `public/images/` e informe o caminho começando com `/images/`. O `id` da categoria deve ser único, em letras minúsculas, números e hífens (por exemplo, `bolos-caseiros`); o nome do sabor também não pode se repetir dentro da mesma categoria.

`nomeExibicao` é opcional; use-o para definir o nome completo que aparecerá no cardápio e na mensagem do WhatsApp. Sem esse campo, o nome é montado com a categoria e o sabor.

## Caixa de Natal

Na página `/natal`, escolha 12 potinhos para fechar uma caixa por R$ 144 ou continue escolhendo mais 12 para completar 24, por R$ 288. Cada potinho de 50 ml custa R$ 12. Os sabores podem ser combinados livremente.

## Disponibilidade do produto

- Não há controle nem limite de quantidade por produto na página de Natal.
- Para ocultar temporariamente um produto, altere `ativo` para `false`.
- Para reabrir, use `ativo: true`.

Os preços ficam nos campos `M` e `G` da categoria.

No Pudim, os valores M e G são R$ 100 e R$ 120 para o sabor Tradicional. Nos demais sabores, a cobertura custa R$ 20 adicionais por unidade. Esse valor é aplicado automaticamente e identificado como cobertura no cardápio, na sacola e na mensagem do WhatsApp.

Os produtos podem ser adicionados ao pedido sem limite de quantidade. A caixa de Natal pode ser adicionada com 12 ou 24 potinhos.

## Publicação da alteração

1. Abra `public/config/controle-producao.json` no editor ou no GitHub.
2. Altere somente os valores necessários, mantendo as aspas, vírgulas e chaves do JSON.
3. Salve e publique/deploy novamente o projeto.
4. Abra o aplicativo e confira os novos valores.

Não remova as chaves nem altere os nomes dos sabores sem atualizar também o cadastro do cardápio.

## Pedido pelo WhatsApp

Cada novo pedido recebe um número. Em hospedagens com disco gravável, ele é sequencial e fica em `data/pedido-numero.json`; na Vercel ou quando não há permissão de gravação, é gerado um código aleatório para que o envio pelo WhatsApp continue funcionando.

Para entregas, o endereço escrito acompanha o pedido e o botão **Enviar localização em outra mensagem** abre uma segunda mensagem do WhatsApp somente com o link do mapa.

O arquivo público `public/produtos.json` contém os nomes, descrições e links relativos das imagens (`/images/...`), acessível em `/produtos.json`.
