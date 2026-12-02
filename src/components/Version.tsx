import { COMMIT, textoVersion } from "@/lib/version";

export function Version({ className = "" }: { className?: string }) {
  return (
    <p className={`text-center text-xs text-slate-400 ${className}`} title={COMMIT ? `Compilación ${COMMIT}` : undefined}>
      W Reserve · {textoVersion()}
    </p>
  );
}
