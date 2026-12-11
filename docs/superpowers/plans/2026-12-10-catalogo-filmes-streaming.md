# Catálogo de filmes em streaming no Brasil — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web app de busca de filmes por nome que mostra apenas filmes disponíveis em streaming por assinatura no Brasil, com "Carregar mais" e favoritos no navegador.

**Architecture:** A página `/` é um Server Component que lê `?q=` e busca a primeira leva de resultados no TMDB (search + watch/providers em paralelo, filtrando `BR.flatrate`). As levas seguintes vêm de uma Server Action chamada por um Client Component. Os favoritos ficam em `localStorage`, lidos com `useSyncExternalStore`. O token do TMDB só existe em código de servidor.

**Tech Stack:** Next.js (estável atual, App Router) + React + TypeScript + Tailwind CSS. Testes com Vitest + Testing Library + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-10-catalogo-filmes-streaming-design.md`. Leia o spec junto com este plano.

## Global Constraints

- Interface em português do Brasil. Identificadores de código em inglês.
- Token em `TMDB_API_TOKEN` (`.env.local`, fora do git) e enviado como `Authorization: Bearer <token>`. Nunca em código de cliente, nunca em arquivo versionado.
- Todo acesso de rede ao TMDB fica em `lib/tmdb.ts`, que começa com `import "server-only"`.
- Busca: `GET https://api.themoviedb.org/3/search/movie?query=<q>&language=pt-BR&region=BR&include_adult=false&page=<n>`.
- Disponibilidade: `GET https://api.themoviedb.org/3/movie/{id}/watch/providers`, campo `results.BR.flatrate`. Tudo em `flatrate` conta (canais "… Amazon Channel" e planos com anúncios inclusive). Ordenar por `display_priority` e deduplicar por `provider_id`, sem fusão de variantes.
- Imagens: cartaz `https://image.tmdb.org/t/p/w185{poster_path}`, logo `https://image.tmdb.org/t/p/w92{logo_path}`, via `next/image` com `remotePatterns` para `image.tmdb.org`.
- Cache: providers com `next: { revalidate: 86400 }`, busca com `next: { revalidate: 3600 }`.
- No máximo **3** páginas do TMDB por leva.
- Chave do localStorage: `catalogo:favoritos`.
- Textos fixos:
  - Sem busca: `Digite o nome de um filme para ver onde assistir no Brasil.`
  - Leva vazia com páginas restantes: `Nenhum filme em streaming encontrado até agora.`
  - Fim sem resultados: `Nenhum filme encontrado em streaming no Brasil para "<q>".`
  - Botão: `Carregar mais` / `Carregando…`
  - Falha no "Carregar mais": `Não foi possível carregar mais filmes. Tente de novo.`
  - Favoritos vazios: `Você ainda não marcou nenhum filme.` com link `Buscar filmes` para `/`.
  - Rodapé: `Dados de filmes: TMDB. Disponibilidade em streaming: JustWatch.` + `This product uses the TMDB API but is not endorsed or certified by TMDB.` + link para https://www.themoviedb.org
- Em Next.js 15+, `searchParams` de página é uma `Promise`: use `await`.
- Mensagens de commit terminam com a linha `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **localStorage com valor corrompido ou de outro formato** (JSON inválido, objeto em vez de array): tratar como lista vazia, sem quebrar a página. → teste na Tarefa 3.
2. **Busca só com espaços (`?q=%20%20`) ou `q` repetido (`?q=a&q=b`)**: espaços equivalem a "sem busca" (sem chamada ao TMDB). Com `q` repetido, usar o primeiro. → teste na Tarefa 1.
3. **"Carregar mais" falhando** (TMDB fora do ar ou 429): mostrar a mensagem de falha, manter a lista já exibida e o botão ativo para tentar de novo. → teste na Tarefa 4.
4. **Busca com acentos e símbolos** (`Amélie & Cia?`): corretamente codificada na URL do TMDB. → teste na Tarefa 1.
5. **Duplo clique em "Carregar mais"**: só uma chamada. O botão fica desabilitado enquanto carrega, e filmes repetidos entre levas não aparecem duas vezes. → teste na Tarefa 4.

---

## Estrutura de arquivos

```
app/
  layout.tsx            # html pt-BR, Header, Footer
  page.tsx              # busca (Server Component)
  loading.tsx           # estado de carregamento da busca
  error.tsx             # erro amigável ('use client')
  actions.ts            # Server Action loadMore
  favoritos/page.tsx    # página de favoritos (renderiza FavoritesList)
