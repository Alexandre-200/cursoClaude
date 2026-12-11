"use client";

import { useRef, useState } from "react";
import type { Batch, Movie } from "@/lib/types";
import { MovieCard } from "./MovieCard";

type Props = {
  query: string;
  initial: Batch;
  loadMore: (query: string, page: number) => Promise<Batch>;
};

function mergeUnique(current: Movie[], incoming: Movie[]): Movie[] {
  const seen = new Set(current.map((m) => m.id));
  return [...current, ...incoming.filter((m) => !seen.has(m.id))];
}

export function ResultsList({ query, initial, loadMore }: Props) {
  const [movies, setMovies] = useState(() => mergeUnique([], initial.movies));
  const [nextPage, setNextPage] = useState(initial.nextPage);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // O ref barra o segundo clique antes do re-render desabilitar o botão.
  const inFlight = useRef(false);

  async function handleLoadMore() {
    if (inFlight.current || nextPage === null) return;
    inFlight.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const batch = await loadMore(query, nextPage);
      setMovies((current) => mergeUnique(current, batch.movies));
      setNextPage(batch.nextPage);
    } catch {
      setFailed(true);
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }

  return (
    <section className="flex flex-col gap-4">
      {movies.length === 0 && nextPage === null && (
        <p className="text-zinc-400">{`Nenhum filme encontrado em streaming no Brasil para "${query}".`}</p>
      )}
      {movies.length === 0 && nextPage !== null && (
        <p className="text-zinc-400">Nenhum filme em streaming encontrado até agora.</p>
      )}

      {movies.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {movies.map((movie) => (
            <li key={movie.id}>
              <MovieCard movie={movie} />
            </li>
          ))}
        </ul>
      )}

      {failed && (
        <p role="alert" className="text-center text-red-400">
          Não foi possível carregar mais filmes. Tente de novo.
        </p>
      )}

      {nextPage !== null && (
        <button
          type="button"
          onClick={handleLoadMore}
          disabled={loading}
          className="mx-auto rounded-full bg-amber-400 px-6 py-2 font-medium text-zinc-950 transition hover:bg-amber-300 disabled:cursor-wait disabled:opacity-60"
        >
          {loading ? "Carregando…" : "Carregar mais"}
        </button>
      )}
    </section>
  );
}
