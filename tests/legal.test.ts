import { describe, expect, it } from "vitest";
import { digitosTelefono, sumarDiasHabiles } from "../src/lib/legal";

describe("sumarDiasHabiles", () => {
  it("salta sábados y domingos", () => {
    // miércoles 2 de dic de 2026 + 10 hábiles = miércoles 16
    expect(sumarDiasHabiles("2026-12-02", 10)).toBe("2026-12-16");
    // viernes + 1 hábil = lunes
    expect(sumarDiasHabiles("2026-12-04", 1)).toBe("2026-12-07");
    // sábado + 15 hábiles
    expect(sumarDiasHabiles("2026-12-05", 15)).toBe("2026-12-25");
  });
});

describe("digitosTelefono", () => {
  it("normaliza formatos y quita el indicativo 57", () => {
    expect(digitosTelefono("+57 300 123 4567")).toBe("3001234567");
    expect(digitosTelefono("(300) 123-4567")).toBe("3001234567");
    expect(digitosTelefono("6012345678")).toBe("6012345678");
  });
});
