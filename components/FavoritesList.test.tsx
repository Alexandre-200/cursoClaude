import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Movie } from "@/lib/types";
import { FavoritesList } from "./FavoritesList";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: Record<string, unknown>) => <img {...(props as object)} />,
}));

const duna: Movie = { id: 1, title: "Duna", releaseYear: "2021", posterPath: null, providers: [] };
const matrix: Movie = { id: 2, title: "Matrix", releaseYear: "1999", posterPath: null, providers: [] };

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("FavoritesList", () => {
  it("lista favoritos salvos", () => {
    localStorage.setItem("catalogo:favoritos", JSON.stringify([duna, matrix]));
    render(<FavoritesList />);
    expect(screen.getByText("Duna")).toBeTruthy();
    expect(screen.getByText("Matrix")).toBeTruthy();
  });

  it("vazio", () => {
    render(<FavoritesList />);
    expect(screen.getByText("Você ainda não marcou nenhum filme.")).toBeTruthy();
    const link = screen.getByRole("link", { name: "Buscar filmes" });
    expect(link.getAttribute("href")).toBe("/");
  });

  it("remover some da lista", async () => {
    localStorage.setItem("catalogo:favoritos", JSON.stringify([duna, matrix]));
    render(<FavoritesList />);
    const buttons = screen.getAllByRole("button", { name: "Remover dos favoritos" });
    await userEvent.click(buttons[0]);
    expect(screen.queryByText("Duna")).toBeNull();
    expect(screen.getByText("Matrix")).toBeTruthy();
  });

  it("no HTML do servidor não afirma que a lista está vazia", () => {
    const html = renderToString(<FavoritesList />);
    expect(html).not.toContain("Você ainda não marcou nenhum filme.");
  });
});
