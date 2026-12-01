export function Marca({ grande = false }: { grande?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-extrabold tracking-tight text-marca-oscuro">
      <img src="/icon.svg" alt="" width={grande ? 44 : 28} height={grande ? 44 : 28} className="rounded-lg" />
      <span className={grande ? "text-2xl" : "text-lg"}>Reservas</span>
    </span>
  );
}
