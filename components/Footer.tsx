export function Footer() {
  return (
    <footer className="mt-auto border-t border-zinc-800 px-4 py-6 text-center text-sm text-zinc-500">
      <p>Dados de filmes: TMDB. Disponibilidade em streaming: JustWatch.</p>
      <p className="mt-1">
        This product uses the TMDB API but is not endorsed or certified by TMDB.{" "}
        <a
          href="https://www.themoviedb.org"
          target="_blank"
          rel="noreferrer"
          className="text-amber-400 hover:text-amber-300"
        >
          themoviedb.org
        </a>
      </p>
    </footer>
  );
}
