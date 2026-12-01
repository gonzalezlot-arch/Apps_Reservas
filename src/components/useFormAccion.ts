"use client";
import { startTransition, useActionState, type FormEvent } from "react";
import type { Estado } from "@/app/acciones";

/**
 * Igual que useActionState, pero envía el formulario sin que React lo limpie,
 * para que si hay un error no se pierdan los datos escritos.
 */
export function useFormAccion(accion: (e: Estado, f: FormData) => Promise<Estado>) {
  const [estado, enviar, pendiente] = useActionState(accion, undefined);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => enviar(datos));
  };
  return { estado, onSubmit, pendiente };
}
