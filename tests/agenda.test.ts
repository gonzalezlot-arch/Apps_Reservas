import { describe, expect, it } from "vitest";
import { aSlug, horariosLibres, numeroWhatsApp, recursosDelServicio, seCruzan } from "../src/lib/agenda";
import { aHora, aMinutos, ahora, diasEntre, fechaLarga, sumarDias } from "../src/lib/fechas";

const abierto = { abierto: true, desde: 9 * 60, hasta: 12 * 60 };

describe("horarios libres", () => {
  it("ofrece horarios cada intervalo dentro del horario, sin pasarse del cierre", () => {
    const l = horariosLibres({ horario: abierto, intervalo: 30, duracion: 60, recursos: [1], ocupados: [] });
    expect(l.map((x) => aHora(x.inicio))).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"]);
  });

  it("no ofrece horarios que se cruzan con una reserva del mismo recurso", () => {
    const l = horariosLibres({ horario: abierto, intervalo: 30, duracion: 60, recursos: [1], ocupados: [{ recursoId: 1, inicio: 600, duracion: 30 }] });
    expect(l.map((x) => aHora(x.inicio))).toEqual(["09:00", "10:30", "11:00"]);
  });

  it("con varios recursos, el horario sigue libre si alguno está desocupado", () => {
    const l = horariosLibres({ horario: abierto, intervalo: 60, duracion: 60, recursos: [1, 2], ocupados: [{ recursoId: 1, inicio: 540, duracion: 60 }] });
    expect(l[0]).toEqual({ inicio: 540, libres: [2] });
    expect(l[1]).toEqual({ inicio: 600, libres: [1, 2] });
  });

  it("respeta el mínimo (hoy no se ofrecen horas pasadas)", () => {
    const l = horariosLibres({ horario: abierto, intervalo: 60, duracion: 60, recursos: [1], ocupados: [], minimo: 10 * 60 + 5 });
    expect(l.map((x) => aHora(x.inicio))).toEqual(["11:00"]);
  });

  it("día cerrado o sin recursos: no hay horarios", () => {
    expect(horariosLibres({ horario: { ...abierto, abierto: false }, intervalo: 30, duracion: 30, recursos: [1], ocupados: [] })).toEqual([]);
    expect(horariosLibres({ horario: abierto, intervalo: 30, duracion: 30, recursos: [], ocupados: [] })).toEqual([]);
  });

  it("funciona hasta medianoche (canchas)", () => {
    const l = horariosLibres({ horario: { abierto: true, desde: 22 * 60, hasta: 24 * 60 }, intervalo: 60, duracion: 60, recursos: [1], ocupados: [] });
    expect(l.map((x) => aHora(x.inicio))).toEqual(["22:00", "23:00"]);
  });

  it("detecta cruces solo cuando hay solapamiento real", () => {
    expect(seCruzan(600, 30, 630, 30)).toBe(false);
    expect(seCruzan(600, 31, 630, 30)).toBe(true);
  });
});

describe("recursos por servicio", () => {
  it("sin servicios asignados hace todos; con asignados solo esos", () => {
    const rs = [{ id: 1, servicios: [] }, { id: 2, servicios: [{ servicioId: 5 }] }];
    expect(recursosDelServicio(rs, 5).map((r) => r.id)).toEqual([1, 2]);
    expect(recursosDelServicio(rs, 6).map((r) => r.id)).toEqual([1]);
  });
});

describe("textos y fechas", () => {
  it("arma el link a partir del nombre", () => {
    expect(aSlug("Barbería El Parche ")).toBe("barberia-el-parche");
    expect(aSlug("¡¡!!")).toBe("comercio");
  });
  it("número de WhatsApp colombiano", () => {
    expect(numeroWhatsApp("300 555 0101")).toBe("573005550101");
    expect(numeroWhatsApp("+57 300 555 0101")).toBe("573005550101");
    expect(numeroWhatsApp("123")).toBeNull();
  });
  it("fechas", () => {
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(diasEntre("2026-12-01", "2026-12-15")).toBe(14);
    expect(fechaLarga("2026-12-01")).toBe("Martes 1 de diciembre");
    expect(aMinutos("24:00")).toBe(1440);
    expect(ahora(new Date("2026-12-02T03:30:00Z"))).toEqual({ fecha: "2026-12-01", minuto: 22 * 60 + 30 });
  });
});
