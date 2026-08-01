"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import type { Offer } from "../lib/offers";

type TransferFilter = "all" | "with" | "without";
type SortKey = "recommendation" | "rating" | "price" | "nights" | "airport";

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

const topPicks = [
  {
    hotel: "Gardenia Beach",
    label: "Beste Mischung",
    reason: "12 Nächte, 96 % und starke HAJ-Flugzeiten",
  },
  {
    hotel: "Club Turtaş Beach",
    label: "Preis-Leistungs-Sieger",
    reason: "12 Nächte und großer Aquapark für 3.186 €",
  },
  {
    hotel: "Quattro Beach Spa & Resort",
    label: "Rutschen-Favorit",
    reason: "11 Nächte, 93 % und fünf reguläre Rutschen",
  },
  {
    hotel: "Washington Resort Hotel & Spa",
    label: "Lange Reisedauer",
    reason: "12 Nächte, gute Rückflugzeit und drei große Rutschen",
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

function compareOffers(sort: SortKey) {
  return (a: Offer, b: Offer) => {
    const countryDifference = countryOrder[a.country] - countryOrder[b.country];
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
    `Nonstop: ${offer.flights}`,
    `Rutschen: ${offer.slides}`,
    `Angebot: ${offer.url}`,
  ].join("\n");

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
        <div className="facts__wide">
          <dt>Direktflüge</dt>
          <dd>{offer.flights}</dd>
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
  const [minimumNights, setMinimumNights] = useState(10);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("recommendation");
  const [copyStatus, setCopyStatus] = useState("Link kopieren");

  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("de");
    return offers
      .filter((offer) => {
        if (transfer === "with" && !offer.transfer) return false;
        if (transfer === "without" && offer.transfer) return false;
        if (airport !== "Alle" && offer.airport !== airport) return false;
        if (country !== "Alle" && offer.country !== country) return false;
        if (offer.nights < minimumNights) return false;
        if (!needle) return true;
        return [offer.hotel, offer.country, offer.portal, offer.slides]
          .join(" ")
          .toLocaleLowerCase("de")
          .includes(needle);
      })
      .sort(compareOffers(sort));
  }, [airport, country, minimumNights, offers, search, sort, transfer]);

  const withTransfer = filtered.filter((offer) => offer.transfer);
  const withoutTransfer = filtered.filter((offer) => !offer.transfer);
  const selectedTopPicks = topPicks
    .map((pick) => ({
      ...pick,
      offer: offers.find((offer) => offer.transfer && offer.hotel === pick.hotel),
    }))
    .filter((pick): pick is (typeof topPicks)[number] & { offer: Offer } => Boolean(pick.offer));

  const pageShareText =
    `Familienurlaub 2026 – ${offers.length} geprüfte Pauschalreise-Angebote aus ${uniqueHotels} Hotels. ` +
    "All Inclusive, direkte Strandlage, echte Rutschen, 10–12 Nächte und beide Flüge nonstop. " +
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
    setMinimumNights(10);
    setSearch("");
    setSort("recommendation");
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
            <span>31.08.–12.09.2026</span>
            <span>max. 3.800 € gesamt</span>
            <span>All Inclusive · ab 4★</span>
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

        <section className="shell explorer" id="angebote">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Alle Portale in einer Liste</p>
              <h2>Angebote filtern</h2>
            </div>
            <p>TUI, CHECK24 und DERTOUR – pro Hotel und Liste die beste gefundene Kondition.</p>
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
                  <option>Türkei</option>
                  <option>Ägypten</option>
                  <option>Tunesien</option>
                </select>
              </label>
              <label>
                <span>Mindestens</span>
                <select
                  value={minimumNights}
                  onChange={(event) => setMinimumNights(Number(event.target.value))}
                >
                  <option value={10}>10 Nächte</option>
                  <option value={11}>11 Nächte</option>
                  <option value={12}>12 Nächte</option>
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
              Beim Gardenia Beach werden Personal, Animation, Sauberkeit und Familienatmosphäre oft gelobt.
              Einzelne Hinweise auf ältere Zimmer und Wartezeiten am Buffet wurden mitgedacht. Kleine
              Bewertungsstichproben – etwa beim Fore Resort – sind sichtbar markiert.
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
              <p><strong>Titanic Palace:</strong> Nonstop-Variante über Budget; günstige Angebote mit Umstieg.</p>
              <p><strong>Eftalia Aqua:</strong> keine strenge direkte Strandlage.</p>
              <p><strong>Sunis Elita und Aria Resort:</strong> aktueller Endpreis über 3.800 €.</p>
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
            <a href={`${REPOSITORY_URL}/blob/main/data/research.md`} target="_blank" rel="noreferrer">Recherchebericht</a>
            <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
      </footer>
    </>
  );
}
