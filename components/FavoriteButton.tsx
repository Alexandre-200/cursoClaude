"use client";

import { useFavorites } from "@/lib/useFavorites";
import type { Movie } from "@/lib/types";

export function FavoriteButton({ movie }: { movie: Movie }) {
  const { isFavorite, toggle } = useFavorites();
  const active = isFavorite(movie.id);
  return (
    <button
      type="button"
      onClick={() => toggle(movie)}
      aria-pressed={active}
      aria-label={active ? "Remover dos favoritos" : "Marcar como favorito"}
      title={active ? "Remover dos favoritos" : "Marcar como favorito"}
      className={`text-2xl leading-none transition-transform hover:scale-110 ${
        active ? "text-amber-400" : "text-zinc-500 hover:text-amber-300"
      }`}
    >
      {active ? "★" : "☆"}
    </button>
  );
}
