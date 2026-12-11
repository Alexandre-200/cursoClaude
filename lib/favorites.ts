import type { Movie, Provider } from "./types";

export const FAVORITES_KEY = "catalogo:favoritos";
const CHANGE_EVENT = "catalogo:favoritos-change";

function isMovie(value: unknown): value is Movie {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "number" && typeof v.title === "string";
}

function isProvider(value: unknown): value is Provider {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "number" && typeof v.name === "string" && typeof v.logoPath === "string";
}

export function parseFavorites(raw: string | null): Movie[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(isMovie).map((m) => ({
      id: m.id,
      title: m.title,
      releaseYear: typeof m.releaseYear === "string" ? m.releaseYear : null,
      posterPath: typeof m.posterPath === "string" ? m.posterPath : null,
      providers: Array.isArray(m.providers) ? m.providers.filter(isProvider) : [],
    }));
  } catch {
    return [];
  }
}

// Navegadores que bloqueiam armazenamento lançam SecurityError ao acessar localStorage.
export function readFavoritesRaw(): string | null {
  try {
    return localStorage.getItem(FAVORITES_KEY);
  } catch {
    return null;
  }
}

export function toggleFavorite(movie: Movie): void {
  const current = parseFavorites(readFavoritesRaw());
  const exists = current.some((m) => m.id === movie.id);
  const next = exists ? current.filter((m) => m.id !== movie.id) : [movie, ...current];
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeFavorites(callback: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FAVORITES_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}
