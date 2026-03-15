import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StalkShip — Ad Research Tool",
  description: "Upload a product image, find similar Facebook ads.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
