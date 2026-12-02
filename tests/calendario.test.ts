import { describe, expect, it } from "vitest";
import { aUtc, icsReserva, linkGoogleCalendar } from "../src/lib/calendario";

const ev = { codigo: "abc123", fecha: "2026-12-31", inicio: 20 * 60 + 30, duracion: 60, titulo: "Corte, barba; y más · Barbería Ñ", descripcion: "Reserva en Barbería Ñ\nCon: Juan", lugar: "Calle 10 # 5-20, Bogotá", url: "https://wreserve.gltechsolutions.com/r/barberia/reserva/abc123" };

describe("calendario", () => {
  it("pasa la hora de Bogotá a UTC, cruzando el día", () => {
    expect(aUtc("2026-12-01", 10 * 60)).toBe("20261201T150000Z");
    expect(aUtc("2026-12-31", 20 * 60 + 30)).toBe("20270101T013000Z");
  });
  it("arma un .ics válido con escapes, recordatorio y líneas de máximo 75 octetos", () => {
    const ics = icsReserva(ev);
    expect(ics).toContain("DTSTART:20270101T013000Z\r\n");
    expect(ics).toContain("DTEND:20270101T023000Z\r\n");
    expect(ics).toContain("SUMMARY:Corte\\, barba\; y más · Barbería Ñ");
    expect(ics).toContain("TRIGGER:-PT1H");
    for (const l of ics.split("\r\n")) expect(Buffer.byteLength(l, "utf8")).toBeLessThanOrEqual(75);
    expect(icsReserva(ev, true)).toContain("STATUS:CANCELLED");
  });
  it("arma el link de Google Calendar", () => {
    const u = new URL(linkGoogleCalendar(ev));
    expect(u.searchParams.get("dates")).toBe("20270101T013000Z/20270101T023000Z");
    expect(u.searchParams.get("location")).toBe(ev.lugar);
  });
});
