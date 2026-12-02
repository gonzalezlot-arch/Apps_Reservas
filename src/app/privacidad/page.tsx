import Link from "next/link";
import { db } from "@/lib/db";
import { EMPRESA, fechaVersion, PLAZO_CONSULTA, PLAZO_RECLAMO, VERSION_POLITICA } from "@/lib/legal";
import { PaginaLegal } from "@/components/PaginaLegal";

export const dynamic = "force-dynamic";
export const metadata = { title: "Política de tratamiento de datos personales" };

// Política de tratamiento de datos (Ley 1581 de 2012; Decreto 1377 de 2013, art. 13, hoy art. 2.2.2.25.3.1 del Decreto 1074 de 2015).
// Con ?comercio=<slug> muestra al comercio como responsable de los datos de quien reserva en él.
export default async function Privacidad({ searchParams }: { searchParams: Promise<{ comercio?: string }> }) {
  const { comercio: slug } = await searchParams;
  const c = slug
    ? await db.comercio.findFirst({ where: { slug: String(slug).slice(0, 80), activo: true, configurado: true }, select: { nombre: true, slug: true, email: true, telefono: true, direccion: true } })
    : null;
  const q = c ? `?comercio=${encodeURIComponent(c.slug)}` : "";
  return (
    <PaginaLegal titulo="Política de tratamiento de datos personales" slug={c?.slug}
      subtitulo={<>Versión del {fechaVersion(VERSION_POLITICA)} · Ley 1581 de 2012 y Decreto 1377 de 2013 (Decreto 1074 de 2015)</>}>
      <p>
        En {EMPRESA.marca} cuidamos los datos personales de quienes reservan citas y de los comercios que usan la plataforma. Aquí te contamos quién
        es responsable de tus datos, para qué se usan, qué derechos tienes y cómo ejercerlos.
      </p>

      <h2>1. Quién es responsable de tus datos</h2>
      <p>{EMPRESA.marca} es una plataforma de reservas en línea. Según quién seas, el responsable de tus datos cambia:</p>
      <div className="recuadro space-y-2">
        <h3 className="!pt-0">Si reservas una cita</h3>
        {c ? (
          <p>
            El <b>responsable</b> de tus datos es <b>{c.nombre}</b>, el comercio donde reservas
            {c.direccion || c.email || c.telefono ? <> ({[c.direccion, c.email, c.telefono].filter(Boolean).join(" · ")})</> : null}.
          </p>
        ) : (
          <p>El <b>responsable</b> de tus datos es el comercio donde reservas (la barbería, el consultorio, la cancha, etc.). Sus datos de contacto aparecen en su página de reservas.</p>
        )}
        <p>
          <b>{EMPRESA.razonSocial}</b>, NIT {EMPRESA.nit}, dueña de {EMPRESA.marca}, actúa como <b>encargado</b>: procesa tus datos por cuenta del comercio,
          siguiendo sus instrucciones, y no los usa para fines propios.
        </p>
        <h3>Si administras un comercio en {EMPRESA.marca}</h3>
        <p>El <b>responsable</b> de los datos de tu cuenta es <b>{EMPRESA.razonSocial}</b>.</p>
        <p className="text-sm">
          Contacto de {EMPRESA.marca} para datos personales: {EMPRESA.correo} · {EMPRESA.telefono} · {EMPRESA.domicilio} · {EMPRESA.web}
        </p>
      </div>

      <h2>2. Qué datos tratamos</h2>
      <h3>De quien reserva</h3>
      <ul>
        <li>Nombre y apellido, número de celular y, si lo das, correo electrónico.</li>
        <li>La reserva: servicio, profesional o cancha, fecha, hora, estado (confirmada, atendida, cancelada) y el comentario opcional que escribas.</li>
        <li>La fecha y la versión de esta política que aceptaste, como prueba de tu autorización.</li>
      </ul>
      <h3>De los comercios y sus administradores</h3>
      <ul>
        <li>Nombre del comercio, datos de contacto (teléfono, WhatsApp, correo, Instagram, dirección), horarios y servicios.</li>
        <li>Nombre, usuario y correo de los administradores. La contraseña se guarda cifrada y nadie puede leerla.</li>
      </ul>
      <p>
        Usamos solo las cookies necesarias para que la plataforma funcione: la sesión de los administradores y la preferencia de tema claro u oscuro.
        No usamos cookies de publicidad ni de rastreo.
      </p>

      <h2>3. Para qué los usamos</h2>
      <ul>
        <li>Agendar tu cita, mostrársela al comercio y evitar que dos personas tomen el mismo horario.</li>
        <li>Enviarte la confirmación y el recordatorio de la cita, y permitirte verla o cancelarla.</li>
        <li>Que el comercio pueda contactarte por llamada o WhatsApp sobre tu cita (cambios, retrasos o cancelaciones).</li>
        <li>Prevenir el abuso de la plataforma, por ejemplo limitando las reservas repetidas.</li>
        <li>Dar acceso, soporte y avisos del servicio a los comercios y sus administradores.</li>
        <li>Atender tus consultas y reclamos, y cumplir obligaciones legales.</li>
      </ul>
      <p>
        No vendemos ni cedemos tus datos, ni los usamos para publicidad. Si el comercio quisiera enviarte promociones, debe pedirte una autorización aparte.
      </p>

      <h2>4. Datos sensibles y de menores de edad</h2>
      <p>
        Los datos de salud son <b>sensibles</b>. En consultorios médicos, odontológicos y similares, {EMPRESA.marca} solo registra la cita: no pide
        síntomas, motivos de consulta ni diagnósticos, y no estás obligado a dar datos sensibles. Te pedimos no escribirlos en el comentario de la reserva.
        La historia clínica la maneja cada prestador de salud fuera de {EMPRESA.marca}.
      </p>
      <p>
        Si la cita es para un niño, niña o adolescente, debe reservarla su padre, madre o representante legal, con sus propios datos de contacto.
        Los datos del menor se tratan solo para la cita y respetando su interés superior.
      </p>

      <h2>5. Tus derechos</h2>
      <p>Como titular de los datos tienes derecho a (art. 8 de la Ley 1581 de 2012):</p>
      <ul>
        <li>Conocer, actualizar y corregir tus datos personales.</li>
        <li>Pedir prueba de la autorización que diste.</li>
        <li>Saber para qué se han usado tus datos.</li>
        <li>Revocar la autorización y pedir que se borren tus datos, cuando no exista un deber legal o contractual de conservarlos.</li>
        <li>Consultar tus datos de forma gratuita.</li>
        <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC), después de haber hecho tu consulta o reclamo ante el responsable o el encargado.</li>
      </ul>

      <h2>6. Cómo ejercer tus derechos</h2>
      <p>Puedes hacer tu solicitud por cualquiera de estos canales:</p>
      <ul>
        <li>El formulario de <Link href={`/datos${q}`}>solicitudes sobre tus datos</Link>.</li>
        <li>El correo {EMPRESA.correo}.</li>
        <li>Directamente con el comercio donde reservaste, usando su contacto.</li>
      </ul>
      <p>Indica tu nombre, cómo contactarte, el comercio donde reservaste y qué necesitas. Podemos pedirte que confirmes tu identidad antes de entregar o cambiar datos.</p>
      <ul>
        <li><b>Consultas</b> (saber qué datos tenemos): se responden en máximo <b>{PLAZO_CONSULTA} días hábiles</b>. Si no es posible, te avisamos el motivo y la respondemos en máximo 5 días hábiles más.</li>
        <li><b>Reclamos</b> (corregir, actualizar, borrar o revocar): se responden en máximo <b>{PLAZO_RECLAMO} días hábiles</b>, prorrogables hasta 8 días hábiles más avisándote el motivo. Si al reclamo le falta información, te la pedimos dentro de los 5 días siguientes; si no la envías en 2 meses, se entiende que desististe.</li>
      </ul>
      <p>Mientras un reclamo está en trámite, queda registrado como pendiente y tus datos no se usan de forma distinta a la reserva hasta que se resuelva.</p>

      <h2>7. Seguridad</h2>
      <p>
        La conexión es cifrada (HTTPS), las contraseñas se guardan cifradas, cada comercio ve solo sus propias reservas y el enlace de tu reserva usa un código
        secreto. El acceso a los servidores está restringido al personal autorizado de {EMPRESA.razonSocial}.
      </p>

      <h2>8. Dónde se guardan y quién más los procesa</h2>
      <p>
        Los datos se alojan en servidores de Amazon Web Services (AWS) en Estados Unidos, un país que la SIC reconoce con nivel adecuado de protección de datos.
        Los correos se envían desde el servidor de correo de {EMPRESA.razonSocial}. Estos proveedores solo procesan los datos para prestar el servicio y bajo
        deberes de seguridad y confidencialidad.
      </p>

      <h2>9. Por cuánto tiempo</h2>
      <p>
        Conservamos los datos mientras sean necesarios para las finalidades descritas y mientras el comercio use {EMPRESA.marca}. Cuando pides que se borren,
        o cuando el comercio deja la plataforma, los datos se eliminan o se anonimizan, salvo que una ley obligue a conservarlos.
      </p>

      <h2>10. Cambios a esta política</h2>
      <p>
        Esta versión rige desde el {fechaVersion(VERSION_POLITICA)}. Si la cambiamos, publicaremos la nueva versión en esta página. Si el cambio afecta las
        finalidades o el responsable, te pediremos una nueva autorización.
      </p>
      <p className="text-sm text-slate-500">
        Autoridad de protección de datos en Colombia: Superintendencia de Industria y Comercio, <a href="https://www.sic.gov.co" target="_blank" rel="noopener noreferrer">www.sic.gov.co</a>.
      </p>
    </PaginaLegal>
  );
}
