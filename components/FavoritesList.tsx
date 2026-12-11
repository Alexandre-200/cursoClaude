"use client";

import Link from "next/link";
import { useFavorites } from "@/lib/useFavorites";
import { MovieCard } from "./MovieCard";

export function FavoritesList() {
  const { favorites, ready } = useFavorites();

  if (!ready) {
    return <p className="text-zinc-500">Carregando favoritos…</p>;
  }

  if (favorites.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-zinc-400">Você ainda não marcou nenhum filme.</p>
        <Link href="/" className="font-medium text-amber-400 hover:text-amber-300">
          Buscar filmes
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {favorites.map((movie) => (
        <li key={movie.id}>
          <MovieCard movie={movie} />
        </li>
      ))}
    </ul>
  );
}
