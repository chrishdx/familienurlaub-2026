import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const dataFiles = [
  "data/check24-holidaycheck-fresh.json",
  "data/manual-holidaycheck-fresh.json",
  "data/tui-fresh.json",
  "data/dertour-curated.json",
  "data/dertour-fresh.json",
];

const aliases = new Map([
  ["Aqua Fantasy", "Aqua Fantasy Aquapark Hotel & Spa"],
  ["Club Kastalia", "Club Kastalia Holiday Village"],
  ["Lonicera Resort", "Lonicera Resort & Spa"],
  ["Lonicera Resort & Spa Hotel", "Lonicera Resort & Spa"],
  ["Mukarnas Resort & Spa", "Mukarnas Spa Resort"],
  ["SUNRISE Royal Makadi", "SUNRISE Royal Makadi Resort"],
]);

function canonicalHotel(name) {
  return aliases.get(name) ?? name;
}

function hasForbiddenEndpoint(dates) {
  const match = dates
    .replaceAll(" ", "")
    .match(/^(\d{2})(?:\.(\d{2}))?\.?–(\d{2})\.(\d{2})\.(\d{4})$/);
  assert.ok(match, `Datum nicht lesbar: ${dates}`);
  const forbidden = new Set([7, 8, 9]);
  const startMonth = Number(match[2] || match[4]);
  const endMonth = Number(match[4]);
  return (
    (startMonth === 9 && forbidden.has(Number(match[1]))) ||
    (endMonth === 9 && forbidden.has(Number(match[3])))
  );
}

function eligible(offer) {
  return (
    offer.stars >= 5 &&
    offer.ratingScore >= 80 &&
    offer.nights >= 6 &&
    offer.nights <= 10 &&
    offer.priceEuro <= 3800 &&
    !hasForbiddenEndpoint(offer.dates) &&
    offer.hotel !== "Club Hotel Turan Prince World" &&
    !offer.note.includes("Ankunft in Antalya am 07.09")
  );
}

function selectCheapest(offers) {
  const selected = new Map();
  for (const offer of offers.filter(eligible)) {
    const key = `${canonicalHotel(offer.hotel)}::${offer.transfer}`;
    const current = selected.get(key);
    if (
      !current ||
      offer.priceEuro < current.priceEuro ||
      (offer.priceEuro === current.priceEuro && offer.nights > current.nights)
    ) {
      selected.set(key, offer);
    }
  }
  return [...selected.values()];
}

async function loadOffers() {
  const sources = await Promise.all(
    dataFiles.map(async (file) => JSON.parse(await readFile(new URL(file, root), "utf8"))),
  );
  return sources.flatMap((source) =>
    Array.isArray(source) ? source : [...source.withTransfer, ...source.withoutTransfer],
  );
}

test("exports the complete filtered GitHub Pages document", async () => {
  const html = await readFile(new URL("dist/client/index.html", root), "utf8");
  const normalized = html.replaceAll("<!-- -->", "");
  const selected = selectCheapest(await loadOffers());
  const uniqueHotels = new Set(selected.map((offer) => canonicalHotel(offer.hotel))).size;
  const withTransfer = selected.filter((offer) => offer.transfer).length;
  const withoutTransfer = selected.length - withTransfer;

  assert.match(html, /<html[^>]+lang="de"/i);
  assert.match(normalized, /Familienurlaub 2026/);
  assert.match(normalized, /6–10 Nächte/);
  assert.match(normalized, /Keine An-\/Abreise am 07.–09.09./);
  assert.match(normalized, /Per WhatsApp senden/);
  assert.match(normalized, /Deutscher Portalcheck/);
  assert.match(normalized, /Familienbewertungen:/);
  assert.match(normalized, /Bild-\/Anlagencheck:/);
  assert.match(normalized, new RegExp(`${selected.length} klickbare Angebote aus ${uniqueHotels} Hotels`));
  assert.match(normalized, new RegExp(`Mit Transfer ${withTransfer}`));
  assert.match(normalized, new RegExp(`Ohne Transfer ${withoutTransfer}`));
  assert.equal((html.match(/<article class="offer-card/g) ?? []).length, selected.length);
  assert.doesNotMatch(normalized, /4★|4,5★|Gardenia Beach|Club Turtaş/);
  assert.doesNotMatch(html, /Your site is taking shape|SkeletonPreview|codex-preview/i);

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  if (basePath) {
    assert.match(html, new RegExp(`${basePath}/assets/`));
    assert.doesNotMatch(html, /(?:href|src)="\/assets\//);
  }

  const localAssets = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter(
      (value) =>
        value.startsWith(`${basePath}/assets/`) || value === `${basePath}/travel-preview.jpg`,
    )
    .map((value) => value.slice(basePath.length + 1));
  assert.ok(localAssets.length >= 6);
  await Promise.all(localAssets.map((asset) => access(new URL(`dist/client/${asset}`, root))));
});

test("keeps at least 40 strict offers and one cheapest row per hotel/list", async () => {
  const allOffers = await loadOffers();
  const selected = selectCheapest(allOffers);
  const uniqueKeys = new Set(
    selected.map((offer) => `${canonicalHotel(offer.hotel)}::${offer.transfer}`),
  );
  const uniqueHotels = new Set(selected.map((offer) => canonicalHotel(offer.hotel)));

  assert.ok(selected.length >= 40, `Nur ${selected.length} Angebote`);
  assert.ok(uniqueHotels.size >= 40, `Nur ${uniqueHotels.size} unterschiedliche Hotels`);
  assert.equal(uniqueKeys.size, selected.length);
  assert.ok(selected.some((offer) => offer.transfer));
  assert.ok(selected.some((offer) => !offer.transfer));
  assert.deepEqual(
    [...new Set(selected.map((offer) => offer.nights))].sort((a, b) => a - b),
    [6, 7, 8, 9, 10],
  );
  assert.ok(new Set(selected.map((offer) => offer.portal)).size >= 4);

  for (const offer of selected) {
    assert.equal(offer.stars, 5, offer.hotel);
    assert.ok(offer.ratingScore >= 80, offer.hotel);
    assert.ok(offer.priceEuro <= 3800, offer.hotel);
    assert.ok(offer.nights >= 6 && offer.nights <= 10, offer.hotel);
    assert.equal(hasForbiddenEndpoint(offer.dates), false, offer.hotel);
    assert.match(offer.flights, /nonstop|direkt/i, offer.hotel);
    assert.match(offer.url, /^https:\/\//, offer.hotel);
    assert.ok(offer.familyReview, offer.hotel);
    assert.ok(offer.visualCheck, offer.hotel);
  }
});

test("preserves direct-flight and family parameters in every deep link", async () => {
  const selected = selectCheapest(await loadOffers());

  for (const offer of selected) {
    if (offer.portal === "TUI") {
      assert.match(offer.url, /maxStopOver=0/);
      assert.match(offer.url, /travellers=2-10%3B6/);
    } else if (offer.portal === "DERTOUR") {
      assert.match(offer.url, /directFlightOnly=true/);
      assert.match(offer.url, /adults=2/);
      assert.match(offer.url, /agesOfChildren=10/);
      assert.match(offer.url, /agesOfChildren=6/);
    } else if (offer.portal === "HolidayCheck") {
      assert.match(offer.url, /directFlight:~1/);
      assert.match(offer.url, /rooms:a-a-10-6/);
    } else if (offer.portal === "CHECK24") {
      assert.match(offer.url, /roomAllocation=A-A-10-6/);
      assert.match(offer.url, /transportType=flight/);
    }
  }
});
