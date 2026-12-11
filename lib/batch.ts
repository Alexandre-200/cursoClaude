import { toMovie } from "./tmdb-parse";
import type { Batch, Movie, Provider, TmdbSearchMovie } from "./types";

export const MAX_PAGES_PER_BATCH = 3;

export type BatchDeps = {
  searchMovies: (query: string, page: number) => Promise<{ results: TmdbSearchMovie[]; totalPages: number }>;
  getProviders: (movieId: number) => Promise<Provider[]>;
};

/**
 * Busca uma "leva": percorre páginas do TMDB a partir de `startPage` até achar
 * pelo menos um filme em assinatura no BR ou ler MAX_PAGES_PER_BATCH páginas.
 */
export async function fetchBatch(query: string, startPage: number, deps: BatchDeps): Promise<Batch> {
  const found = new Map<number, Movie>();
  let page = startPage;

  for (let scanned = 1; ; scanned++) {
    const { results, totalPages } = await deps.searchMovies(query, page);
    // Uma falha isolada (ex.: 429) conta como "indisponível" em vez de derrubar a leva toda.
    const providersList = await Promise.all(
      results.map((r) => deps.getProviders(r.id).catch((): Provider[] => [])),
    );

    results.forEach((raw, i) => {
      const providers = providersList[i];
      if (providers.length > 0 && !found.has(raw.id)) {
        found.set(raw.id, toMovie(raw, providers));
      }
    });

    page++;
    const movies = [...found.values()];
    if (page > totalPages) return { movies, nextPage: null };
    if (movies.length > 0 || scanned >= MAX_PAGES_PER_BATCH) return { movies, nextPage: page };
  }
}
