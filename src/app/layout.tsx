import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Leo's Library",
  description: "What Leo is reading, with notes and ratings.",
};

export const viewport: Viewport = { themeColor: "#0d1b1e" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
