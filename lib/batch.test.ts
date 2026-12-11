import { describe, expect, it, vi } from "vitest";
import { fetchBatch, type BatchDeps } from "./batch";
import type { Provider, TmdbSearchMovie } from "./types";

const netflix: Provider = { id: 8, name: "Netflix", logoPath: "/n.jpg" };

function movie(id: number): TmdbSearchMovie {
  return { id, title: `Filme ${id}`, release_date: "2020-01-01", poster_path: null };
}

/** Deps falsas: `pages` mapeia página → filmes; `available` lista ids com Netflix. */
function fakeDeps(pages: Record<number, TmdbSearchMovie[]>, totalPages: number, available: number[]) {
  const searchMovies = vi.fn(async (_query: string, page: number) => ({
    results: pages[page] ?? [],
    totalPages,
  }));
  const getProviders = vi.fn(async (id: number) => (available.includes(id) ? [netflix] : []));
  const deps: BatchDeps = { searchMovies, getProviders };
  return { deps, searchMovies, getProviders };
}

describe("fetchBatch", () => {
  it("retorna após 1 página quando ela já tem filme disponível", async () => {
    const { deps, searchMovies } = fakeDeps({ 1: [movie(1)] }, 5, [1]);
    const batch = await fetchBatch("duna", 1, deps);
    expect(batch.movies.map((m) => m.id)).toEqual([1]);
    expect(batch.nextPage).toBe(2);
    expect(searchMovies).toHaveBeenCalledTimes(1);
  });

  it("descarta filmes sem flatrate", async () => {
    const { deps } = fakeDeps({ 1: [movie(1), movie(2)] }, 5, [1]);
    const batch = await fetchBatch("duna", 1, deps);
    expect(batch.movies.map((m) => m.id)).toEqual([1]);
    expect(batch.movies[0].providers).toEqual([netflix]);
  });

  it("pula páginas vazias até achar", async () => {
    const { deps } = fakeDeps({ 1: [movie(1), movie(2)], 2: [movie(5)] }, 10, [5]);
    const batch = await fetchBatch("duna", 1, deps);
    expect(batch.movies.map((m) => m.id)).toEqual([5]);
    expect(batch.nextPage).toBe(3);
  });

  it("para após 3 páginas vazias", async () => {
    const { deps, searchMovies } = fakeDeps({ 1: [movie(1)], 2: [movie(2)], 3: [movie(3)], 4: [movie(4)] }, 10, [4]);
    const batch = await fetchBatch("duna", 1, deps);
    expect(batch.movies).toEqual([]);
    expect(batch.nextPage).toBe(4);
    expect(searchMovies).toHaveBeenCalledTimes(3);
  });

  it("nextPage null na última página", async () => {
    const { deps } = fakeDeps({ 1: [movie(1)] }, 1, [1]);
    const batch = await fetchBatch("duna", 1, deps);
    expect(batch.nextPage).toBeNull();
  });

  it("busca sem resultados", async () => {
    const { deps } = fakeDeps({}, 0, []);
    expect(await fetchBatch("xyz", 1, deps)).toEqual({ movies: [], nextPage: null });
  });

  it("começa da página pedida", async () => {
    const { deps, searchMovies } = fakeDeps({ 4: [movie(40)] }, 10, [40]);
    await fetchBatch("duna", 4, deps);
    expect(searchMovies).toHaveBeenNthCalledWith(1, "duna", 4);
  });

  it("deduplica ids repetidos na mesma leva", async () => {
    const { deps } = fakeDeps({ 1: [movie(1), movie(1)] }, 5, [1]);
    const batch = await fetchBatch("duna", 1, deps);
    expect(batch.movies.map((m) => m.id)).toEqual([1]);
  });

  it("consulta providers em paralelo", async () => {
    const resolvers: Array<(p: Provider[]) => void> = [];
    const getProviders = vi.fn(
      () => new Promise<Provider[]>((resolve) => resolvers.push(resolve)),
    );
    const deps: BatchDeps = {
      searchMovies: async () => ({ results: [movie(1), movie(2), movie(3)], totalPages: 1 }),
      getProviders,
    };
    const pending = fetchBatch("duna", 1, deps);
    await vi.waitFor(() => expect(getProviders).toHaveBeenCalledTimes(3));
    resolvers.forEach((resolve) => resolve([netflix]));
    const batch = await pending;
    expect(batch.movies).toHaveLength(3);
  });

  it("falha em um provider não derruba a leva", async () => {
    const deps: BatchDeps = {
      searchMovies: async () => ({ results: [movie(1), movie(2)], totalPages: 1 }),
      getProviders: async (id: number) => {
        if (id === 1) throw new Error("TMDB 429");
        return [netflix];
      },
    };
    const batch = await fetchBatch("duna", 1, deps);
    expect(batch.movies.map((m) => m.id)).toEqual([2]);
  });
});
