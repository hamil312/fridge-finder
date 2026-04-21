import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FridgeFinder — Cocina con lo que tienes",
  description:
    "Descubre recetas deliciosas basadas en los ingredientes que tienes en casa. Sin ir al supermercado.",
  keywords: ["recetas", "ingredientes", "cocina", "fridge", "comida"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
