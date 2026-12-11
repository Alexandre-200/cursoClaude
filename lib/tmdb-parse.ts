import type { Movie, Provider, TmdbProviderEntry, TmdbSearchMovie } from "./types";

export const TMDB_API_BASE = "https://api.themoviedb.org/3";

export function buildSearchUrl(query: string, page: number): string {
  const params = new URLSearchParams({
    query,
    language: "pt-BR",
    region: "BR",
    include_adult: "false",
    page: String(page),
  });
  return `${TMDB_API_BASE}/search/movie?${params}`;
}

export function normalizeProviders(entries: TmdbProviderEntry[] | undefined): Provider[] {
  if (!entries) return [];
  const seen = new Set<number>();
  return [...entries]
    .sort((a, b) => a.display_priority - b.display_priority)
    .filter((entry) => {
      if (seen.has(entry.provider_id)) return false;
      seen.add(entry.provider_id);
      return true;
    })
    .map((entry) => ({ id: entry.provider_id, name: entry.provider_name, logoPath: entry.logo_path }));
}

export function toMovie(raw: TmdbSearchMovie, providers: Provider[]): Movie {
  const year = raw.release_date?.slice(0, 4);
  return {
    id: raw.id,
    title: raw.title,
    releaseYear: year ? year : null,
    posterPath: raw.poster_path,
    providers,
  };
}