components/
  Header.tsx            # nome do app + SearchForm + link Favoritos
  SearchForm.tsx        # <form method="get" action="/">
  Footer.tsx            # créditos TMDB/JustWatch
  MovieCard.tsx         # cartão do filme (sem diretiva; usado no server e no client)
  FavoriteButton.tsx    # estrela ('use client')
  ResultsList.tsx       # lista + Carregar mais ('use client')
  FavoritesList.tsx     # lista de favoritos ('use client')
lib/
  types.ts              # Provider, Movie, Batch, tipos crus do TMDB
  query.ts              # normalizeQuery
  tmdb-parse.ts         # funções puras: buildSearchUrl, normalizeProviders, toMovie
  tmdb.ts               # server-only: searchMovies, getBrFlatrateProviders
  batch.ts              # fetchBatch (lógica de leva, deps injetadas)
  favorites.ts          # leitura/escrita/assinatura do localStorage (puro)
  useFavorites.ts       # hook ('use client')
```

Os testes ficam ao lado do código (`*.test.ts` / `*.test.tsx`).

---

### Tarefa 1: Projeto base + funções puras de query e parsing

**Files:**
- Create (scaffold): projeto Next.js na raiz, `vitest.config.mts`, `.env.example`
- Modify: `next.config.ts`, `package.json` (script `test`)
- Create: `lib/types.ts`, `lib/query.ts`, `lib/tmdb-parse.ts`
- Test: `lib/query.test.ts`, `lib/tmdb-parse.test.ts`

**Interfaces:**
- Produces:
  - `type Provider = { id: number; name: string; logoPath: string }`
  - `type Movie = { id: number; title: string; releaseYear: string | null; posterPath: string | null; providers: Provider[] }`
  - `type Batch = { movies: Movie[]; nextPage: number | null }`
  - `type TmdbSearchMovie = { id: number; title: string; release_date?: string; poster_path: string | null }`
  - `type TmdbSearchResponse = { page: number; results: TmdbSearchMovie[]; total_pages: number }`
  - `type TmdbProviderEntry = { provider_id: number; provider_name: string; logo_path: string; display_priority: number }`
  - `normalizeQuery(raw: string | string[] | undefined): string`
  - `buildSearchUrl(query: string, page: number): string`
  - `normalizeProviders(entries: TmdbProviderEntry[] | undefined): Provider[]`
  - `toMovie(raw: TmdbSearchMovie, providers: Provider[]): Movie`

- [ ] **Step 1: Inicializar git e criar o projeto**

```bash
git init
npx create-next-app@latest . --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --turbopack
```
A pasta `docs/` já existe e é aceita pelo create-next-app. Se o comando recusar a pasta, gere em uma pasta temporária e mova o conteúdo para a raiz.
Esperado: `npm run dev` sobe em http://localhost:3000.

- [ ] **Step 2: Configurar testes, imagens e env**

```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom @testing-library/user-event vite-tsconfig-paths
npm install server-only
```
- `vitest.config.mts`: plugins `tsconfigPaths()` e `react()`, `test.environment: "jsdom"`.
- `package.json`: `"test": "vitest run"`.
- `next.config.ts`: `images.remotePatterns: [{ protocol: "https", hostname: "image.tmdb.org", pathname: "/t/p/**" }]`.
- `.env.example`: `TMDB_API_TOKEN=`. Confirme que `.gitignore` ignora `.env*.local` (o padrão do create-next-app ignora `.env*`; mantenha `.env.example` versionado com `!.env.example`).

- [ ] **Step 3: Escrever os testes que falham**

`lib/query.test.ts`:
```ts
expect(normalizeQuery(undefined)).toBe("");
expect(normalizeQuery("   ")).toBe("");
expect(normalizeQuery("  duna ")).toBe("duna");
expect(normalizeQuery(["a", "b"])).toBe("a");
```
`lib/tmdb-parse.test.ts`:
```ts
// buildSearchUrl
const url = new URL(buildSearchUrl("Amélie & Cia?", 2));
expect(url.origin + url.pathname).toBe("https://api.themoviedb.org/3/search/movie");
expect(url.searchParams.get("query")).toBe("Amélie & Cia?");
expect(url.searchParams.get("page")).toBe("2");
expect(url.searchParams.get("language")).toBe("pt-BR");
expect(url.searchParams.get("region")).toBe("BR");
expect(url.searchParams.get("include_adult")).toBe("false");

