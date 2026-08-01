import check24AndHolidayCheck from "../data/check24-holidaycheck-fresh.json";
import dertourCurated from "../data/dertour-curated.json";
import dertourFresh from "../data/dertour-fresh.json";
import manualHolidayCheck from "../data/manual-holidaycheck-fresh.json";
import tuiFresh from "../data/tui-fresh.json";

export type Offer = {
  id: string;
  hotel: string;
  country: string;
  airport: "FRA" | "HAJ" | "CGN" | "STR" | "DUS";
  dates: string;
  nights: number;
  priceEuro: number;
  rating: string;
  ratingScore: number;
  stars: number;
  flights: string;
  slides: string;
  slideCount?: number | null;
  portal: string;
  url: string;
  transfer: boolean;
  note: string;
  organizer?: string;
  flightNumbers?: string;
  priceStatus?: string;
  familyReview?: string;
  visualCheck?: string;
};

type ImportedOffer = Omit<Offer, "id">;

type DertourResearch = {
  researchedAt: string;
  withTransfer: ImportedOffer[];
  withoutTransfer: ImportedOffer[];
};

const aliases: Record<string, string> = {
  "Aqua Fantasy": "Aqua Fantasy Aquapark Hotel & Spa",
  "Club Kastalia": "Club Kastalia Holiday Village",
  "Club Kastalia Holiday Village": "Club Kastalia Holiday Village",
  "Lonicera Resort": "Lonicera Resort & Spa",
  "Lonicera Resort & Spa Hotel": "Lonicera Resort & Spa",
  "Mukarnas Resort & Spa": "Mukarnas Spa Resort",
  "Saphir Hotel & Villas": "Saphir Hotel & Villas",
  "SUNRISE Royal Makadi": "SUNRISE Royal Makadi Resort",
};

const airportOrder: Record<Offer["airport"], number> = {
  FRA: 0,
  HAJ: 1,
  CGN: 2,
  STR: 3,
  DUS: 4,
};

function hasForbiddenEndpoint(dates: string) {
  const compact = dates.replaceAll(" ", "");
  const match = compact.match(/^(\d{2})(?:\.(\d{2}))?\.?–(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!match) return true;
  const startDay = Number(match[1]);
  const startMonth = Number(match[2] || match[4]);
  const endDay = Number(match[3]);
  const endMonth = Number(match[4]);
  const forbidden = new Set([7, 8, 9]);
  return (
    (startMonth === 9 && forbidden.has(startDay)) ||
    (endMonth === 9 && forbidden.has(endDay))
  );
}

function isKnownHardExclusion(offer: ImportedOffer) {
  if (offer.hotel === "Club Hotel Turan Prince World") return true;
  return offer.note.includes("Ankunft in Antalya am 07.09");
}

function isEligible(offer: ImportedOffer) {
  return (
    offer.stars >= 5 &&
    offer.ratingScore >= 80 &&
    offer.nights >= 6 &&
    offer.nights <= 10 &&
    offer.priceEuro <= 3800 &&
    !hasForbiddenEndpoint(offer.dates) &&
    !isKnownHardExclusion(offer)
  );
}

export function canonicalHotelName(name: string) {
  return aliases[name] ?? name;
}

function isBetterOffer(candidate: ImportedOffer, current: ImportedOffer) {
  if (candidate.priceEuro !== current.priceEuro) {
    return candidate.priceEuro < current.priceEuro;
  }
  if (candidate.nights !== current.nights) return candidate.nights > current.nights;
  if (candidate.ratingScore !== current.ratingScore) {
    return candidate.ratingScore > current.ratingScore;
  }
  return airportOrder[candidate.airport] < airportOrder[current.airport];
}

export function getOffers(): Offer[] {
  const dertour = dertourFresh as DertourResearch;
  const imported = [
    ...(check24AndHolidayCheck as ImportedOffer[]),
    ...(dertourCurated as ImportedOffer[]),
    ...dertour.withTransfer,
    ...dertour.withoutTransfer,
    ...(manualHolidayCheck as ImportedOffer[]),
    ...(tuiFresh as ImportedOffer[]),
  ].filter(isEligible);

  const cheapestByHotelAndTransfer = new Map<string, ImportedOffer>();
  for (const offer of imported) {
    const key = `${canonicalHotelName(offer.hotel)}::${offer.transfer ? "transfer" : "self"}`;
    const current = cheapestByHotelAndTransfer.get(key);
    if (!current || isBetterOffer(offer, current)) {
      cheapestByHotelAndTransfer.set(key, offer);
    }
  }

  return [...cheapestByHotelAndTransfer.values()].map((offer, index) => ({
    ...offer,
    id: `angebot-${index + 1}`,
  }));
}
