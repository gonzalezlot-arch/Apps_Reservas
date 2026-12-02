import nodemailer from "nodemailer";

// Configuración SMTP solo por variables de entorno del servidor (nunca en el código).
function transporte() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  return nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass }, connectionTimeout: 15_000, greetingTimeout: 15_000 });
}

export function urlApp() {
  return (process.env.APP_URL || "https://wreserve.gltechsolutions.com").replace(/\/$/, "");
}

export const NOMBRE_APP = process.env.NOMBRE_APP || "W Reserve";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Adjunto = { filename: string; content: string; contentType: string };

async function enviar(para: string, asunto: string, texto: string, cuerpoHtml: string, adjuntos: Adjunto[] = []): Promise<string | null> {
  const t = transporte();
  if (!t) return "el envío de correos no está configurado en el servidor";
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:auto;color:#0b0b0b">
  <div style="background:#0A3B2E;color:#fff;padding:16px 20px;border-radius:12px 12px 0 0;font-size:20px"><b>W</b> Reserve</div>
  <div style="border:1px solid #e3e8e5;border-top:0;padding:20px;border-radius:0 0 12px 12px">${cuerpoHtml}</div></div>`;
  try {
    await t.sendMail({ from: process.env.SMTP_FROM || `${NOMBRE_APP} <${process.env.SMTP_USER}>`, to: para, subject: asunto, text: texto, html, attachments: adjuntos });
    return null;
  } catch (e) {
    console.error("Error enviando correo:", (e as Error).message);
    return "el servidor de correo no respondió o rechazó el envío";
  }
}

/** Clave temporal para un administrador nuevo o que la pidió de nuevo. Devuelve null si salió bien o el motivo del error. */
export async function enviarClaveTemporal(p: { para: string; nombre: string; usuario: string; clave: string; esNueva: boolean; comercio?: string | null }) {
  const url = urlApp();
  const asunto = p.esNueva ? `Tu acceso a ${NOMBRE_APP}${p.comercio ? ` para ${p.comercio}` : ""}` : `Nueva clave temporal de ${NOMBRE_APP}`;
  const intro = p.esNueva
    ? `Se creó tu cuenta para administrar las reservas${p.comercio ? ` de ${p.comercio}` : ""}. Al entrar vas a configurar el tipo de comercio, el nombre, los horarios y los datos de contacto; después recibes el link para que tus clientes reserven.`
    : `Se generó una nueva clave temporal para tu cuenta de ${NOMBRE_APP}.`;
  const texto = `Hola ${p.nombre},\n\n${intro}\n\nDirección: ${url}\nUsuario: ${p.usuario}\nClave temporal: ${p.clave}\n\nAl ingresar te pedirá crear tu propia contraseña.\n\n${NOMBRE_APP}`;
  const html = `<p>Hola ${esc(p.nombre)},</p><p>${esc(intro)}</p>
    <p style="margin:16px 0"><b>Usuario:</b> ${esc(p.usuario)}<br><b>Clave temporal:</b> <span style="font-family:monospace;font-size:18px;background:#f1f5f3;padding:2px 6px;border-radius:4px">${esc(p.clave)}</span></p>
    <p><a href="${url}/login" style="display:inline-block;background:#FF6F61;color:#0A3B2E;font-weight:bold;padding:10px 18px;border-radius:8px;text-decoration:none">Ingresar</a></p>
    <p style="color:#5b6660;font-size:13px">Al ingresar te pedirá crear tu propia contraseña. Si no esperabas este correo, ignóralo.</p>`;
  return enviar(p.para, asunto, texto, html);
}

/** Confirmación al cliente que reservó (solo si dejó correo), con el evento para su calendario. */
export async function enviarConfirmacionReserva(p: { para: string; cliente: string; comercio: string; cuando: string; servicio: string; recurso: string; link: string; ics: string; google: string }) {
  const asunto = `Reserva confirmada en ${p.comercio}`;
  const texto = `Hola ${p.cliente},\n\nTu reserva en ${p.comercio} quedó confirmada.\n\nCuándo: ${p.cuando}\nServicio: ${p.servicio}\nCon: ${p.recurso}\n\nAgregar a Google Calendar: ${p.google}\nAgregar a otro calendario (iPhone, Outlook): abre el archivo adjunto reserva.ics\n\nVer o cancelar: ${p.link}`;
  const boton = (href: string, txt: string, fondo: string, color: string) =>
    `<a href="${esc(href)}" style="display:inline-block;background:${fondo};color:${color};font-weight:bold;padding:10px 16px;border-radius:8px;text-decoration:none;margin:0 6px 8px 0">${txt}</a>`;
  const html = `<p>Hola ${esc(p.cliente)},</p><p>Tu reserva en <b>${esc(p.comercio)}</b> quedó confirmada.</p>
    <p><b>Cuándo:</b> ${esc(p.cuando)}<br><b>Servicio:</b> ${esc(p.servicio)}<br><b>Con:</b> ${esc(p.recurso)}</p>
    <p style="margin:16px 0 4px"><b>Agrégala a tu calendario</b></p>
    <p>${boton(p.google, "Google Calendar", "#0A3B2E", "#ffffff")}${boton(`${p.link}/calendario`, "iPhone u Outlook", "#0A3B2E", "#ffffff")}</p>
    <p style="color:#5b6660;font-size:13px">También puedes abrir el archivo adjunto <b>reserva.ics</b>. Incluye un recordatorio una hora antes.</p>
    <p>${boton(p.link, "Ver o cancelar mi reserva", "#FF6F61", "#0A3B2E")}</p>`;
  return enviar(p.para, asunto, texto, html, [{ filename: "reserva.ics", content: p.ics, contentType: "text/calendar; charset=utf-8; method=PUBLISH" }]);
}

/** Aviso al comercio (y a W Reserve) de una solicitud de un titular de datos. */
export async function enviarAvisoSolicitud(p: { para: string; comercio: string | null; radicado: number; tipo: string; nombre: string; email: string; telefono: string | null; documento: string | null; mensaje: string; vence: string }) {
  const asunto = `Solicitud de datos personales #${p.radicado}${p.comercio ? ` · ${p.comercio}` : ""}`;
  const datos = [`Tipo: ${p.tipo}`, `Nombre: ${p.nombre}`, p.documento ? `Documento: ${p.documento}` : "", `Correo: ${p.email}`, p.telefono ? `Teléfono: ${p.telefono}` : "", `Comercio: ${p.comercio ?? "no indicado"}`].filter(Boolean);
  const texto = `Llegó una solicitud de un titular de datos personales.\n\n${datos.join("\n")}\n\nMensaje:\n${p.mensaje}\n\nPlazo legal para responder: ${p.vence}.\nVéala y márquela como respondida en ${urlApp()}/proteccion-datos`;
  const html = `<p>Llegó una solicitud de un titular de datos personales.</p><p>${datos.map(esc).join("<br>")}</p>
    <p style="white-space:pre-wrap;background:#f1f5f3;padding:10px;border-radius:8px">${esc(p.mensaje)}</p>
    <p><b>Plazo legal para responder: ${esc(p.vence)}</b>. Responde al titular a su correo.</p>
    <p><a href="${urlApp()}/proteccion-datos" style="display:inline-block;background:#FF6F61;color:#0A3B2E;font-weight:bold;padding:10px 18px;border-radius:8px;text-decoration:none">Ver solicitudes</a></p>`;
  return enviar(p.para, asunto, texto, html);
}

/** Acuse de recibo al titular que hizo una solicitud sobre sus datos. */
export async function enviarAcuseSolicitud(p: { para: string; nombre: string; radicado: number; tipo: string; comercio: string | null; vence: string }) {
  const asunto = `Recibimos tu solicitud sobre tus datos personales (#${p.radicado})`;
  const quien = p.comercio ? `${p.comercio} y ${NOMBRE_APP}` : NOMBRE_APP;
  const texto = `Hola ${p.nombre},\n\nRecibimos tu solicitud "${p.tipo}" con el número ${p.radicado}. ${quien} te responderá a este correo a más tardar el ${p.vence}.\n\nSi no hiciste esta solicitud, ignora este mensaje.\n\n${NOMBRE_APP}`;
  const html = `<p>Hola ${esc(p.nombre)},</p><p>Recibimos tu solicitud <b>${esc(p.tipo)}</b> con el número <b>${p.radicado}</b>.</p>
    <p>${esc(quien)} te responderá a este correo a más tardar el <b>${esc(p.vence)}</b>.</p>
    <p style="color:#5b6660;font-size:13px">Si no hiciste esta solicitud, ignora este mensaje.</p>`;
  return enviar(p.para, asunto, texto, html);
}
