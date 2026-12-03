import { requerirComercio } from "@/lib/auth";
import { cargarComercio } from "@/lib/reservas";
import { rubro } from "@/lib/rubros";
import { urlApp } from "@/lib/correo";
import { EditorRecursos, EditorServicios, FormDatos, LinkPublico } from "@/components/MiComercio";

export const metadata = { title: "Mi comercio" };

export default async function MiComercio({ searchParams }: { searchParams: Promise<{ listo?: string }> }) {
  const s = await requerirComercio();
  const c = (await cargarComercio({ id: s.comercioId }))!;
  const { listo } = await searchParams;
  const r = rubro(c.tipo);
  const servicios = c.servicios.map(({ id, nombre, duracion, precio, color, detalles }) => ({ id, nombre, duracion, precio, color, detalles }));
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight">Mi comercio</h1>
      <LinkPublico url={`${urlApp()}/r/${c.slug}`} nuevo={!!listo} nombre={c.nombre} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <FormDatos c={c} horario={c.horarios.map(({ dia, abierto, desde, hasta }) => ({ dia, abierto, desde, hasta }))} base={urlApp().replace(/^https?:\/\//, "")} />
        <div className="space-y-5">
          <EditorServicios servicios={servicios} />
          <EditorRecursos recursos={c.recursos.map((x) => ({ id: x.id, nombre: x.nombre, servicios: x.servicios.map((y) => y.servicioId) }))} servicios={servicios} singular={r.recurso} plural={r.recursos} />
        </div>
      </div>
    </div>
  );
}
