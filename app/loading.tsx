export default function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <p className="text-zinc-400">Buscando filmes…</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[162px] animate-pulse rounded-xl bg-zinc-900" />
        ))}
      </div>
    </div>
  );
}
