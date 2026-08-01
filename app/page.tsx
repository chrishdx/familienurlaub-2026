import type { Metadata } from "next";
import TravelExplorer from "./TravelExplorer";
import { canonicalHotelName, getOffers } from "../lib/offers";

const siteUrl = "https://chrishdx.github.io/familienurlaub-2026/";

export const metadata: Metadata = {
  title: "Familienurlaub 2026 – 51 Angebote mit Direktflug",
  description:
    "Klickbarer Vergleich für 2 Erwachsene und 2 Kinder: All Inclusive, direkte Strandlage, echte Rutschen, 10–12 Nächte und beide Flüge nonstop.",
  alternates: { canonical: siteUrl },
  openGraph: {
    title: "Familienurlaub 2026 – geprüfte Angebote",
    description:
      "Türkei bevorzugt · 51 Angebote · mit und ohne Transfer · Direktlinks zu TUI, CHECK24 und DERTOUR.",
    url: siteUrl,
    siteName: "Familienurlaub 2026",
    type: "website",
    locale: "de_DE",
    images: [
      {
        url: `${siteUrl}travel-preview.jpg`,
        width: 1200,
        height: 630,
        alt: "Familienurlaub am Mittelmeer mit Strand und Aquapark",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Familienurlaub 2026 – 51 Angebote",
    description: "All Inclusive, Direktflug, Strandlage und echte Rutschen.",
    images: [`${siteUrl}travel-preview.jpg`],
  },
};

export default function Home() {
  const offers = getOffers();
  const uniqueHotels = new Set(offers.map((offer) => canonicalHotelName(offer.hotel))).size;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  return (
    <TravelExplorer
      offers={offers}
      uniqueHotels={uniqueHotels}
      heroImage={`${basePath}/travel-preview.jpg`}
    />
  );
}
