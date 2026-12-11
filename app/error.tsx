"use client";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <h2 className="text-lg font-semibold">Não foi possível buscar os filmes agora.</h2>
      <p className="text-zinc-400">O serviço de dados pode estar fora do ar. Tente de novo em instantes.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-full bg-amber-400 px-4 py-2 font-medium text-zinc-950 hover:bg-amber-300"
      >
        Tentar de novo
      </button>
    </div>
  );
}