// normalizeProviders: ordena por display_priority e deduplica por provider_id
expect(normalizeProviders([
  { provider_id: 119, provider_name: "Amazon Prime Video", logo_path: "/p.jpg", display_priority: 2 },
  { provider_id: 8, provider_name: "Netflix", logo_path: "/n.jpg", display_priority: 0 },
  { provider_id: 8, provider_name: "Netflix", logo_path: "/n.jpg", display_priority: 0 },
])).toEqual([
  { id: 8, name: "Netflix", logoPath: "/n.jpg" },
  { id: 119, name: "Amazon Prime Video", logoPath: "/p.jpg" },
]);
expect(normalizeProviders(undefined)).toEqual([]);

// toMovie
expect(toMovie({ id: 1, title: "Duna", release_date: "2021-10-21", poster_path: "/d.jpg" }, []))
  .toEqual({ id: 1, title: "Duna", releaseYear: "2021", posterPath: "/d.jpg", providers: [] });
expect(toMovie({ id: 2, title: "X", release_date: "", poster_path: null }, []).releaseYear).toBeNull();
expect(toMovie({ id: 3, title: "Y", poster_path: null }, []).releaseYear).toBeNull();
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `npm test`
Esperado: FAIL (módulos não existem).

- [ ] **Step 5: Implementar `lib/types.ts`, `lib/query.ts` e `lib/tmdb-parse.ts`** com as assinaturas acima. `buildSearchUrl` usa `URLSearchParams`.

- [ ] **Step 6: Rodar e ver passar**

Run: `npm test`, depois `npm run build`
Esperado: testes PASS e build sem erros.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with test setup and TMDB parsing helpers"
```

---

### Tarefa 2: Cliente TMDB e lógica de leva

**Files:**
- Create: `lib/tmdb.ts`, `lib/batch.ts`
- Test: `lib/batch.test.ts`

**Interfaces:**
- Consumes: `buildSearchUrl`, `normalizeProviders`, `toMovie`, tipos da Tarefa 1.
- Produces:
  - `lib/tmdb.ts` (server-only): `searchMovies(query: string, page: number): Promise<{ results: TmdbSearchMovie[]; totalPages: number }>` e `getBrFlatrateProviders(movieId: number): Promise<Provider[]>`
  - `lib/batch.ts`: `type BatchDeps = { searchMovies: (query: string, page: number) => Promise<{ results: TmdbSearchMovie[]; totalPages: number }>; getProviders: (movieId: number) => Promise<Provider[]> }`, `MAX_PAGES_PER_BATCH = 3` e `fetchBatch(query: string, startPage: number, deps: BatchDeps): Promise<Batch>`
  - `lib/batch.ts` **não** importa `lib/tmdb.ts`, para os testes não carregarem o módulo server-only. Quem chama injeta as dependências.

- [ ] **Step 1: Escrever os testes que falham** (`lib/batch.test.ts`, com deps falsas construídas a partir de um mapa `página → filmes` e `id → providers`)

- `retorna após 1 página quando ela já tem filme disponível`: a página 1 tem o id 1 com Netflix e `totalPages` é 5. Esperado: `movies.map(m => m.id)` é `[1]`, `nextPage` é `2` e `searchMovies` foi chamado 1 vez.
- `descarta filmes sem flatrate`: a página 1 tem os ids 1 (com providers) e 2 (com `[]`). Esperado: só o id 1.
- `pula páginas vazias até achar`: a página 1 só tem filmes sem providers e a página 2 tem o id 5 disponível, com `totalPages` 10. Esperado: `[5]` e `nextPage` `3`.
- `para após 3 páginas vazias`: as páginas 1–3 não têm nada disponível, com `totalPages` 10. Esperado: `movies` é `[]`, `nextPage` é `4` e `searchMovies` foi chamado 3 vezes.
- `nextPage null na última página`: `totalPages` é 1. Esperado: `nextPage` é `null`.
- `busca sem resultados`: `results` é `[]` e `totalPages` é 0. Esperado: `{ movies: [], nextPage: null }`.
- `começa da página pedida`: `fetchBatch(q, 4, deps)` chama primeiro `searchMovies(q, 4)`.
- `deduplica ids repetidos na mesma leva`: o id 1 (disponível) aparece duas vezes na página 1. Esperado: um só filme.
- `consulta providers em paralelo`: todos os `getProviders` de uma página são disparados antes de qualquer um resolver. Verifique com promessas pendentes controladas pelo teste.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- lib/batch.test.ts`
Esperado: FAIL.

