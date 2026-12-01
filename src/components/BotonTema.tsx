"use client";
import { useEffect, useState } from "react";

export function BotonTema({ className = "" }: { className?: string }) {
  const [oscuro, setOscuro] = useState(false);
  useEffect(() => setOscuro(document.documentElement.classList.contains("dark")), []);
  function cambiar() {
    const nuevo = !oscuro;
    document.documentElement.classList.toggle("dark", nuevo);
    document.cookie = `tema=${nuevo ? "oscuro" : "claro"}; path=/; max-age=31536000; samesite=lax`;
    setOscuro(nuevo);
  }
  return (
    <button type="button" onClick={cambiar} title={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"} aria-label={oscuro ? "Modo claro" : "Modo oscuro"} className={`rounded-lg px-1.5 py-1 text-base leading-none hover:bg-slate-100 ${className}`}>
      {oscuro ? "☀" : "☾"}
    </button>
  );
}
