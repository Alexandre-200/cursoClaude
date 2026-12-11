"use server";

import { fetchBatch } from "@/lib/batch";
import { normalizeQuery } from "@/lib/query";
import { getBrFlatrateProviders, searchMovies } from "@/lib/tmdb";
import type { Batch } from "@/lib/types";

export async function loadMore(query: string, page: number): Promise<Batch> {
  const q = normalizeQuery(query);
  if (q === "" || !Number.isInteger(page) || page < 1) {
    return { movies: [], nextPage: null };
  }
  return fetchBatch(q, page, { searchMovies, getProviders: getBrFlatrateProviders });
}
