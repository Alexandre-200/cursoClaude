# Catálogo de filmes em streaming no Brasil — Design

Data: 2026-12-10

## Intenção e porquê

Web app de estudo para um curso. O objetivo principal é **aprender Next.js com App Router** construindo algo real: um catálogo onde a pessoa digita o nome de um filme e descobre se ele está disponível em algum serviço de streaming por assinatura **no Brasil** e em quais.

Por ser um projeto de aprendizado, quando houver escolha entre duas formas equivalentes, prefira a que exercita os recursos característicos do App Router (Server Components, `searchParams`, `loading.tsx`, Server Actions, cache do `fetch`).

## Objetivos

1. Buscar filmes pelo nome.
2. Mostrar só filmes disponíveis em pelo menos um serviço de **assinatura** (`flatrate`) na região **BR**.
3. Em cada resultado, mostrar cartaz, título, ano e os logos dos serviços onde o filme está no Brasil.
4. Paginar os resultados com um botão **"Carregar mais"**.
5. Marcar ou desmarcar filmes como **favoritos** ("filmes que já assisti") com uma estrela, e listá-los numa página `/favoritos`.
6. Mostrar o crédito ao TMDB e ao JustWatch no rodapé (exigência de uso dos dados).

## Não-objetivos (v1)

- Login, contas de usuário, banco de dados.
- Página de detalhes do filme.
- Filtros por gênero, serviço, nota, ano etc.
- Busca enquanto digita (pode vir depois, por cima desta versão).
- Séries de TV.
- Filmes disponíveis só para aluguel, compra ou grátis com anúncios.
- Deploy (pode ser feito depois; nada no design deve impedir o deploy na Vercel).

## Anti-objetivos (seria um fracasso mesmo que "funcione")

- A chave/token da API do TMDB chegar ao navegador (aparecer no bundle do cliente ou em requisições feitas pelo navegador ao TMDB).
- Mostrar um filme que **não** está em nenhuma assinatura no Brasil.
- Favoritos que somem ao recarregar a página, ou erro de hidratação por causa do localStorage.

## Restrições

- Stack definida pelo usuário: **Next.js (App Router) + React + Tailwind CSS**.
- Dados: API v3 do TMDB (https://developer.themoviedb.org/docs/getting-started).
- Sem banco de dados e sem login nesta versão.
- Interface em português do Brasil.

## Abordagens consideradas

**A) Busca ao enviar, feita no servidor — ESCOLHIDA.** O formulário de busca faz um GET para `/?q=<termo>`. A página é um Server Component que lê `searchParams`, consulta o TMDB no servidor e renderiza a lista pronta. Foi escolhida porque é o jeito nativo do App Router (o objetivo é aprender isso), deixa o token só no servidor, gera URLs compartilháveis e tem pouco código de cliente.

**B) Busca enquanto digita.** É um Client Component com debounce chamando uma Route Handler `/api/search`. Parece mais instantânea, mas tem mais estado no cliente (carregando, erro, respostas fora de ordem), faz mais chamadas ao TMDB e exercita menos o App Router. Foi descartada para a v1.

**Paginação:** "Carregar mais", escolhido pelo usuário, em vez de páginas numeradas. Como os filmes indisponíveis são descartados, cada página do TMDB pode render de 0 a 20 resultados, e páginas numeradas ficariam irregulares.

## Como funciona

### Dados do TMDB

- Autenticação: **Read Access Token** (Bearer), na variável de ambiente `TMDB_API_TOKEN` em `.env.local`. Também deve haver um `.env.example` sem o valor.
- Todo acesso ao TMDB fica num módulo só de servidor (ex.: `lib/tmdb.ts` com `import "server-only"`).
- Busca: `GET /search/movie?query=<q>&language=pt-BR&region=BR&include_adult=false&page=<n>`.
- Disponibilidade: `GET /movie/{id}/watch/providers`. Usar `results.BR.flatrate`. Se não existir ou estiver vazio, o filme é descartado.
- **Tudo o que vem em `flatrate` conta como assinatura**, inclusive canais adicionais vendidos por outro serviço (ex.: "Paramount+ Amazon Channel") e planos com anúncios (ex.: "Netflix Standard with Ads"), porque todos exigem uma assinatura paga. Os logos são exibidos como o TMDB devolve, na ordem de `display_priority`, removendo apenas repetições do mesmo `provider_id`. Não há fusão de variantes do mesmo serviço na v1.
- Para cada página de busca, as consultas de disponibilidade dos até 20 filmes rodam **em paralelo** (`Promise.all`).
- Imagens: cartaz em `https://image.tmdb.org/t/p/w185{poster_path}` e logos em `https://image.tmdb.org/t/p/w92{logo_path}`. Configurar `image.tmdb.org` em `images.remotePatterns` para usar `next/image`.
- Cache (sugestão; o builder pode ajustar): disponibilidade com `revalidate` de 24 h e busca com 1 h.

### Página inicial `/`

