import { describe, expect, it } from "vitest";
import { bloquesSegunModo, libresSegunModo, modoDe } from "../src/lib/agenda";
import { diasDelMes, mesDe, nombreMes, sumarMeses } from "../src/lib/fechas";
import { icsReserva, linkGoogleCalendar } from "../src/lib/calendario";

const dia = { abierto: true, desde: 8 * 60, hasta: 18 * 60 };

describe("reserva por fecha", () => {
  it("ofrece un solo inicio por día: la hora de apertura", () => {
    const l = libresSegunModo("dia", { horario: dia, intervalo: 30, duracion: 120, recursos: [1], ocupados: [] });
    expect(l).toEqual([{ inicio: 480, libres: [1] }]);
  });

  it("una reserva a cualquier hora ocupa al recurso todo el día", () => {
    const l = libresSegunModo("dia", { horario: dia, intervalo: 30, duracion: 120, recursos: [1], ocupados: [{ recursoId: 1, inicio: 17 * 60, duracion: 30 }] });
    expect(l).toEqual([]);
  });

  it("con dos equipos caben dos reservas el mismo día", () => {
    const l = libresSegunModo("dia", { horario: dia, intervalo: 30, duracion: 120, recursos: [1, 2], ocupados: [{ recursoId: 1, inicio: 480, duracion: 120 }] });
    expect(l).toEqual([{ inicio: 480, libres: [2] }]);
  });

  it("un día cerrado o ya iniciado no se ofrece", () => {
    expect(libresSegunModo("dia", { horario: { abierto: false, desde: 0, hasta: 0 }, intervalo: 30, duracion: 60, recursos: [1], ocupados: [] })).toEqual([]);
    expect(libresSegunModo("dia", { horario: dia, intervalo: 30, duracion: 60, recursos: [1], ocupados: [], minimo: 9 * 60 })).toEqual([]);
  });

  it("el modo por hora no cambia", () => {
    const p = { horario: dia, intervalo: 60, duracion: 60, recursos: [1], ocupados: [{ recursoId: 1, inicio: 480, duracion: 60 }] };
    expect(libresSegunModo("hora", p).map((x) => x.inicio)[0]).toBe(540);
    expect(bloquesSegunModo("hora", p.ocupados)).toBe(p.ocupados);
    expect(modoDe("cualquier cosa")).toBe("hora");
  });
});

describe("meses", () => {
  it("arma los días del mes y navega entre meses", () => {
    expect(diasDelMes("2027-02")).toHaveLength(28);
    expect(diasDelMes("2028-02").at(-1)).toBe("2028-02-29");
    expect(sumarMeses("2026-12", 1)).toBe("2027-01");
    expect(sumarMeses("2026-01", -1)).toBe("2025-12");
    expect(mesDe("2026-12-03")).toBe("2026-12");
    expect(nombreMes("2026-12")).toBe("Diciembre 2026");
  });
});

describe("calendario de día completo", () => {
  const ev = { codigo: "abc", fecha: "2026-12-31", inicio: 480, duracion: 120, titulo: "Reel", descripcion: "x", url: "https://x", todoElDia: true };
  it("el .ics usa fechas sin hora y termina el día siguiente", () => {
    const ics = icsReserva(ev);
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
  });
  it("Google Calendar recibe el rango de fechas", () => {
    expect(new URL(linkGoogleCalendar(ev)).searchParams.get("dates")).toBe("20261231/20270101");
  });
});
