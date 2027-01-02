import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import de from "../content/de.mjs";
import en from "../content/en.mjs";
import hu from "../content/hu.mjs";
import { drink, levelOf, minutesUntilSober } from "../public/hydration.js";
import { appStoreUrl, copyright, drinks, email, provider, samples } from "../src/site.mjs";

const website = join(import.meta.dirname, "..");
const dist = join(website, "dist");
const read = (...path) => readFileSync(join(...path), "utf8");

const pages = readdirSync(dist, { recursive: true }).filter((file) =>
  file.endsWith(".html")
);

/** File behind an address, found like on Cloudflare */
const fileOf = (address) => {
  const [path] = address.split(/[?#]/);
  if (path.endsWith("/")) return join(dist, path, "index.html");
  return existsSync(join(dist, `${path}.html`))
    ? join(dist, `${path}.html`)
    : join(dist, path);
};

test("every language has all pages", () => {
  const expected = ["", "de/", "hu/"].flatMap((folder) =>
    ["index", "privacy", "support", "terms"].map((page) => `${folder}${page}.html`)
  );
  assert.deepEqual([...pages].sort(), ["404.html", ...expected].sort());
});

test("links, images and scripts exist", () => {
  for (const page of pages) {
    const html = read(dist, page);
    for (const [, address] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(mailto|https):/.test(address)) continue;
      assert.match(address, /^\//, `${page}: ${address}`);
      assert.ok(existsSync(fileOf(address)), `${page}: ${address}`);
    }
    for (const [, address] of html.matchAll(/https:\/\/drinky\.party([^"]*)"/g)) {
      assert.ok(existsSync(fileOf(address)), `${page}: ${address}`);
    }
  }
});

test("nothing is loaded from other websites and nothing is inline", () => {
  for (const page of pages) {
    const html = read(dist, page);
    assert.doesNotMatch(html, /src="https?:/, page);
    assert.doesNotMatch(html, /<link rel="(stylesheet|icon|preload)" href="https?:/, page);
    assert.doesNotMatch(html, /<script(?! type="application\/ld\+json">)(?![^>]*src=)|<style| style="| on\w+="/, page);
  }
  assert.doesNotMatch(read(dist, "style.css"), /https?:/);
  assert.doesNotMatch(read(dist, "glass.js") + read(dist, "lang.js"), /cookie|localStorage|fetch/);
});

test("no text is missing in the pages", () => {
  for (const page of pages) {
    assert.doesNotMatch(read(dist, page), /undefined|\[object|NaN|\{privacy\}|\{support\}/, page);
  }
});

/** Structure of the texts without the texts themselves */
const shape = (value) => {
  if (typeof value === "string") {
    return (value.match(/<(?!\/)\w+|\{\w+\}/g) ?? []).join(" ");
  }
  if (Array.isArray(value)) return value.map(shape);
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]));
};

test("the languages say the same", () => {
  assert.deepEqual(shape(de), shape(en));
  assert.deepEqual(shape(hu), shape(en));
  for (const page of ["privacy", "terms"]) {
    const ids = ({ [page]: { sections } }) => sections.map(([id]) => id);
    assert.deepEqual(ids(de), ids(en));
    assert.deepEqual(ids(hu), ids(en));
  }
});

test("the privacy policy names everyone who gets data", () => {
  for (const { lang, privacy } of [en, de, hu]) {
    const text = JSON.stringify(privacy);
    for (const name of ["Cloudflare", "Firebase Authentication", "Cloud Firestore", "Apple", email]) {
      assert.ok(text.includes(name), `${lang}: ${name}`);
    }
  }
});

test("the privacy policy names the numbers we count ourselves", () => {
  const texts = {
    "privacy.html": ["no third-party analytics", "the last day you opened the app", "for all accounts together"],
    "de/privacy.html": ["keine Analyse-Dienste von Dritten", "an welchem Tag du die App zuletzt geöffnet hast", "für alle Konten zusammen"],
    "hu/privacy.html": ["nincs külső elemzőszolgáltatás", "melyik napon nyitottad meg utoljára az appot", "az összes fiókra együtt"],
  };
  for (const [page, parts] of Object.entries(texts)) {
    for (const part of parts) assert.ok(read(dist, page).includes(part), `${page}: ${part}`);
  }
});

test("the drinks count as much as in the app", () => {
  const app = join(website, "..", "src", "utils");
  const types = Object.fromEntries(
    [...read(app, "constants", "drinks.ts").matchAll(
      /drinkType: "(\w+)",\s*size: \d+,\s*increment: \d+,\s*hydroFactor: (-?[\d.]+),\s*abv: ([\d.]+)/g
    )].map(([, type, factor, abv]) => [type, { factor: Number(factor), abv: Number(abv) }])
  );
  const names = Object.fromEntries(
    [...read(app, "..", "enums", "maps", "DrinkType.ts").matchAll(/(\w+) = "(\w+)"/g)].map(
      ([, name, type]) => [name, type]
    )
  );
  const inApp = Object.fromEntries(
    [...read(app, "maps.ts").matchAll(/label: "drinks\.(\w+)",\s*drinkType: DrinkType\.(\w+)/g)].map(
      ([, id, name]) => [id, types[names[name]]]
    )
  );

  assert.equal(Object.keys(inApp).length, 11);
  assert.deepEqual(
    Object.fromEntries(drinks.map(({ id, factor }) => [id, factor])),
    Object.fromEntries(Object.entries(inApp).map(([id, { factor }]) => [id, factor]))
  );
  for (const { id, abv } of samples) assert.equal(abv, inApp[id].abv, id);
});

/** Same values as the buttons on the page, where everything is text */
const sample = (id) => ({
  ml: String(samples.find((item) => item.id === id).ml),
  factor: String(drinks.find((item) => item.id === id).factor),
  abv: String(samples.find((item) => item.id === id).abv),
});

test("the glass fills and empties", () => {
  const start = { hydration: 1500, bac: 0 };
  assert.equal(levelOf(start), 0.6);
  assert.equal(levelOf(drink(start, sample("water"))), 0.8);
  assert.equal(levelOf(drink(start, sample("coffee"))), 0.675);
  assert.equal(levelOf(drink(start, sample("beer"))), 0.52);
});

test("the glass is never fuller than full or emptier than empty", () => {
  assert.equal(levelOf(drink({ hydration: 2400, bac: 0 }, sample("water"))), 1);
  assert.equal(levelOf(drink({ hydration: 100, bac: 0 }, sample("beer"))), 0);
});

test("only alcohol starts the sober time", () => {
  const start = { hydration: 1500, bac: 0 };
  const beer = drink(start, sample("beer"));
  assert.equal(minutesUntilSober(drink(start, sample("water"))), 0);
  assert.equal(minutesUntilSober(beer), 2 * 60 + 52);
  assert.equal(minutesUntilSober(drink(beer, sample("beer"))), 5 * 60 + 44);
  assert.equal(minutesUntilSober(drink(beer, sample("water"))), 2 * 60 + 52);
});

test("the page doesn't jump when the reset button comes and goes", () => {
  const [, rule] = read(dist, "style.css").match(/\.reset\[hidden\] \{([^}]*)\}/);
  assert.match(rule, /display: inline-block !important/);
  assert.match(rule, /visibility: hidden/);
  assert.match(read(dist, "glass.js"), /\.focus\(\{ preventScroll: true \}\)/);
});

test("a new picture of the app gets a new address, browsers keep the old one", () => {
  for (const [folder, lang] of [["", "en"], ["de", "de"], ["hu", "hu"]]) {
    const html = read(dist, folder, "index.html");
    const [, path, version] = html.match(/class="screen" src="([^"?]+)\?v=(\w+)"/);
    const hash = createHash("sha256").update(readFileSync(join(dist, path))).digest("hex");
    assert.equal(path, `/img/screens/${lang}-home.webp`);
    assert.equal(version, hash.slice(0, 8));
  }
});

test("the sitemap has exactly the canonical addresses and robots.txt leads to it", () => {
  const canonical = pages
    .filter((page) => page !== "404.html")
    .map((page) => read(dist, page).match(/<link rel="canonical" href="([^"]+)">/)[1]);
  assert.deepEqual(read(dist, "sitemap.txt").trim().split("\n").sort(), canonical.sort());
  assert.match(read(dist, "404.html"), /<meta name="robots" content="noindex">/);
  assert.equal(
    read(dist, "robots.txt"),
    "User-agent: *\nAllow: /\nSitemap: https://drinky.party/sitemap.txt\n"
  );
});

test("search engines get valid facts about the app", () => {
  for (const [folder, texts] of [["", en], ["de", de], ["hu", hu]]) {
    const html = read(dist, folder, "index.html");
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)];
    assert.equal(scripts.length, 1);
    const data = JSON.parse(scripts[0][1]);
    assert.equal(data["@context"], "https://schema.org");
    const [site, app] = data["@graph"];
    assert.equal(site["@type"], "WebSite");
    assert.equal(app["@type"], "MobileApplication");
    assert.equal(app.description, texts.home.description);
    assert.ok(html.includes(`<link rel="canonical" href="${app.url}">`));
    assert.ok(html.includes(`href="${app.installUrl}"`));
    assert.ok(existsSync(fileOf(new URL(app.image).pathname)));
    assert.equal(app.offers.price, "0");
    assert.doesNotMatch(scripts[0][1], /"(aggregateRating|review)"/);
  }
});

