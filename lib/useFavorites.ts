"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseFavorites, readFavoritesRaw, subscribeFavorites, toggleFavorite } from "./favorites";
import type { Movie } from "./types";

const getServerSnapshot = () => null;

export function useFavorites(): {
  favorites: Movie[];
  isFavorite: (id: number) => boolean;
  toggle: (movie: Movie) => void;
} {
  // O snapshot é a string crua: estável entre renders enquanto nada muda.
  const raw = useSyncExternalStore(subscribeFavorites, readFavoritesRaw, getServerSnapshot);
  const favorites = useMemo(() => parseFavorites(raw), [raw]);
  const ids = useMemo(() => new Set(favorites.map((m) => m.id)), [favorites]);
  const isFavorite = useCallback((id: number) => ids.has(id), [ids]);
  return { favorites, isFavorite, toggle: toggleFavorite };
}
