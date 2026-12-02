import Link from "next/link";
import { db } from "@/lib/db";
import { sesionOpcional } from "@/lib/auth";
import { EMPRESA, fechaVersion, PLAZO_CONSULTA, PLAZO_RECLAMO, VERSION_TERMINOS } from "@/lib/legal";
import { PaginaLegal } from "@/components/PaginaLegal";
import { AceptarTerminos } from "@/components/AceptarTerminos";

export const dynamic = "force-dynamic";
export const metadata = { title: "Términos para comercios" };

// Términos y condiciones para comercios, con el contrato de transmisión de datos personales
// (Decreto 1377 de 2013, art. 25, hoy art. 2.2.2.25.5.2 del Decreto 1074 de 2015).
export default async function Terminos() {
  const u = await sesionOpcional();
  const c = u?.rol === "ADMIN" && u.comercioId
    ? await db.comercio.findUnique({ where: { id: u.comercioId }, select: { nombre: true, configurado: true, terminosVersion: true, terminosFecha: true } })
    : null;
  const pendiente = c?.configurado && c.terminosVersion !== VERSION_TERMINOS;
  return (
    <PaginaLegal titulo="Términos para comercios" subtitulo={<>Versión del {fechaVersion(VERSION_TERMINOS)} · Incluye el contrato de transmisión de datos personales</>}>
      {pendiente && (
        <p className="recuadro">
          <b>Acción pendiente:</b> para seguir usando {EMPRESA.marca}, lee estos términos y acéptalos al final de la página.
        </p>
      )}
      {c?.terminosVersion === VERSION_TERMINOS && c.terminosFecha && (
        <p className="recuadro">{c.nombre} aceptó esta versión el {c.terminosFecha.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" })}.</p>
      )}

      <p>
        Estos términos regulan el uso de {EMPRESA.marca} por parte de los comercios (barberías, peluquerías, consultorios, canchas y otros) y sus administradores.
        {EMPRESA.marca} es un servicio de <b>{EMPRESA.razonSocial}</b>, NIT {EMPRESA.nit}, con domicilio en {EMPRESA.domicilio} (en adelante, &quot;{EMPRESA.marca}&quot;).
        Al aceptarlos, la persona que administra la cuenta declara que tiene facultad para obligar al comercio.
      </p>

      <h2>1. El servicio</h2>
      <p>
        {EMPRESA.marca} le da al comercio una agenda en línea y un link público para que sus clientes reserven citas, junto con herramientas para administrar
        horarios, servicios, profesionales o canchas y reservas.
      </p>

      <h2>2. La cuenta del comercio</h2>
      <ul>
        <li>El comercio debe dar información verdadera y mantenerla actualizada.</li>
        <li>Cada administrador cuida su usuario y contraseña, y responde por lo que se haga con ellos.</li>
        <li>El comercio no puede usar {EMPRESA.marca} para actividades ilegales, para enviar mensajes no autorizados ni para registrar datos que no necesita.</li>
        <li>{EMPRESA.marca} puede suspender una cuenta que incumpla estos términos, avisando al comercio cuando sea posible.</li>
      </ul>

      <h2>3. Quién responde por los datos personales</h2>
      <ul>
        <li>
          El <b>comercio es el responsable</b> del tratamiento de los datos de sus clientes (nombre, celular, correo y reservas): decide para qué se usan y
          responde ante ellos y ante la Superintendencia de Industria y Comercio.
        </li>
        <li>{EMPRESA.marca} es el <b>encargado</b>: trata esos datos por cuenta y según las instrucciones del comercio.</li>
        <li>
          Sobre los datos de la cuenta del comercio y de sus administradores, {EMPRESA.marca} es el responsable, según
          su <Link href="/privacidad">Política de tratamiento de datos</Link>.
        </li>
      </ul>

      <h2>4. Deberes del comercio como responsable</h2>
      <ul>
        <li>
          Tener su propia política de tratamiento de datos o adoptar la que {EMPRESA.marca} publica para sus reservas, y darla a conocer a sus clientes.
        </li>
        <li>
          Contar con la autorización de cada cliente. Las reservas hechas desde el link público la piden automáticamente y guardan la fecha y la versión
          aceptada. Cuando el comercio registra una reserva por su cuenta (por teléfono o en persona), debe haber obtenido antes esa autorización y conservar la prueba.
        </li>
        <li>
          Usar los datos solo para gestionar las citas y comunicarse con sus clientes sobre ellas. Para enviar publicidad, debe pedir una autorización aparte.
        </li>
        <li>
          <b>No registrar datos sensibles.</b> En consultorios médicos, odontológicos y similares, no escribir síntomas, motivos de consulta, diagnósticos ni
          tratamientos en las notas de las reservas. {EMPRESA.marca} no es una historia clínica.
        </li>
        <li>
          Atender las consultas de sus clientes en máximo {PLAZO_CONSULTA} días hábiles y sus reclamos en máximo {PLAZO_RECLAMO} días hábiles. Las solicitudes
          que lleguen por {EMPRESA.marca} aparecen en <b>Mi comercio → Datos personales</b>, donde también puede borrar los datos de un cliente.
        </li>
      </ul>

      <h2>5. Contrato de transmisión de datos personales</h2>
      <p>
        Este capítulo es el contrato de transmisión que exige el artículo 2.2.2.25.5.2 del Decreto 1074 de 2015. El comercio (responsable) transmite a {EMPRESA.marca}
        (encargado) los datos de sus clientes para que preste el servicio de agenda y reservas descrito en estos términos. {EMPRESA.marca} se obliga a:
      </p>
      <ol>
        <li>Tratar los datos solo para prestar el servicio, conforme a las instrucciones del comercio, a su política de tratamiento y a la Ley 1581 de 2012.</li>
        <li>No usar los datos para fines propios, no venderlos, no cederlos y no compartirlos con terceros, salvo los proveedores del numeral 5 o por orden de autoridad competente.</li>
        <li>Aplicar medidas de seguridad para evitar su pérdida, adulteración, consulta o uso no autorizado: conexión cifrada, contraseñas cifradas, separación de los datos de cada comercio y acceso restringido a los servidores.</li>
        <li>Guardar confidencialidad sobre los datos, aun después de terminado el servicio, y exigirla a su personal.</li>
        <li>
          Usar como subencargados solo a proveedores necesarios para el servicio (alojamiento en Amazon Web Services, en Estados Unidos, y servidor de correo), con
          deberes de seguridad y confidencialidad equivalentes.
        </li>
        <li>Ayudar al comercio a atender las consultas y reclamos de sus clientes, y reenviarle las que reciba directamente, dentro de los plazos legales.</li>
        <li>Informar al comercio, sin demora, cualquier incidente de seguridad que afecte sus datos, y reportarlo a la Superintendencia de Industria y Comercio cuando corresponda.</li>
        <li>
          Al terminar el servicio, entregar al comercio que lo pida una copia de las reservas, y luego eliminar o anonimizar los datos de sus clientes en un
          plazo de 30 días, salvo que una ley obligue a conservarlos.
        </li>
      </ol>

      <h2>6. Disponibilidad y responsabilidad</h2>
      <ul>
        <li>{EMPRESA.marca} procura que el servicio esté disponible siempre, pero puede tener interrupciones por mantenimiento o fallas de terceros.</li>
        <li>{EMPRESA.marca} no responde por la atención que el comercio presta a sus clientes, ni por las citas que el comercio o sus clientes incumplan.</li>
      </ul>

      <h2>7. Cambios y terminación</h2>
      <ul>
        <li>Si estos términos cambian, {EMPRESA.marca} avisará al comercio dentro de la plataforma y le pedirá aceptar la nueva versión.</li>
        <li>El comercio puede dejar de usar {EMPRESA.marca} en cualquier momento, avisando a {EMPRESA.correo}.</li>
        <li>Estos términos se rigen por las leyes de la República de Colombia.</li>
      </ul>

      <p className="text-sm text-slate-500">Contacto: {EMPRESA.correo} · {EMPRESA.telefono}</p>

      {pendiente && c && <AceptarTerminos comercio={c.nombre} />}
    </PaginaLegal>
  );
}