- [ ] **Step 3: Implementar `fetchBatch`**

```
page = startPage; scanned = 0; found = Map<id, Movie>
loop:
  { results, totalPages } = await deps.searchMovies(query, page)
  providersList = await Promise.all(results.map(r => deps.getProviders(r.id)))
  para cada (r, p) com p.length > 0 e id ainda não visto: found.set(r.id, toMovie(r, p))
  scanned++; page++
  if page > totalPages: return { movies: [...found.values()], nextPage: null }
  if found.size > 0 || scanned >= MAX_PAGES_PER_BATCH: return { movies, nextPage: page }
```

- [ ] **Step 4: Implementar `lib/tmdb.ts`**

Começa com `import "server-only"`. Tem uma função interna `tmdbFetch<T>(url, revalidate)` com o header `Authorization: Bearer ${process.env.TMDB_API_TOKEN}`, que lança `Error` se o token faltar ou se a resposta não for OK. `getBrFlatrateProviders` devolve `[]` quando a resposta for 404 ou não houver `results.BR` e usa `normalizeProviders(json.results?.BR?.flatrate)`. Os valores de revalidate estão nas Global Constraints.

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test`
Esperado: PASS.

- [ ] **Step 6: Verificar contra a API real** (requer `TMDB_API_TOKEN` em `.env.local`, colocado pelo usuário)

Crie temporariamente `app/api/debug/route.ts` que devolve `fetchBatch("duna", 1, { searchMovies, getProviders: getBrFlatrateProviders })` em JSON, acesse http://localhost:3000/api/debug e confira que vêm filmes com logos BR. **Apague o arquivo** antes do commit.

- [ ] **Step 7: Commit**

```bash
git add lib/
git commit -m "feat: TMDB client and batch logic filtering BR subscription availability"
```

---

### Tarefa 3: Favoritos no localStorage

**Files:**
- Create: `lib/favorites.ts`, `lib/useFavorites.ts`
- Test: `lib/favorites.test.ts`, `lib/useFavorites.test.tsx`

**Interfaces:**
- Consumes: `Movie` (Tarefa 1). O retrato salvo é o próprio `Movie`.
- Produces:
  - `FAVORITES_KEY = "catalogo:favoritos"`
  - `parseFavorites(raw: string | null): Movie[]`: devolve `[]` para `null`, JSON inválido ou valor que não seja array, e descarta itens sem `id` numérico e `title` string.
  - `readFavoritesRaw(): string | null`: `localStorage.getItem(FAVORITES_KEY)`.
  - `toggleFavorite(movie: Movie): void`: adiciona no início ou remove por `id`, grava e dispara `window.dispatchEvent(new Event("catalogo:favoritos-change"))`.
  - `subscribeFavorites(callback: () => void): () => void`: escuta `storage` (outras abas) e `catalogo:favoritos-change` (mesma aba).
  - `useFavorites(): { favorites: Movie[]; isFavorite(id: number): boolean; toggle(movie: Movie): void }`: usa `useSyncExternalStore(subscribeFavorites, readFavoritesRaw, () => null)` e faz `useMemo(() => parseFavorites(raw), [raw])`. O snapshot é a **string crua**, para ficar estável entre renders.

- [ ] **Step 1: Escrever os testes que falham**

`lib/favorites.test.ts` (jsdom, `localStorage.clear()` em `beforeEach`):
```ts
expect(parseFavorites(null)).toEqual([]);
expect(parseFavorites("{oops")).toEqual([]);
expect(parseFavorites('{"a":1}')).toEqual([]);
expect(parseFavorites('[{"id":1,"title":"Duna","releaseYear":"2021","posterPath":null,"providers":[]},{"foo":1}]'))
  .toEqual([{ id: 1, title: "Duna", releaseYear: "2021", posterPath: null, providers: [] }]);

