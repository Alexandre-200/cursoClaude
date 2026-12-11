import type { Metadata } from "next";
import { FavoritesList } from "@/components/FavoritesList";

export const metadata: Metadata = { title: "Meus favoritos · Catálogo de filmes" };

export default function FavoritosPage() {
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-bold">Meus favoritos</h2>
      <p className="text-sm text-zinc-500">
        Os serviços mostrados são os do dia em que você marcou o filme.
      </p>
      <FavoritesList />
    </div>
  );
}
