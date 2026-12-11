"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseFavorites, readFavoritesRaw, subscribeFavorites, toggleFavorite } from "./favorites";
import type { Movie } from "./types";

// No servidor (e antes da hidratação) ainda não sabemos o que há no localStorage.
const NOT_LOADED = undefined;
const getServerSnapshot = () => NOT_LOADED;

export function useFavorites(): {
  favorites: Movie[];
  ready: boolean;
  isFavorite: (id: number) => boolean;
  toggle: (movie: Movie) => void;
} {
  // O snapshot é a string crua: estável entre renders enquanto nada muda.
  const raw = useSyncExternalStore<string | null | undefined>(
    subscribeFavorites,
    readFavoritesRaw,
    getServerSnapshot,
  );
  const ready = raw !== NOT_LOADED;
  const favorites = useMemo(() => parseFavorites(raw ?? null), [raw]);
  const ids = useMemo(() => new Set(favorites.map((m) => m.id)), [favorites]);
  const isFavorite = useCallback((id: number) => ids.has(id), [ids]);
  return { favorites, ready, isFavorite, toggle: toggleFavorite };
}
