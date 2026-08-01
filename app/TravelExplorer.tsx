"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { Offer } from "../lib/offers";

type TransferFilter = "all" | "with" | "without";
type SortKey = "recommendation" | "rating" | "price" | "nights" | "airport";
type FlightTimeFilter = "all" | "early" | "late" | "ideal";

const PAGE_URL = "https://chrishdx.github.io/familienurlaub-2026/";
const REPOSITORY_URL = "https://github.com/chrishdx/familienurlaub-2026";
const airports = ["Alle", "FRA", "HAJ", "CGN", "STR", "DUS"] as const;
const airportOrder: Record<string, number> = {
  FRA: 0,
  HAJ: 1,
  CGN: 2,
  STR: 3,
  DUS: 4,
};
const countryOrder: Record<string, number> = {
  Türkei: 0,
  Ägypten: 1,
  Tunesien: 2,
};

const checkedPortals = [
  "TUI",
  "l’tur",
  "CHECK24",
  "HolidayCheck",
  "DERTOUR",
  "ITS",
  "Meiers Weltreisen",
  "weg.de",
  "ab-in-den-urlaub",
  "sonnenklar.TV",
  "alltours",
  "Lidl Reisen",
];

const topPicks = [
  {
    hotel: "AQI Pegasos Resort",
    label: "Top-Bewertung",
    reason: "8 Nächte, 95 % und Aquapark mit 8 Rutschen",
  },
  {
    hotel: "TUI KIDS CLUB Felicia Village",
    label: "Starke Familienwahl",
    reason: "9 Nächte, 94 % und Kinderfreundlichkeit 4,8/5",
  },
  {
    hotel: "Splashworld Ali Bey Club",
    label: "Rutschen-Favorit",
    reason: "93 % und großer Wasserpark mit 25 Rutschen",
  },
  {
    hotel: "Akassia Swiss Resort",
    label: "FRA & 10 Nächte",
    reason: "FRA, 10 Nächte, 88 % und 20 Rutschen",
  },
];

function currency(value: number) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: value % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
}

