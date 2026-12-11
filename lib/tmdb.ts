import "server-only";
import { cacheLife } from "next/cache";
import { buildSearchUrl, normalizeProviders, TMDB_API_BASE } from "./tmdb-parse";
import type { Provider, TmdbProviderEntry, TmdbSearchMovie, TmdbSearchResponse } from "./types";

const ONE_HOUR = 60 * 60;
const ONE_DAY = 24 * ONE_HOUR;

class TmdbNotFoundError extends Error {}

async function tmdbFetch<T>(url: string): Promise<T> {
  const token = process.env.TMDB_API_TOKEN;
  if (!token) {
    throw new Error("TMDB_API_TOKEN não está definido. Crie o arquivo .env.local (veja .env.example).");
  }
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
  });
  if (res.status === 404) throw new TmdbNotFoundError(`TMDB 404: ${url}`);
  if (!res.ok) throw new Error(`TMDB respondeu ${res.status} para ${url}`);
  return (await res.json()) as T;
}

export async function searchMovies(
  query: string,
  page: number,
): Promise<{ results: TmdbSearchMovie[]; totalPages: number }> {
  "use cache";
  cacheLife({ revalidate: ONE_HOUR, expire: ONE_DAY });

  const data = await tmdbFetch<TmdbSearchResponse>(buildSearchUrl(query, page));
  return { results: data.results, totalPages: data.total_pages };
}

type WatchProvidersResponse = {
  results?: { BR?: { flatrate?: TmdbProviderEntry[] } };
};

export async function getBrFlatrateProviders(movieId: number): Promise<Provider[]> {
  "use cache";
  cacheLife({ revalidate: ONE_DAY, expire: 7 * ONE_DAY });

  try {
    const data = await tmdbFetch<WatchProvidersResponse>(`${TMDB_API_BASE}/movie/${movieId}/watch/providers`);
    return normalizeProviders(data.results?.BR?.flatrate);
  } catch (error) {
    if (error instanceof TmdbNotFoundError) return [];
    throw error;
  }
}
