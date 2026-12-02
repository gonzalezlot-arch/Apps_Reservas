"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; texto: string; icono: React.ReactNode };

const COMERCIO: Item[] = [
  { href: "/", texto: "Agenda", icono: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></> },
  { href: "/reservas", texto: "Reservas", icono: <><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></> },
  { href: "/comercio", texto: "Mi comercio", icono: <><path d="M3 9l2-5h14l2 5" /><path d="M4 9v11h16V9" /><path d="M3 9h18" /><path d="M10 20v-6h4v6" /></> },
];
const SUPER: Item[] = [
  { href: "/comercios", texto: "Comercios", icono: <><path d="M3 9l2-5h14l2 5" /><path d="M4 9v11h16V9" /><path d="M3 9h18" /></> },
  { href: "/cuenta", texto: "Mi cuenta", icono: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></> },
];

const activo = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

const Icono = ({ children }: { children: React.ReactNode }) => (
  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export function NavSuperior({ superadmin }: { superadmin: boolean }) {
  const path = usePathname();
  const items = superadmin ? SUPER : COMERCIO;
  return (
    <nav className="hidden gap-1 sm:flex">
      {items.map((i) => {
        const a = activo(path, i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={a ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-sm font-bold ${a ? "bg-white text-bosque dark:bg-fondo dark:text-white" : "text-white/85 hover:bg-white/10"}`}>
            {i.texto}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavInferior({ superadmin }: { superadmin: boolean }) {
  const path = usePathname();
  const items = superadmin ? SUPER : COMERCIO;
  return (
    <nav className={`fixed inset-x-0 bottom-0 z-10 grid border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden ${items.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
      {items.map((i) => {
        const a = activo(path, i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={a ? "page" : undefined}
            className={`relative flex flex-col items-center gap-0.5 py-2 text-xs ${a ? "font-bold text-marca" : "text-slate-500"}`}>
            {a && <span className="absolute inset-x-8 top-0 h-0.5 rounded-full bg-marca" />}
            <Icono>{i.icono}</Icono>
            {i.texto}
          </Link>
        );
      })}
    </nav>
  );
}
