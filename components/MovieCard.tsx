import Image from "next/image";
import type { Movie } from "@/lib/types";
import { FavoriteButton } from "./FavoriteButton";

const POSTER_BASE = "https://image.tmdb.org/t/p/w185";
const LOGO_BASE = "https://image.tmdb.org/t/p/w92";

export function MovieCard({ movie }: { movie: Movie }) {
  return (
    <article className="flex gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
      <div className="relative h-[138px] w-[92px] shrink-0 overflow-hidden rounded-lg bg-zinc-800">
        {movie.posterPath ? (
          <Image
            src={`${POSTER_BASE}${movie.posterPath}`}
            alt={`Cartaz de ${movie.title}`}
            width={92}
            height={138}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-2 text-center text-xs text-zinc-500">
            Sem cartaz
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-zinc-100">{movie.title}</h3>
            {movie.releaseYear && <p className="text-sm text-zinc-400">{movie.releaseYear}</p>}
          </div>
          <FavoriteButton movie={movie} />
        </div>

        {movie.providers.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Disponível em">
            {movie.providers.map((p) => (
              <li key={p.id}>
                <Image
                  src={`${LOGO_BASE}${p.logoPath}`}
                  alt={p.name}
                  title={p.name}
                  width={32}
                  height={32}
                  className="rounded-md"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
