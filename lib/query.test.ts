import { describe, expect, it } from "vitest";
import { normalizeQuery } from "./query";

describe("normalizeQuery", () => {
  it("devolve vazio quando não há busca", () => {
    expect(normalizeQuery(undefined)).toBe("");
  });

  it("trata busca só com espaços como vazia", () => {
    expect(normalizeQuery("   ")).toBe("");
  });

  it("remove espaços das pontas", () => {
    expect(normalizeQuery("  duna ")).toBe("duna");
  });

  it("usa o primeiro valor quando q vem repetido", () => {
    expect(normalizeQuery(["a", "b"])).toBe("a");
  });
});
