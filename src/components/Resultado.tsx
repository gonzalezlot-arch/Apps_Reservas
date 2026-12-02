import type { Estado } from "@/app/acciones";

export function Resultado({ estado }: { estado: Estado }) {
  if (!estado) return null;
  return (
    <div className="space-y-1 text-sm">
      {estado.error && <p className="font-medium text-red-600">{estado.error}</p>}
      {estado.ok && <p className="font-medium text-emerald-700">{estado.ok}</p>}
      {estado.aviso && (
        <div className="rounded-lg bg-amber-100 p-3 text-amber-800">
          <p>{estado.aviso}</p>
          {estado.clave && <p className="mt-1 font-mono text-lg font-semibold tracking-wider">{estado.clave}</p>}
        </div>
      )}
    </div>
  );
}
