import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup } from "@testing-library/react";
import { useFavorites } from "./useFavorites";
import type { Movie } from "./types";

const duna: Movie = { id: 1, title: "Duna", releaseYear: "2021", posterPath: null, providers: [] };

function Probe({ name }: { name: string }) {
  const { favorites, isFavorite, toggle } = useFavorites();
  return (
    <div>
      <span data-testid={`${name}-fav`}>{String(isFavorite(1))}</span>
      <span data-testid={`${name}-count`}>{favorites.length}</span>
      <button onClick={() => toggle(duna)}>{`toggle-${name}`}</button>
    </div>
  );
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("useFavorites", () => {
  it("mantém dois componentes sincronizados", () => {
    render(
      <>
        <Probe name="a" />
        <Probe name="b" />
      </>,
    );
    act(() => screen.getByText("toggle-a").click());
    expect(screen.getByTestId("a-fav").textContent).toBe("true");
    expect(screen.getByTestId("b-fav").textContent).toBe("true");
  });

  it("não quebra com valor corrompido no localStorage", () => {
    localStorage.setItem("catalogo:favoritos", "{oops");
    render(<Probe name="a" />);
    expect(screen.getByTestId("a-count").textContent).toBe("0");
  });
});
