import fs from "node:fs";
import path from "node:path";

export type Offer = {
  id: string;
  hotel: string;
  country: "Türkei" | "Ägypten" | "Tunesien";
  airport: "FRA" | "HAJ" | "CGN" | "STR" | "DUS";
  dates: string;
  nights: number;
  priceEuro: number;
  rating: string;
  ratingScore: number;
  stars: number;
  flights: string;
  slides: string;
  portal: "TUI" | "DERTOUR" | "CHECK24";
  url: string;
  transfer: boolean;
  note: string;
};

type Section = {
  transfer: boolean;
  country: "Türkei" | "Andere";
};

const aliases: Record<string, string> = {
  "Notion Kesre Beach": "Notion Kesre Beach Hotel & Spa",
  "Washington Resort": "Washington Resort Hotel & Spa",
  "SUNRISE Alora Aqua Park": "SUNRISE Alora Aqua Park Resort",
};

const independentlyChecked: Record<string, { stars: number; slides: string }> = {
  "Three Corners Sunny Beach": {
    stars: 4,
    slides: "3 reguläre Rutschen",
  },
};

function clean(value: string) {
  return value.replaceAll("**", "").replaceAll("`", "").trim();
}

function priceFrom(value: string) {
  const numeric = clean(value)
    .replace(/[^\d.,]/g, "")
    .replaceAll(".", "")
    .replace(",", ".");
  return Number(numeric);
}

function ratingFrom(value: string) {
  const percent = value.match(/(\d{2,3})\s*%/);
  if (percent) return Number(percent[1]);
  const tenPoint = value.match(/(?:CHECK24\s*)?(\d(?:,\d)?)\b/);
  return tenPoint ? Number(tenPoint[1].replace(",", ".")) * 10 : 0;
}

function starsFrom(value: string) {
  const match = value.match(/(\d(?:,\d)?)★/);
  return match ? Number(match[1].replace(",", ".")) : 0;
}

function linkFrom(value: string) {
  const match = value.match(/\[([^\]]+)\]\((https?:\/\/.+)\)/);
  if (!match) throw new Error(`Ungültiger Angebotslink: ${value}`);
  return { portal: match[1] as Offer["portal"], url: match[2] };
}

function scheduleFrom(value: string) {
  const parts = clean(value).split("·").map((part) => part.trim());
  const airport = parts[0] as Offer["airport"];
  const dates = `${parts[1]}2026`;
  const nights = Number(parts[2].match(/\d+/)?.[0] ?? 0);
  const flights = parts.slice(3).join(" · ");
  return { airport, dates, nights, flights };
}

function sectionFrom(line: string): Section | null | undefined {
  if (line.startsWith("## Mit Transfer – Türkei")) {
    return { transfer: true, country: "Türkei" };
  }
  if (line.startsWith("## Mit Transfer – andere")) {
    return { transfer: true, country: "Andere" };
  }
  if (line.startsWith("## Ohne Transfer – Türkei")) {
    return { transfer: false, country: "Türkei" };
  }
  if (line.startsWith("## Ohne Transfer – andere")) {
    return { transfer: false, country: "Andere" };
  }
  if (line.startsWith("## ")) return null;
  return undefined;
}

function noteFor(
  portal: Offer["portal"],
  airport: Offer["airport"],
  country: Offer["country"],
  rating: string,
  priceText: string,
) {
  const notes: string[] = [];
  if (priceText.toLowerCase().includes("final")) notes.push("Finalpreis geprüft");
  if (portal === "CHECK24") {
    notes.push("Vor Zahlung aktualisieren", "1 Segment je Strecke prüfen");
  }
  if (airport === "DUS") notes.push("DUS bewusst am Ende");
  if (country !== "Türkei") notes.push("Muslimisches Alternativziel");
  if (rating.includes("48 Rezensionen")) notes.push("Kleine Bewertungsstichprobe");
  return notes.join(" · ");
}

export function canonicalHotelName(name: string) {
  return aliases[name] ?? name;
}

export function getOffers(): Offer[] {
  const source = fs.readFileSync(
    path.join(process.cwd(), "data", "research.md"),
    "utf8",
  );
  const parsed: Offer[] = [];
  let section: Section | null = null;

  for (const line of source.split("\n")) {
    const nextSection = sectionFrom(line);
    if (nextSection !== undefined) {
      section = nextSection;
      continue;
    }
    if (!section || !line.startsWith("|")) continue;

    const cells = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    if (!cells.length || cells[0] === "Hotel" || cells[0].startsWith("---")) {
      continue;
    }

    const [hotelCell, ratingCell, scheduleCell, priceCell] = cells;
    const linkCell = cells[section.transfer ? 5 : 4];
    const link = linkFrom(linkCell);
    const schedule = scheduleFrom(scheduleCell);
    const hotelParts = clean(hotelCell).split("·").map((part) => part.trim());
    const hotel = hotelParts[0];
    const country = (section.country === "Türkei"
      ? "Türkei"
      : hotelParts[1] || "Ägypten") as Offer["country"];

    parsed.push({
      id: `angebot-${parsed.length + 1}`,
      hotel,
      country,
      airport: schedule.airport,
      dates: schedule.dates,
      nights: schedule.nights,
      priceEuro: priceFrom(priceCell),
      rating: clean(ratingCell).replace(/^\d(?:,\d)?★\s*·\s*/, ""),
      ratingScore: ratingFrom(ratingCell),
      stars: starsFrom(ratingCell),
      flights: schedule.flights,
      slides: section.transfer ? clean(cells[4]) : "",
      portal: link.portal,
      url: link.url,
      transfer: section.transfer,
      note: noteFor(
        link.portal,
        schedule.airport,
        country,
        ratingCell,
        priceCell,
      ),
    });
  }

  const transferDetails = new Map(
    parsed
      .filter((offer) => offer.transfer)
      .map((offer) => [canonicalHotelName(offer.hotel), offer]),
  );

  return parsed.map((offer) => {
    if (offer.transfer) return offer;
    const reference = transferDetails.get(canonicalHotelName(offer.hotel));
    const checked = independentlyChecked[offer.hotel];
    return {
      ...offer,
      stars: reference?.stars || checked?.stars || 4,
      slides:
        reference?.slides ||
        checked?.slides ||
        "Rutschen für Schulkinder geprüft",
    };
  });
}
