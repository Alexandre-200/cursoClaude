"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";

export function SearchForm() {
  const q = useSearchParams().get("q") ?? "";
  return <SearchFormFields key={q} defaultQuery={q} />;
}

export function SearchFormFields({ defaultQuery }: { defaultQuery: string }) {
  return (
    <Form action="/" className="flex w-full max-w-md gap-2" role="search">
      <input
        type="search"
        name="q"
        defaultValue={defaultQuery}
        placeholder="Buscar filme…"
        aria-label="Nome do filme"
        className="min-w-0 flex-1 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none"
      />
      <button
        type="submit"
        className="rounded-full bg-amber-400 px-4 py-2 font-medium text-zinc-950 hover:bg-amber-300"
      >
        Buscar
      </button>
    </Form>
  );
}