toggleFavorite(duna);           // adiciona
expect(parseFavorites(readFavoritesRaw())).toEqual([duna]);
toggleFavorite(duna);           // remove
expect(parseFavorites(readFavoritesRaw())).toEqual([]);

const cb = vi.fn(); const unsub = subscribeFavorites(cb);
toggleFavorite(duna); expect(cb).toHaveBeenCalledTimes(1);
window.dispatchEvent(new StorageEvent("storage", { key: FAVORITES_KEY })); expect(cb).toHaveBeenCalledTimes(2);
unsub(); toggleFavorite(duna); expect(cb).toHaveBeenCalledTimes(2);
```
`lib/useFavorites.test.tsx`: renderize dois componentes de teste que usam o hook. Depois de `toggle(duna)` em um deles, os dois mostram `isFavorite(1) === true`. Com `localStorage` contendo `"{oops"`, o hook devolve `favorites` igual a `[]` sem lançar erro.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- lib/favorites lib/useFavorites`
Esperado: FAIL.

- [ ] **Step 3: Implementar `lib/favorites.ts` e `lib/useFavorites.ts`** (`"use client"` no hook)

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Esperado: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/
git commit -m "feat: favorites stored in localStorage with cross-tab sync"
```

---

### Tarefa 4: Tela de busca com "Carregar mais"

**Files:**
- Create: `app/actions.ts`, `app/loading.tsx`, `app/error.tsx`, `components/Header.tsx`, `components/SearchForm.tsx`, `components/Footer.tsx`, `components/MovieCard.tsx`, `components/FavoriteButton.tsx`, `components/ResultsList.tsx`
- Modify: `app/layout.tsx`, `app/page.tsx` (substituir o conteúdo do scaffold)
- Test: `components/ResultsList.test.tsx`

**Interfaces:**
- Consumes: `fetchBatch`, `searchMovies` e `getBrFlatrateProviders` (Tarefa 2), `normalizeQuery` (Tarefa 1), `useFavorites` (Tarefa 3).
- Produces:
  - `app/actions.ts` (`"use server"`): `loadMore(query: string, page: number): Promise<Batch>`. Valida `normalizeQuery(query) !== ""` e `Number.isInteger(page) && page >= 1`; se a entrada for inválida, devolve `{ movies: [], nextPage: null }`.
  - `MovieCard({ movie }: { movie: Movie })`: cartaz (`next/image` w185, com placeholder se `posterPath` for nulo), título, ano, logos (`next/image` w92 com `alt` e `title` igual ao nome do serviço) e `<FavoriteButton movie={movie} />`.
  - `FavoriteButton({ movie }: { movie: Movie })`: botão com `aria-pressed`, `aria-label` "Marcar como favorito" ou "Remover dos favoritos", ★/☆.
  - `ResultsList({ query, initial, loadMore }: { query: string; initial: Batch; loadMore: (query: string, page: number) => Promise<Batch> })`
  - `SearchForm({ defaultQuery }: { defaultQuery: string })`

- [ ] **Step 1: Escrever os testes que falham** (`components/ResultsList.test.tsx`, com `loadMore` falso passado por prop e `next/image` mockado como `<img>`)

- `mostra a primeira leva`: `initial` tem 2 filmes e `nextPage` 2. Esperado: os 2 títulos e o botão "Carregar mais".
- `acrescenta a próxima leva`: ao clicar, `loadMore` é chamado com `("duna", 2)`, os novos títulos aparecem depois dos antigos e o botão some se a resposta tiver `nextPage` `null`.
- `não duplica filmes entre levas`: a leva 2 traz um id que já está na tela. Esperado: ele aparece uma vez só.
- `duplo clique faz uma chamada só`: `loadMore` fica pendente, dois cliques chamam uma vez e o botão fica `disabled` com o texto "Carregando…".
- `falha mantém lista e botão`: `loadMore` rejeita. Esperado: o texto de falha das Global Constraints aparece, os títulos antigos continuam e o botão fica ativo. Um novo clique chama de novo com a mesma página.
- `vazio até agora`: `initial` é `{ movies: [], nextPage: 4 }`. Esperado: "Nenhum filme em streaming encontrado até agora." e o botão visível.
- `vazio definitivo`: `initial` é `{ movies: [], nextPage: null }` com query "xyz". Esperado: `Nenhum filme encontrado em streaming no Brasil para "xyz".` e nenhum botão.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- components/ResultsList`
Esperado: FAIL.

