import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("exports a complete GitHub Pages document", async () => {
  const html = await readFile(new URL("dist/client/index.html", root), "utf8");

  assert.match(html, /<html[^>]+lang="de"/i);
  assert.match(html, /Familienurlaub 2026/);
  assert.match(html, /Mit Transfer/);
  assert.match(html, /Ohne Transfer/);
  assert.match(html, /Gardenia Beach/);
  assert.match(html, /Club Turta/);
  assert.match(html, /Per WhatsApp senden/);
  assert.match(html, /Direkte Strandlage/);
  assert.match(html, /Mit Transfer<!-- -->?\s*35|Mit Transfer 35/);
  assert.match(html, /Ohne Transfer<!-- -->?\s*16|Ohne Transfer 16/);
  assert.doesNotMatch(html, /Your site is taking shape|SkeletonPreview|codex-preview/i);

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  if (basePath) {
    assert.match(html, new RegExp(`${basePath}/assets/`));
    assert.doesNotMatch(html, /(?:href|src)="\/assets\//);
  }

  const localAssets = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((value) => value.startsWith(`${basePath}/assets/`) || value === `${basePath}/travel-preview.jpg`)
    .map((value) => value.slice(basePath.length + 1));
  assert.ok(localAssets.length >= 6);
  await Promise.all(localAssets.map((asset) => access(new URL(`dist/client/${asset}`, root))));
});

test("keeps all 51 portal URLs unique and direct-flight filters intact", async () => {
  const report = await readFile(new URL("data/research.md", root), "utf8");
  const urls = [...report.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((match) => match[1]);
  const offerUrls = urls.filter((url) =>
    /(?:tui\.com\/pauschalreisen|dertour\.de\/hotel|urlaub\.check24\.de\/suche\/angebot)/.test(url),
  );

  assert.equal(offerUrls.length, 56);
  const tableRows = report
    .split("\n")
    .filter((line) => line.startsWith("|") && /\]\(https?:\/\//.test(line));
  const tableUrls = tableRows.map((line) => line.match(/\]\((https?:\/\/[^)]+)\)/)?.[1]);
  assert.equal(tableUrls.length, 51);
  assert.equal(new Set(tableUrls).size, 51);

  for (const url of tableUrls.filter((value) => value?.includes("dertour.de"))) {
    assert.match(url, /directFlightOnly=true/);
  }
  for (const url of tableUrls.filter((value) => value?.includes("tui.com"))) {
    assert.match(url, /maxStopOver=0/);
  }
});