test("llms.txt has a title, a summary and links to existing pages", () => {
  const text = read(dist, "llms.txt");
  assert.match(text, /^# Drinky\n\n> .+\n\n## /);
  assert.doesNotMatch(text, /undefined|<|&/);
  const links = [...text.matchAll(/^- \[.+\]\((.+)\): .+$/gm)].map(([, link]) => link);
  assert.equal(links.length, 7);
  for (const link of links.filter((link) => link.startsWith("https://drinky.party"))) {
    assert.ok(existsSync(fileOf(new URL(link).pathname)), link);
  }
  assert.ok(links.includes(appStoreUrl));
});

test("the links in the app lead to existing pages", () => {
  for (const lang of ["en", "de", "hu"]) {
    const { legal } = JSON.parse(
      read(website, "..", "src", "i18n", "locales", `${lang}.json`)
    );
    for (const key of ["privacyUrl", "termsUrl", "supportUrl"]) {
      const [, path] = legal[key].match(/^https:\/\/drinky\.party(\/.+)$/);
      assert.match(read(fileOf(path)), new RegExp(`<html lang="${lang}">`), legal[key]);
    }
  }
});

test("the terms name Austrian law and the policy the Austrian authority", () => {
  const law = { en: "Austrian law", de: "österreichisches Recht", hu: "osztrák jog" };
  for (const [lang, text] of Object.entries(law)) {
    const folder = lang === "en" ? "" : `/${lang}`;
    assert.ok(read(fileOf(`${folder}/terms`)).includes(text), lang);
    assert.ok(read(fileOf(`${folder}/privacy`)).includes("https://www.dsb.gv.at/"), lang);
  }
});

test("the app and the website name the same support address", () => {
  assert.equal(email, "support@drinky.party");
  for (const lang of ["en", "de", "hu"]) {
    const app = read(website, "..", "src", "i18n", "locales", `${lang}.json`);
    assert.deepEqual(app.match(/[\w.+-]+@[\w-]+\.\w+/g), [email], lang);
    const folder = lang === "en" ? "" : `/${lang}`;
    for (const page of ["privacy", "terms", "support"]) {
      const mails = read(fileOf(`${folder}/${page}`)).match(/mailto:[^"?]+/g) ?? [];
      assert.ok(mails.every((mail) => mail === `mailto:${email}`), `${lang} ${page}`);
    }
    assert.ok(read(fileOf(`${folder}/support`)).includes(`mailto:${email}`), lang);
    assert.ok(read(fileOf(`${folder}/privacy`)).includes("Gmail"), lang);
  }
});

test("every footer has the copyright line, the legal texts name the provider and the town", () => {
  const places = { en: "Vienna, Austria", de: "Wien, Österreich", hu: "Bécs, Ausztria" };
  for (const [lang, place] of Object.entries(places)) {
    const folder = lang === "en" ? "" : `/${lang}`;
    for (const page of ["", "privacy", "terms", "support"]) {
      const [, footer] = read(fileOf(`${folder}/${page}`)).split("<footer");
      assert.ok(footer.includes(`<p>${copyright}</p>`), `${lang} ${page}`);
      assert.ok(!footer.includes(provider), `${lang} ${page}`);
    }
    for (const page of ["privacy", "terms"]) {
      const [main] = read(fileOf(`${folder}/${page}`)).split("<footer");
      assert.ok(main.includes(provider) && main.includes(place), `${lang} ${page}`);
    }
  }
});