- Cabeçalho com o nome do app, o campo de busca (um `<form method="get">` com input `name="q"`) e um link para "Favoritos".
- Sem `q`: uma mensagem curta convidando a buscar. Não faz chamada ao TMDB.
- Com `q`: o Server Component busca a **primeira leva** de resultados e renderiza a lista. O `loading.tsx` mostra um estado de carregamento enquanto isso.
- Cada item mostra cartaz (com um placeholder se não houver), título em pt-BR, ano de lançamento, logos dos serviços de assinatura no BR (com nome no `alt`/`title`) e a estrela de favorito.
- Busca sem resultados disponíveis: "Nenhum filme encontrado em streaming no Brasil para '<q>'."
- Erro do TMDB: mensagem amigável (via `error.tsx` ou tratamento local), sem quebrar a página.

Esboço:

```
┌─────────────────────────────────────────┐
│  🎬 Catálogo   [ Buscar filme… ]  ★ Fav │
├─────────────────────────────────────────┤
│ ┌────┐ Duna: Parte 2 (2024)        ☆   │
│ │ 🖼 │ [Max] [Prime]                    │
│ └────┘                                  │
│ ┌────┐ Duna (2021)                 ★   │
│ │ 🖼 │ [Netflix]                        │
│ └────┘                                  │
│            [ Carregar mais ]            │
├─────────────────────────────────────────┤
│ Dados: TMDB · Disponibilidade: JustWatch│
└─────────────────────────────────────────┘
```

### "Carregar mais"

- A primeira leva vem do Server Component. As seguintes vêm de uma **Server Action** (ex.: `loadMore(q, nextPage)`) chamada por um Client Component, que acrescenta os novos itens à lista já exibida.
- **Regra de uma "leva":** a partir da página `n` do TMDB, buscar páginas seguidas e filtrar, até juntar pelo menos 1 filme disponível ou percorrer no máximo **3 páginas** do TMDB. Isso evita cliques que não trazem nada. A leva devolve os filmes e a próxima página a consultar.
- O botão some quando a próxima página passa de `total_pages` do TMDB. Fica desabilitado, com o texto "Carregando…", durante a chamada.
- O mesmo filme não deve aparecer duas vezes (deduplicar por `id`).
- A primeira leva usa a mesma regra, para não mostrar "nenhum resultado" quando só a página 1 veio vazia.
- Se uma leva (inclusive a primeira) termina sem nenhum filme, mas o TMDB ainda tem páginas, a tela mostra "Nenhum filme em streaming encontrado até agora" e mantém o botão "Carregar mais". A mensagem definitiva "Nenhum filme encontrado em streaming no Brasil para '<q>'" só aparece quando todas as páginas foram percorridas sem resultado.

### Favoritos

- Ficam em `localStorage` numa única chave (ex.: `catalogo:favoritos`), como lista de objetos com um **retrato** do filme no momento em que foi salvo: `id`, `title`, `releaseYear`, `posterPath` e `providers` (`name` e `logoPath`).
- A estrela (Client Component) alterna o estado de favorito e fica sincronizada entre os itens da página e a página `/favoritos`. Também deve funcionar entre abas, via evento `storage`.
- Ler o localStorage sem causar erro de hidratação. Por exemplo, com `useSyncExternalStore` usando snapshot de servidor vazio, ou lendo só depois de montar.
- Página `/favoritos`: renderizada no cliente a partir do localStorage, com o mesmo cartão de filme da busca. Sem favoritos, mostra uma mensagem e um link para a busca. A disponibilidade mostrada é a do momento em que o filme foi salvo, e a página não consulta o TMDB.

### Rodapé

"Dados de filmes: TMDB. Disponibilidade em streaming: JustWatch." O texto inclui o aviso padrão do TMDB ("This product uses the TMDB API but is not endorsed or certified by TMDB.") e o logo ou link do TMDB.

## Decisões tomadas pelo designer (podem ser revistas)

- "Disponível" significa apenas assinatura (`flatrate`) no BR. O usuário aprovou.
- O favorito guarda um retrato com os serviços do momento em que foi salvo, e a página de favoritos não atualiza a disponibilidade.
- No máximo 3 páginas do TMDB por clique em "Carregar mais".
- Canais adicionais (ex.: "… Amazon Channel") e planos com anúncios contam como assinatura. Os logos não são fundidos, só deduplicados por `provider_id`.
- Leva vazia com páginas restantes: mensagem "até agora" e o botão continua visível.
- TypeScript.
- Sem página de detalhes na v1.

## Ambiente de desenvolvimento

- O usuário já tem um Read Access Token do TMDB. O desenvolvimento e a verificação usam a **API real**: dados reais de disponibilidade no BR, o comportamento do cache e a conferência, nas requisições do navegador, de que o token nunca vai para o cliente.
- O usuário coloca o token em `.env.local` (fora do controle de versão). Ele nunca é colado no chat nem gravado em arquivo versionado.
- Testes unitários podem usar respostas de exemplo, para não depender da rede.

## Deixado para o builder

- Estrutura de pastas e nomes de componentes.
- Visual e estilo com Tailwind (layout em lista ou em grade, cores, tema).
- Valores exatos de cache.
- Estratégia de testes (sugestão: testes unitários da lógica de filtragem/leva e da camada de favoritos).
- Versão exata do Next.js (usar a estável atual com `create-next-app`).
