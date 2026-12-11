import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Batch, Movie } from "@/lib/types";
import { ResultsList } from "./ResultsList";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: Record<string, unknown>) => <img {...(props as object)} />,
}));

function movie(id: number): Movie {
  return { id, title: `Filme ${id}`, releaseYear: "2020", posterPath: null, providers: [] };
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("ResultsList", () => {
  it("mostra a primeira leva", () => {
    render(<ResultsList query="duna" initial={{ movies: [movie(1), movie(2)], nextPage: 2 }} loadMore={vi.fn()} />);
    expect(screen.getByText("Filme 1")).toBeTruthy();
    expect(screen.getByText("Filme 2")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Carregar mais" })).toBeTruthy();
  });

  it("acrescenta a próxima leva", async () => {
    const loadMore = vi.fn(async (): Promise<Batch> => ({ movies: [movie(3)], nextPage: null }));
    render(<ResultsList query="duna" initial={{ movies: [movie(1)], nextPage: 2 }} loadMore={loadMore} />);
    await userEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
    expect(loadMore).toHaveBeenCalledWith("duna", 2);
    await screen.findByText("Filme 3");
    const titles = screen.getAllByRole("heading").map((h) => h.textContent);
    expect(titles).toEqual(["Filme 1", "Filme 3"]);
    expect(screen.queryByRole("button", { name: /Carregar mais|Carregando/ })).toBeNull();
  });

  it("não duplica filmes entre levas", async () => {
    const loadMore = vi.fn(async (): Promise<Batch> => ({ movies: [movie(1), movie(4)], nextPage: 5 }));
    render(<ResultsList query="duna" initial={{ movies: [movie(1)], nextPage: 2 }} loadMore={loadMore} />);
    await userEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
    await screen.findByText("Filme 4");
    expect(screen.getAllByText("Filme 1")).toHaveLength(1);
  });

  it("duplo clique faz uma chamada só", async () => {
    let resolve: (b: Batch) => void = () => {};
    const loadMore = vi.fn(() => new Promise<Batch>((r) => (resolve = r)));
    render(<ResultsList query="duna" initial={{ movies: [movie(1)], nextPage: 2 }} loadMore={loadMore} />);
    const button = screen.getByRole("button", { name: "Carregar mais" });
    await userEvent.dblClick(button);
    expect(loadMore).toHaveBeenCalledTimes(1);
    const pending = screen.getByRole("button", { name: "Carregando…" }) as HTMLButtonElement;
    expect(pending.disabled).toBe(true);
    resolve({ movies: [movie(2)], nextPage: 3 });
    await screen.findByText("Filme 2");
  });

  it("falha mantém lista e botão", async () => {
    const loadMore = vi
      .fn<(q: string, p: number) => Promise<Batch>>()
      .mockRejectedValueOnce(new Error("429"))
      .mockResolvedValueOnce({ movies: [movie(2)], nextPage: null });
    render(<ResultsList query="duna" initial={{ movies: [movie(1)], nextPage: 2 }} loadMore={loadMore} />);
    await userEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
    await screen.findByText("Não foi possível carregar mais filmes. Tente de novo.");
    expect(screen.getByText("Filme 1")).toBeTruthy();
    const button = screen.getByRole("button", { name: "Carregar mais" }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    await userEvent.click(button);
    expect(loadMore).toHaveBeenNthCalledWith(2, "duna", 2);
    await screen.findByText("Filme 2");
  });

  it("vazio até agora", () => {
    render(<ResultsList query="duna" initial={{ movies: [], nextPage: 4 }} loadMore={vi.fn()} />);
    expect(screen.getByText("Nenhum filme em streaming encontrado até agora.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Carregar mais" })).toBeTruthy();
  });

  it("vazio definitivo", () => {
    render(<ResultsList query="xyz" initial={{ movies: [], nextPage: null }} loadMore={vi.fn()} />);
    expect(screen.getByText('Nenhum filme encontrado em streaming no Brasil para "xyz".')).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
