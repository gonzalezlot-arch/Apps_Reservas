type Contacto = { nombre?: string | null; telefono?: string | null; whatsapp?: string | null; email?: string | null; instagram?: string | null; direccion?: string | null };

export function CamposContacto({ v, sinNombre = false }: { v: Contacto; sinNombre?: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {!sinNombre && <label className="etiqueta sm:col-span-2">Nombre del comercio<input name="nombre" defaultValue={v.nombre ?? ""} maxLength={120} className="campo" required /></label>}
      <label className="etiqueta">Teléfono<input name="telefono" defaultValue={v.telefono ?? ""} inputMode="tel" className="campo" /></label>
      <label className="etiqueta">WhatsApp<input name="whatsapp" defaultValue={v.whatsapp ?? ""} inputMode="tel" placeholder="300 555 0101" className="campo" /></label>
      <label className="etiqueta">Correo<input name="email" type="email" defaultValue={v.email ?? ""} autoCapitalize="none" className="campo" /></label>
      <label className="etiqueta">Instagram<input name="instagram" defaultValue={v.instagram ?? ""} placeholder="@micomercio" className="campo" /></label>
      <label className="etiqueta sm:col-span-2">Dirección<input name="direccion" defaultValue={v.direccion ?? ""} maxLength={200} className="campo" /></label>
    </div>
  );
}
