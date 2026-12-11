import { beforeEach, describe, expect, it, vi } from "vitest";
import { FAVORITES_KEY, parseFavorites, readFavoritesRaw, subscribeFavorites, toggleFavorite } from "./favorites";
import type { Movie } from "./types";

const duna: Movie = { id: 1, title: "Duna", releaseYear: "2021", posterPath: null, providers: [] };

beforeEach(() => localStorage.clear());

describe("parseFavorites", () => {
  it("devolve vazio para null", () => {
    expect(parseFavorites(null)).toEqual([]);
  });

  it("devolve vazio para JSON inválido", () => {
    expect(parseFavorites("{oops")).toEqual([]);
  });

  it("devolve vazio quando o valor não é uma lista", () => {
    expect(parseFavorites('{"a":1}')).toEqual([]);
  });

  it("descarta itens sem id numérico e título", () => {
    expect(
      parseFavorites('[{"id":1,"title":"Duna","releaseYear":"2021","posterPath":null,"providers":[]},{"foo":1}]'),
    ).toEqual([duna]);
  });
});

describe("toggleFavorite", () => {
  it("adiciona e depois remove", () => {
    toggleFavorite(duna);
    expect(parseFavorites(readFavoritesRaw())).toEqual([duna]);
    toggleFavorite(duna);
    expect(parseFavorites(readFavoritesRaw())).toEqual([]);
  });

  it("grava na chave catalogo:favoritos", () => {
    toggleFavorite(duna);
    expect(FAVORITES_KEY).toBe("catalogo:favoritos");
    expect(localStorage.getItem("catalogo:favoritos")).not.toBeNull();
  });
});

describe("subscribeFavorites", () => {
  it("avisa em mudanças na mesma aba e em outras abas, até cancelar", () => {
    const cb = vi.fn();
    const unsubscribe = subscribeFavorites(cb);
    toggleFavorite(duna);
    expect(cb).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new StorageEvent("storage", { key: FAVORITES_KEY }));
    expect(cb).toHaveBeenCalledTimes(2);
    unsubscribe();
    toggleFavorite(duna);
    expect(cb).toHaveBeenCalledTimes(2);
  });
});
