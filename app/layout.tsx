import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://chrishdx.github.io/familienurlaub-2026/"),
  title: {
    default: "Familienurlaub 2026",
    template: "%s · Familienurlaub 2026",
  },
  description: "Klickbare, familiengerechte Pauschalreise-Angebote für September 2026.",
  icons: {
    icon: "https://chrishdx.github.io/familienurlaub-2026/favicon.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
