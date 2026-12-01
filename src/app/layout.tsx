import type { Metadata, Viewport } from "next";
import "./globals.css";
import { cookies } from "next/headers";
import { RegistrarSW } from "@/components/RegistrarSW";

export const metadata: Metadata = {
  title: { default: "W Reserve", template: "%s · W Reserve" },
  description: "W Reserve · Agenda de reservas para barberías, peluquerías, consultorios, canchas y más",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon-32.png", sizes: "32x32" }], apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "W Reserve", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#0A3B2E", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const oscuro = (await cookies()).get("tema")?.value === "oscuro";
  return (
    <html lang="es" className={oscuro ? "dark" : undefined}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
