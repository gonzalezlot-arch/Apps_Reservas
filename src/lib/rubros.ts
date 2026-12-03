// Tipos de comercio. Al configurar un comercio se cargan estos servicios, recursos y horarios
// como punto de partida; el administrador luego los cambia a su medida.

import type { Modo } from "./agenda";

export type Rubro = {
  nombre: string;
  descripcion: string;
  recurso: string; // singular: "Barbero", "Cancha"...
  recursos: string; // plural
  cliente: string; // "Cliente", "Paciente"...
  intervalo: number;
  // Cómo reservan los clientes; si no se indica, por hora
  modo?: Modo;
  horario: { desde: string; hasta: string; dias: number[] };
  nombresRecursos: string[];
  servicios: { nombre: string; duracion: number; precio: number; detalles?: string }[];
};

export const RUBROS: Record<string, Rubro> = {
  barberia: {
    nombre: "Barbería", descripcion: "Cortes, barba y perfilado", recurso: "Barbero", recursos: "Barberos", cliente: "Cliente", intervalo: 15,
    horario: { desde: "09:00", hasta: "20:00", dias: [1, 2, 3, 4, 5, 6] }, nombresRecursos: ["Barbero 1", "Barbero 2"],
    servicios: [{ nombre: "Corte clásico", duracion: 30, precio: 25000 }, { nombre: "Corte + barba", duracion: 45, precio: 35000 }, { nombre: "Arreglo de barba", duracion: 20, precio: 15000 }, { nombre: "Corte niño", duracion: 30, precio: 20000 }],
  },
  peluqueria: {
    nombre: "Peluquería", descripcion: "Corte, color y peinados", recurso: "Estilista", recursos: "Estilistas", cliente: "Cliente", intervalo: 15,
    horario: { desde: "09:00", hasta: "19:00", dias: [1, 2, 3, 4, 5, 6] }, nombresRecursos: ["Estilista 1", "Estilista 2"],
    servicios: [{ nombre: "Corte", duracion: 45, precio: 35000 }, { nombre: "Tinte", duracion: 90, precio: 90000 }, { nombre: "Cepillado", duracion: 30, precio: 25000 }, { nombre: "Mechas", duracion: 120, precio: 150000 }],
  },
  estetica: {
    nombre: "Estética", descripcion: "Faciales, depilación y uñas", recurso: "Profesional", recursos: "Profesionales", cliente: "Cliente", intervalo: 15,
    horario: { desde: "09:00", hasta: "19:00", dias: [1, 2, 3, 4, 5, 6] }, nombresRecursos: ["Cabina 1"],
    servicios: [{ nombre: "Limpieza facial", duracion: 60, precio: 80000 }, { nombre: "Depilación piernas", duracion: 45, precio: 50000 }, { nombre: "Manicure", duracion: 40, precio: 25000 }, { nombre: "Masaje relajante", duracion: 60, precio: 90000 }],
  },
  odontologia: {
    nombre: "Odontología", descripcion: "Consultas y tratamientos", recurso: "Odontólogo", recursos: "Odontólogos", cliente: "Paciente", intervalo: 15,
    horario: { desde: "08:00", hasta: "18:00", dias: [1, 2, 3, 4, 5] }, nombresRecursos: ["Consultorio 1"],
    servicios: [{ nombre: "Valoración", duracion: 30, precio: 50000 }, { nombre: "Limpieza", duracion: 45, precio: 120000 }, { nombre: "Resina", duracion: 45, precio: 150000 }, { nombre: "Blanqueamiento", duracion: 60, precio: 400000 }],
  },
  medico: {
    nombre: "Consultorio médico", descripcion: "Consultas y controles", recurso: "Médico", recursos: "Médicos", cliente: "Paciente", intervalo: 10,
    horario: { desde: "08:00", hasta: "17:00", dias: [1, 2, 3, 4, 5] }, nombresRecursos: ["Médico 1"],
    servicios: [{ nombre: "Consulta general", duracion: 30, precio: 80000 }, { nombre: "Control", duracion: 20, precio: 60000 }, { nombre: "Certificado médico", duracion: 10, precio: 40000 }],
  },
  cancha: {
    nombre: "Canchas de fútbol", descripcion: "Alquiler de canchas por hora", recurso: "Cancha", recursos: "Canchas", cliente: "Responsable", intervalo: 60,
    horario: { desde: "08:00", hasta: "23:00", dias: [0, 1, 2, 3, 4, 5, 6] }, nombresRecursos: ["Cancha 1 (fútbol 5)", "Cancha 2 (fútbol 5)", "Cancha 3 (fútbol 8)"],
    servicios: [{ nombre: "Fútbol 5 · 1 hora", duracion: 60, precio: 100000 }, { nombre: "Fútbol 5 · 2 horas", duracion: 120, precio: 190000 }, { nombre: "Fútbol 8 · 1 hora", duracion: 60, precio: 150000 }],
  },
  audiovisual: {
    nombre: "Audiovisual y eventos", descripcion: "Producciones, fotografía y eventos por fecha", recurso: "Equipo", recursos: "Equipos", cliente: "Cliente", intervalo: 60, modo: "dia",
    horario: { desde: "08:00", hasta: "18:00", dias: [1, 2, 3, 4, 5, 6] }, nombresRecursos: ["Equipo 1"],
    servicios: [
      { nombre: "Grabación y edición reel 1 min", duracion: 120, precio: 450000, detalles: "Incluye grabación en locación, edición, música y una ronda de ajustes. Entrega en 5 días hábiles." },
      { nombre: "Sesión de fotografía", duracion: 180, precio: 600000, detalles: "Hasta 3 horas en una locación. Entrega de 30 fotos editadas." },
      { nombre: "Cubrimiento de evento", duracion: 480, precio: 1500000, detalles: "Fotografía y video durante el evento. Entrega de video resumen y galería." },
    ],
  },
  otro: {
    nombre: "Otro comercio", descripcion: "Lo armas a tu medida", recurso: "Profesional", recursos: "Profesionales", cliente: "Cliente", intervalo: 30,
    horario: { desde: "09:00", hasta: "18:00", dias: [1, 2, 3, 4, 5] }, nombresRecursos: ["Profesional 1"],
    servicios: [{ nombre: "Servicio", duracion: 30, precio: 0 }],
  },
};

export function rubro(tipo: string | null | undefined): Rubro {
  return RUBROS[tipo ?? ""] ?? RUBROS.otro;
}

export const COLORES = ["#00A878", "#E8467C", "#3D7CFF", "#E9A23B", "#8A5CF6", "#0FB5C9", "#E8590C", "#2F9E44"];
export const colorServicio = (i: number) => COLORES[((i % COLORES.length) + COLORES.length) % COLORES.length];