- [ ] **Step 3: Implementar componentes, action e páginas**

- `app/page.tsx`: `const q = normalizeQuery((await searchParams).q)`. Sem `q`, mostra o texto "sem busca" e **não** chama o TMDB. Com `q`, chama `await fetchBatch(q, 1, deps reais)` e renderiza `<ResultsList key={q} query={q} initial={batch} loadMore={loadMore} />`.
- `ResultsList`: guarda `movies` e `nextPage` em estado e chama via `useTransition` ou com flag de pendente. Para o duplo clique, use também um `ref`, porque o estado só atualiza no próximo render. Deduplica por `id` e controla a mensagem de erro.
- `app/layout.tsx`: `<html lang="pt-BR">`, título "Catálogo de filmes", `Header` e `Footer`.
- `app/loading.tsx`: "Buscando filmes…" com skeleton simples. `app/error.tsx`: mensagem amigável e botão "Tentar de novo" (`reset`).
- Visual com Tailwind fica a critério do implementador. Siga o esboço do spec.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test` e `npm run build`
Esperado: PASS e build sem erros.

- [ ] **Step 5: Verificar no navegador com a API real**

Run: `npm run dev` e abra http://localhost:3000/?q=duna
Esperado: lista com cartazes e logos, e "Carregar mais" funcionando. Com `?q=%20%20`, aparece o texto "sem busca". A estrela alterna e continua marcada após recarregar a página. Não há aviso de hidratação no console.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: search page with server-side first batch and load more"
```

---

### Tarefa 5: Página de favoritos e verificação final

**Files:**
- Create: `app/favoritos/page.tsx`, `components/FavoritesList.tsx`
- Test: `components/FavoritesList.test.tsx`

**Interfaces:**
- Consumes: `useFavorites` (Tarefa 3) e `MovieCard` (Tarefa 4).
- Produces: `FavoritesList()` (`"use client"`), sem props.

- [ ] **Step 1: Escrever os testes que falham**

- `lista favoritos salvos`: com `localStorage` contendo 2 filmes, os 2 títulos aparecem.
- `vazio`: aparece "Você ainda não marcou nenhum filme." e um link "Buscar filmes" com `href="/"`.
- `remover some da lista`: clicar na estrela de um filme o remove da tela.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- components/FavoritesList`
Esperado: FAIL.

- [ ] **Step 3: Implementar** `FavoritesList`. `app/favoritos/page.tsx` é um Server Component com título "Meus favoritos" que renderiza `<FavoritesList />`. A página não chama o TMDB.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Esperado: PASS.

- [ ] **Step 5: Verificação final**

1. Rode `npm run build` e confirme que o token não aparece no bundle do cliente:
   `grep -r "$(grep TMDB_API_TOKEN .env.local | cut -d= -f2)" .next/static` não deve achar nada.
2. Em `npm run dev`, abra o DevTools → Network ao buscar e ao clicar em "Carregar mais". Nenhuma requisição do navegador pode ir para `api.themoviedb.org`.
3. Marque um favorito em uma aba e abra `/favoritos` em outra: ele aparece. Desmarque lá e ele some na primeira aba.
4. Coloque `localStorage.setItem("catalogo:favoritos", "{oops")` no console e recarregue `/favoritos`: a lista aparece vazia, sem erro.
5. O rodapé aparece nas duas páginas.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: favorites page"
```
