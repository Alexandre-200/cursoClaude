import Link from "next/link";
import { Suspense } from "react";
import { SearchForm, SearchFormFields } from "./SearchForm";

export function Header() {
  return (
    <header className="border-b border-zinc-800 bg-zinc-950/80">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-xl font-bold tracking-tight text-zinc-100">
          🎬 Catálogo
        </Link>
        <Suspense fallback={<SearchFormFields defaultQuery="" />}>
          <SearchForm />
        </Suspense>
        <Link href="/favoritos" className="font-medium text-amber-400 hover:text-amber-300">
          ★ Favoritos
        </Link>
      </div>
    </header>
  );
}
