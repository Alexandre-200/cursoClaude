import { ResultsList } from "@/components/ResultsList";
import { fetchBatch } from "@/lib/batch";
import { normalizeQuery } from "@/lib/query";
import { getBrFlatrateProviders, searchMovies } from "@/lib/tmdb";
import { loadMore } from "./actions";

export default async function Home({ searchParams }: PageProps<"/">) {
  const q = normalizeQuery((await searchParams).q);

  if (q === "") {
    return <p className="text-zinc-400">Digite o nome de um filme para ver onde assistir no Brasil.</p>;
  }

  const batch = await fetchBatch(q, 1, { searchMovies, getProviders: getBrFlatrateProviders });

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-lg text-zinc-300">
        Resultados para <span className="font-semibold text-zinc-100">“{q}”</span>
      </h2>
      <ResultsList key={q} query={q} initial={batch} loadMore={loadMore} />
    </div>
  );
}
