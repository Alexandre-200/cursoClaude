import { describe, expect, it } from "vitest";
import { buildSearchUrl, normalizeProviders, toMovie } from "./tmdb-parse";

describe("buildSearchUrl", () => {
  it("monta a URL de busca com região BR e codifica acentos e símbolos", () => {
    const url = new URL(buildSearchUrl("Amélie & Cia?", 2));
    expect(url.origin + url.pathname).toBe("https://api.themoviedb.org/3/search/movie");
    expect(url.searchParams.get("query")).toBe("Amélie & Cia?");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("language")).toBe("pt-BR");
    expect(url.searchParams.get("region")).toBe("BR");
    expect(url.searchParams.get("include_adult")).toBe("false");
  });
});

describe("normalizeProviders", () => {
  it("ordena por display_priority e remove repetidos por provider_id", () => {
    expect(
      normalizeProviders([
        { provider_id: 119, provider_name: "Amazon Prime Video", logo_path: "/p.jpg", display_priority: 2 },
        { provider_id: 8, provider_name: "Netflix", logo_path: "/n.jpg", display_priority: 0 },
        { provider_id: 8, provider_name: "Netflix", logo_path: "/n.jpg", display_priority: 0 },
      ]),
    ).toEqual([
      { id: 8, name: "Netflix", logoPath: "/n.jpg" },
      { id: 119, name: "Amazon Prime Video", logoPath: "/p.jpg" },
    ]);
  });

  it("devolve lista vazia quando não há providers", () => {
    expect(normalizeProviders(undefined)).toEqual([]);
  });
});

describe("toMovie", () => {
  it("converte o filme do TMDB para o formato do app", () => {
    expect(
      toMovie({ id: 1, title: "Duna", release_date: "2021-10-21", poster_path: "/d.jpg" }, []),
    ).toEqual({ id: 1, title: "Duna", releaseYear: "2021", posterPath: "/d.jpg", providers: [] });
  });

  it("usa null para ano quando a data vem vazia ou ausente", () => {
    expect(toMovie({ id: 2, title: "X", release_date: "", poster_path: null }, []).releaseYear).toBeNull();
    expect(toMovie({ id: 3, title: "Y", poster_path: null }, []).releaseYear).toBeNull();
  });
});
