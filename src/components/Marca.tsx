export function Marca({ grande = false }: { grande?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-extrabold tracking-tight text-bosque dark:text-white">
      <img src="/icon.svg" alt="" width={grande ? 44 : 28} height={grande ? 44 : 28} className="rounded-lg" />
      <span className={grande ? "text-2xl" : "text-lg"}>W <span className="font-medium">Reserve</span></span>
    </span>
  );
}