function whatsappHref(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function starsLabel(stars: number) {
  return `${stars.toLocaleString("de-DE", { maximumFractionDigits: 1 })}★`;
}

function slideCountFrom(offer: Offer) {
  if (offer.slideCount === null) return 0;
  if (typeof offer.slideCount === "number") return offer.slideCount;
  const value = offer.slides;
  const plusMatch = value.match(/(\d+)\s*\+\s*(\d+)(?:\s*\+\s*(\d+))?/);
  if (plusMatch) {
    return plusMatch.slice(1).reduce((sum, part) => sum + Number(part || 0), 0);
  }
  const numbers = [...value.matchAll(/\d+/g)].map((match) => Number(match[0]));
  return numbers.length ? Math.max(...numbers) : 0;
}

function firstTimeInMinutes(value: string) {
  const match = value.match(/(\d{2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function matchesFlightTime(offer: Offer, filter: FlightTimeFilter) {
  if (filter === "all") return true;
  const labelledOutbound = offer.flights.match(/Hin:?\s*(\d{2}:\d{2})/i)?.[1];
  const labelledInbound = offer.flights.match(/Rück:?\s*(\d{2}:\d{2})/i)?.[1];
  const [outbound, inbound] = offer.flights.split("/");
  const outboundDeparture = firstTimeInMinutes(labelledOutbound || outbound || "");
  const inboundDeparture = firstTimeInMinutes(labelledInbound || inbound || "");
  const early = outboundDeparture !== null && outboundDeparture <= 9 * 60;
  const late = inboundDeparture !== null && inboundDeparture >= 18 * 60;
  if (filter === "early") return early;
  if (filter === "late") return late;
  return early && late;
}

function compareOffers(sort: SortKey) {
  return (a: Offer, b: Offer) => {
    const countryDifference =
      (countryOrder[a.country] ?? 99) - (countryOrder[b.country] ?? 99);
    if (countryDifference) return countryDifference;

    const dusDifference = Number(a.airport === "DUS") - Number(b.airport === "DUS");
    if (dusDifference) return dusDifference;

    if (sort === "price") return a.priceEuro - b.priceEuro;
    if (sort === "nights") return b.nights - a.nights || b.ratingScore - a.ratingScore;
    if (sort === "airport") {
      return (
        airportOrder[a.airport] - airportOrder[b.airport] ||
        b.ratingScore - a.ratingScore
      );
    }
    if (sort === "rating") {
      return (
        b.ratingScore - a.ratingScore ||
        airportOrder[a.airport] - airportOrder[b.airport]
      );
    }
    return (
      airportOrder[a.airport] - airportOrder[b.airport] ||
      b.ratingScore - a.ratingScore ||
      b.nights - a.nights ||
      b.priceEuro - a.priceEuro
    );
  };
}

function OfferCard({ offer, rank }: { offer: Offer; rank: number }) {
  const shareText = [
    `Familienurlaub 2026: ${offer.hotel}`,
    `${offer.country} · ${offer.airport} · ${offer.dates} · ${offer.nights} Nächte`,
    `${currency(offer.priceEuro)} gesamt · ${offer.transfer ? "mit" : "ohne"} Transfer`,
    `${starsLabel(offer.stars)} · Bewertung ${offer.rating}`,
    offer.organizer ? `Veranstalter: ${offer.organizer}` : "",
    `Nonstop: ${offer.flights}`,
    `Rutschen: ${offer.slides}`,
    offer.priceStatus ? `Preisprüfung: ${offer.priceStatus}` : "",
    offer.familyReview ? `Familien-Check: ${offer.familyReview}` : "",
    offer.visualCheck ? `Bild-/Anlagen-Check: ${offer.visualCheck}` : "",
    `Angebot: ${offer.url}`,
  ].filter(Boolean).join("\n");

  return (
    <article className={`offer-card ${offer.airport === "DUS" ? "offer-card--dus" : ""}`}>
      <div className="offer-card__topline">
        <span className="rank">#{rank}</span>
        <span className={`country country--${offer.country.toLowerCase()}`}>
          {offer.country}
        </span>
        <span className="transfer-badge">
          {offer.transfer ? "Transfer inklusive" : "Ohne Transfer"}
        </span>
        <span className="portal-badge">{offer.portal}</span>
      </div>

      <div className="offer-card__heading">
        <div>
          <h3>{offer.hotel}</h3>
          <p className="rating-line">
            <span>{starsLabel(offer.stars)}</span>
            <span className="rating-score">{offer.rating}</span>
          </p>
        </div>
        <div className="price-block">
          <strong>{currency(offer.priceEuro)}</strong>
          <span>gesamt für 4</span>
        </div>
      </div>

      <dl className="facts">
        <div>
          <dt>Reise</dt>
          <dd>
            {offer.dates} · <strong>{offer.nights} Nächte</strong>
          </dd>
        </div>
        <div>
          <dt>Flughafen</dt>
          <dd>
            <span className={`airport airport--${offer.airport.toLowerCase()}`}>
              {offer.airport}
            </span>
            {offer.airport === "DUS" && <small>DUS bewusst zuletzt</small>}
          </dd>
        </div>
        {offer.organizer && (
          <div className="facts__wide">
            <dt>Portal & Veranstalter</dt>
            <dd>{offer.portal} · {offer.organizer}</dd>
          </div>
        )}
        <div className="facts__wide">
          <dt>Direktflüge</dt>
          <dd>
            {offer.flights}
            {offer.flightNumbers && <small>{offer.flightNumbers}</small>}
          </dd>
        </div>
        <div className="facts__wide">
          <dt>Rutschen</dt>
          <dd>{offer.slides}</dd>
        </div>
      </dl>

      <div className="criteria-row" aria-label="Erfüllte Kriterien">
        <span>All Inclusive</span>
        <span>Direkte Strandlage</span>
        <span>Hin & zurück nonstop</span>
      </div>

      {(offer.priceStatus || offer.familyReview || offer.visualCheck) && (
        <div className="checks">
          {offer.priceStatus && <p><strong>Preisprüfung:</strong> {offer.priceStatus}</p>}
          {offer.familyReview && <p><strong>Familienbewertungen:</strong> {offer.familyReview}</p>}
          {offer.visualCheck && <p><strong>Bild-/Anlagencheck:</strong> {offer.visualCheck}</p>}
        </div>
      )}

      {offer.note && <p className="offer-note">{offer.note}</p>}

      <div className="offer-actions">
        <a className="primary-button" href={offer.url} target="_blank" rel="noreferrer">
          Bei {offer.portal} öffnen
        </a>
        <a
          className="whatsapp-button whatsapp-button--small"
          href={whatsappHref(shareText)}
          target="_blank"
          rel="noreferrer"
          aria-label={`${offer.hotel} per WhatsApp teilen`}
        >
          WhatsApp
        </a>
      </div>
    </article>
  );
}

function ResultSection({
  title,
  description,
  offers,
  offset = 0,
}: {
  title: string;
  description: string;
  offers: Offer[];
  offset?: number;
}) {
  if (!offers.length) return null;
  return (
    <section className="result-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{offers.length} Treffer</p>
          <h2>{title}</h2>
        </div>
        <p>{description}</p>
      </div>
      <div className="offers-grid">
        {offers.map((offer, index) => (
          <OfferCard key={offer.id} offer={offer} rank={offset + index + 1} />
        ))}
      </div>
    </section>
  );
}

export default function TravelExplorer({
  offers,
  heroImage,
  uniqueHotels,
}: {
  offers: Offer[];
  heroImage: string;
  uniqueHotels: number;
}) {
  const [transfer, setTransfer] = useState<TransferFilter>("all");
  const [airport, setAirport] = useState<(typeof airports)[number]>("Alle");
  const [country, setCountry] = useState("Alle");
  const [duration, setDuration] = useState<number | "all">("all");
  const [minimumRating, setMinimumRating] = useState(0);
  const [maximumPrice, setMaximumPrice] = useState(3800);
  const [minimumSlides, setMinimumSlides] = useState(0);
  const [portal, setPortal] = useState("Alle");
  const [organizer, setOrganizer] = useState("Alle");
  const [flightTime, setFlightTime] = useState<FlightTimeFilter>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("rating");
  const [copyStatus, setCopyStatus] = useState("Link kopieren");

  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("de");
    return offers
      .filter((offer) => {
        if (transfer === "with" && !offer.transfer) return false;
        if (transfer === "without" && offer.transfer) return false;
        if (airport !== "Alle" && offer.airport !== airport) return false;
        if (country !== "Alle" && offer.country !== country) return false;
        if (duration !== "all" && offer.nights !== duration) return false;
        if (offer.ratingScore < minimumRating) return false;
        if (offer.priceEuro > maximumPrice) return false;
        if (minimumSlides && slideCountFrom(offer) < minimumSlides) return false;
        if (portal !== "Alle" && offer.portal !== portal) return false;
        if (organizer !== "Alle" && offer.organizer !== organizer) return false;
        if (!matchesFlightTime(offer, flightTime)) return false;
        if (!needle) return true;
        return [offer.hotel, offer.country, offer.portal, offer.organizer, offer.slides]
          .join(" ")
          .toLocaleLowerCase("de")
          .includes(needle);
      })
      .sort(compareOffers(sort));
  }, [airport, country, duration, flightTime, maximumPrice, minimumRating, minimumSlides, offers, organizer, portal, search, sort, transfer]);

  const withTransfer = filtered.filter((offer) => offer.transfer);
  const withoutTransfer = filtered.filter((offer) => !offer.transfer);
  const countries = [...new Set(offers.map((offer) => offer.country))].sort(
    (a, b) => (countryOrder[a] ?? 99) - (countryOrder[b] ?? 99),
  );
  const portals = [...new Set(offers.map((offer) => offer.portal))].sort();
  const organizers = [
    ...new Set(
      offers
        .map((offer) => offer.organizer)
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort();
  const selectedTopPicks = topPicks
    .map((pick) => ({
      ...pick,
      offer: offers.find((offer) => offer.transfer && offer.hotel === pick.hotel),
    }))
    .filter((pick): pick is (typeof topPicks)[number] & { offer: Offer } => Boolean(pick.offer));
  const hasPortalHit = (value: string) =>
    offers.some(
      (offer) => offer.portal.includes(value) || offer.organizer?.includes(value),
    );

  const pageShareText =
    `Familienurlaub 2026 – ${offers.length} geprüfte Pauschalreise-Angebote aus ${uniqueHotels} Hotels. ` +
    "All Inclusive, direkte Strandlage, echte Rutschen, 6–10 Nächte und beide Flüge nonstop. " +
    PAGE_URL;

  async function copyPageLink() {
    await navigator.clipboard.writeText(PAGE_URL);
    setCopyStatus("Kopiert ✓");
    window.setTimeout(() => setCopyStatus("Link kopieren"), 1800);
  }

  function resetFilters() {
    setTransfer("all");
    setAirport("Alle");
    setCountry("Alle");
    setDuration("all");
    setMinimumRating(0);
    setMaximumPrice(3800);
    setMinimumSlides(0);
    setPortal("Alle");
    setOrganizer("Alle");
    setFlightTime("all");
    setSearch("");
    setSort("rating");
  }

  return (
    <>
      <header className="hero">
        <Image
          className="hero__image"
          src={heroImage}
          alt="Mittelmeer, Strand und großer Aquapark"
          fill
          priority
          sizes="100vw"
          unoptimized
        />
        <div className="hero__shade" />
        <div className="hero__content shell">
          <div className="hero__copy">
            <p className="live-pill"><span /> Live recherchiert am 01.08.2026</p>
            <h1>Familienurlaub 2026</h1>
            <p className="hero__lead">
              {offers.length} klickbare Angebote aus {uniqueHotels} Hotels – Türkei bevorzugt,
              FRA und HAJ priorisiert, DUS bewusst zuletzt.
            </p>
            <div className="hero__actions">
              <a
                className="whatsapp-button"
                href={whatsappHref(pageShareText)}
                target="_blank"
                rel="noreferrer"
              >
                Per WhatsApp senden
              </a>
              <button className="ghost-button" type="button" onClick={copyPageLink}>
                {copyStatus}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section className="criteria-strip">
          <div className="shell criteria-strip__inner">
            <span>2 Erwachsene + Kinder 10/6</span>
            <span>31.08.–12.09.2026 · 6–10 Nächte</span>
            <span>Keine An-/Abreise am 07.–09.09.</span>
            <span>max. 3.800 € gesamt</span>
            <span>All Inclusive · ausschließlich 5★</span>
            <span>Direkter Strand · echte Rutschen</span>
            <span>Beide Flüge nonstop</span>
          </div>
        </section>

        <section className="shell top-picks" aria-labelledby="top-picks-title">
          <div className="section-heading section-heading--top">
            <div>
              <p className="eyebrow">Meine stärksten Treffer</p>
              <h2 id="top-picks-title">Schnelle Vorauswahl</h2>
            </div>
            <p>Familienbewertungen sind berücksichtigt, aber nicht übergewichtet.</p>
          </div>
          <div className="top-picks__grid">
            {selectedTopPicks.map(({ offer, label, reason }) => (
              <a key={offer.id} className="top-pick" href={offer.url} target="_blank" rel="noreferrer">
                <span className="top-pick__label">{label}</span>
                <strong>{offer.hotel}</strong>
                <span>{reason}</span>
                <b>{currency(offer.priceEuro)} →</b>
              </a>
            ))}
          </div>
        </section>

        <section className="shell portal-check" aria-labelledby="portal-check-title">
          <div>
            <p className="eyebrow">Deutscher Portalcheck</p>
            <h2 id="portal-check-title">Breit gesucht, einheitlich verglichen</h2>
            <p>
              Exakte Treffer erscheinen nur einmal pro Hotel und Transferart. Wenn mehrere Portale
              dasselbe Hotel liefern, bleibt die günstigste passende, live geprüfte Kondition.
            </p>
          </div>
          <div className="portal-check__list">
            {checkedPortals.map((value) => (
              <span key={value} className={hasPortalHit(value) ? "has-hit" : "was-checked"}>
                {value} {hasPortalHit(value) ? "· Treffer" : "· geprüft"}
              </span>
            ))}
          </div>
        </section>

        <section className="shell explorer" id="angebote">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Alle Portale in einer Liste</p>
              <h2>Angebote filtern</h2>
            </div>
            <p>{portals.join(", ")} – pro Hotel und Liste die günstigste passende Kondition.</p>
          </div>

          <div className="filter-panel">
            <div className="transfer-tabs" aria-label="Transfer auswählen">
              {([
                ["all", `Alle ${offers.length}`],
                ["with", `Mit Transfer ${offers.filter((offer) => offer.transfer).length}`],
                ["without", `Ohne Transfer ${offers.filter((offer) => !offer.transfer).length}`],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={transfer === value ? "is-active" : ""}
                  onClick={() => setTransfer(value)}
                  aria-pressed={transfer === value}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="filters-grid">
              <label className="search-field">
                <span>Hotel oder Rutschen suchen</span>
                <input
                  type="search"
                  placeholder="z. B. Gardenia oder Aquapark"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <label>
                <span>Reiseziel</span>
                <select value={country} onChange={(event) => setCountry(event.target.value)}>
                  <option>Alle</option>
                  {countries.map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
              <label>
                <span>Reisedauer</span>
                <select
                  value={duration}
                  onChange={(event) =>
                    setDuration(event.target.value === "all" ? "all" : Number(event.target.value))
                  }
                >
                  <option value="all">Alle Dauern</option>
                  <option value={6}>6 Nächte</option>
                  <option value={7}>7 Nächte</option>
                  <option value={8}>8 Nächte</option>
                  <option value={9}>9 Nächte</option>
                  <option value={10}>10 Nächte</option>
                </select>
              </label>
              <label>
                <span>Sortierung</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
                  <option value="recommendation">Empfehlung & Flughafen</option>
                  <option value="rating">Bewertung (DUS zuletzt)</option>
                  <option value="price">Preis günstig zuerst</option>
                  <option value="nights">Längste Reise zuerst</option>
                  <option value="airport">FRA → HAJ → CGN → STR → DUS</option>
                </select>
              </label>
              <label>
                <span>Gästebewertung</span>
                <select
                  value={minimumRating}
                  onChange={(event) => setMinimumRating(Number(event.target.value))}
                >
                  <option value={0}>Alle Treffer (ab 80 %)</option>
                  <option value={80}>ab 80 %</option>
                  <option value={85}>ab 85 %</option>
                  <option value={90}>ab 90 %</option>
                  <option value={95}>ab 95 %</option>
                </select>
              </label>
              <label>
                <span>Maximalpreis</span>
                <select
                  value={maximumPrice}
                  onChange={(event) => setMaximumPrice(Number(event.target.value))}
                >
                  <option value={3000}>bis 3.000 €</option>
                  <option value={3200}>bis 3.200 €</option>
                  <option value={3400}>bis 3.400 €</option>
                  <option value={3600}>bis 3.600 €</option>
                  <option value={3800}>bis 3.800 €</option>
                </select>
              </label>
              <label>
                <span>Rutschenanzahl</span>
                <select
                  value={minimumSlides}
                  onChange={(event) => setMinimumSlides(Number(event.target.value))}
                >
                  <option value={0}>Alle geprüften</option>
                  <option value={3}>mindestens 3</option>
                  <option value={5}>mindestens 5</option>
                  <option value={10}>mindestens 10</option>
                </select>
              </label>
              <label>
                <span>Reiseportal</span>
                <select value={portal} onChange={(event) => setPortal(event.target.value)}>
                  <option>Alle</option>
                  {portals.map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
              <label>
                <span>Veranstalter</span>
                <select value={organizer} onChange={(event) => setOrganizer(event.target.value)}>
                  <option>Alle</option>
                  {organizers.map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
              <label>
                <span>Flugzeiten</span>
                <select
                  value={flightTime}
                  onChange={(event) => setFlightTime(event.target.value as FlightTimeFilter)}
                >
                  <option value="all">Alle Nonstop-Zeiten</option>
                  <option value="early">Hinflug bis 09:00</option>
                  <option value="late">Rückflug ab 18:00</option>
                  <option value="ideal">Früh hin & spät zurück</option>
                </select>
              </label>
            </div>

            <div className="airport-filter" aria-label="Abflughafen filtern">
              <span>Abflughafen</span>
              <div>
                {airports.map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={airport === value ? "is-active" : ""}
                    onClick={() => setAirport(value)}
                    aria-pressed={airport === value}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-summary">
              <p aria-live="polite">
                <strong>{filtered.length}</strong> Angebote passen zu den gewählten Filtern.
              </p>
              <button type="button" onClick={resetFilters}>Alle Filter zurücksetzen</button>
            </div>
          </div>

          {filtered.length ? (
            <div className="results">
              {(transfer === "all" || transfer === "with") && (
                <ResultSection
                  title="Mit Transfer"
                  description="Bequem als vollständige Pauschalreise – diese Liste ist die erste Wahl."
                  offers={withTransfer}
                />
              )}
              {(transfer === "all" || transfer === "without") && (
                <ResultSection
                  title="Ohne Transfer"
                  description="Separater Preisvergleich, falls die Fahrt zum Hotel selbst organisiert wird."
                  offers={withoutTransfer}
                  offset={transfer === "all" ? withTransfer.length : 0}
                />
              )}
            </div>
          ) : (
            <div className="empty-state">
              <strong>Keine Treffer mit dieser Kombination.</strong>
              <p>Setze einen Filter zurück oder zeige wieder alle Flughäfen.</p>
              <button type="button" onClick={resetFilters}>Alle Angebote anzeigen</button>
            </div>
          )}
        </section>

        <section className="shell guidance">
          <div>
            <p className="eyebrow">Familien-Check</p>
            <h2>Bewertungen mit Augenmaß</h2>
            <p>
              Familienbewertungen werden nach wiederkehrenden Mustern zu Sauberkeit, Essen, Service,
              Zimmern, Kinderangebot und Rutschen ausgewertet. Einzelne Extremmeinungen entscheiden
              nicht allein. Kleine Bewertungsstichproben und sichtbare Schwachpunkte werden markiert.
            </p>
          </div>
          <div className="guidance__card">
            <h3>Vor der Buchung</h3>
            <ol>
              <li>Preis und Verfügbarkeit im Portal aktualisieren.</li>
              <li>Bei CHECK24 je Strecke „1 Segment“ prüfen.</li>
              <li>Alters- und Größenregeln einzelner Extremrutschen kontrollieren.</li>
              <li>Es wurde keine Buchung ausgelöst.</li>
            </ol>
          </div>
        </section>

        <section className="shell exclusions">
          <details>
            <summary>Warum einige bekannte Hotels fehlen</summary>
            <div>
              <p><strong>Sunmelia:</strong> große Rutschen laut TUI erst ab 15 Jahren.</p>
              <p><strong>Aletris Deluxe:</strong> etwa 600 m zum Strand und Shuttle statt direkter Strandlage.</p>
              <p><strong>Arcanus:</strong> die geprüfte TUI-Angabe nennt etwa 733 m Strandentfernung.</p>
              <p><strong>Eftalia-Hotels mit Unterführung:</strong> keine strenge direkte Strandlage.</p>
              <p><strong>Club Turan Prince World:</strong> einzelne große Rutschen erst ab 10 Jahren.</p>
              <p><strong>4- und 4,5-Sterne-Hotels:</strong> wegen der neuen Mindestanforderung nicht mehr in der Ergebnisliste.</p>
              <p><strong>Bewertung unter 80 %:</strong> trotz passender Ausstattung nicht als „sehr gut“ aufgenommen.</p>
            </div>
          </details>
        </section>
      </main>

      <footer>
        <div className="shell footer__inner">
          <div>
            <strong>Familienurlaub 2026</strong>
            <p>Datenstand 01.08.2026 · Preise und Verfügbarkeit können sich jederzeit ändern.</p>
          </div>
          <div className="footer__links">
            <a href={whatsappHref(pageShareText)} target="_blank" rel="noreferrer">WhatsApp</a>
            <a href={`${REPOSITORY_URL}/blob/main/data/research-fresh.md`} target="_blank" rel="noreferrer">Recherchebericht</a>
            <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
      </footer>
    </>
  );
}
