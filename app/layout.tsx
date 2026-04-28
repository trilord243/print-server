import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zebra Cloud Print",
  description: "Enviar comandos ZPL a impresoras Zebra vía Zebra Data Services",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
