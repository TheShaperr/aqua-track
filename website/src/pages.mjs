import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { glass } from "./glass.mjs";
import {
  appStoreId,
  appStoreUrl,
  copyrightYears,
  drinks,
  legalDate,
  origin,
  provider,
  samples,
} from "./site.mjs";

/** Glass at the start, 60% of the goal */
const START_ML = 1500;

const pathOf = (lang, page = "") => `${lang === "en" ? "/" : `/${lang}/`}${page}`;

/** Text for an attribute, without the HTML the texts may contain */
const plain = (text) => text.replace(/<[^>]+>/g, "").replace(/"/g, "&quot;");

const percent = (factor, lang) =>
  `${factor < 0 ? "\u2212" : ""}${Math.abs(Math.round(factor * 100))}${lang === "de" ? "&nbsp;" : ""}%`;

const drinkImage = (id, size) =>
  `<img src="/img/drinks/${drinks.find((drink) => drink.id === id).image}.webp" alt="" width="${size}" height="${size}">`;

/** Browsers keep pictures for a week, a changed picture needs a new address */
const screenImage = (lang) => {
  const path = `/img/screens/${lang}-home.webp`;
  const file = readFileSync(new URL(`../public${path}`, import.meta.url));
  const version = createHash("sha256").update(file).digest("hex").slice(0, 8);
  return `${path}?v=${version}`;
};

const layout = ({ texts, languages, page, title, description, head = "", body }) => {
  const { lang, nav, footer, place } = texts;
  const links = languages.map((other) =>
    other.lang === lang
      ? `<li><a href="${pathOf(lang, page)}" aria-current="true" lang="${lang}" title="${other.name}">${lang.toUpperCase()}</a></li>`
      : `<li><a href="${pathOf(other.lang, page)}" hreflang="${other.lang}" lang="${other.lang}" title="${other.name}">${other.lang.toUpperCase()}</a></li>`
  );
  const alternates = languages.map(
    (other) =>
      `<link rel="alternate" hreflang="${other.lang}" href="${origin}${pathOf(other.lang, page)}">`
  );

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${plain(description)}">
<meta name="theme-color" content="#ffffff">
<meta name="apple-itunes-app" content="app-id=${appStoreId}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Drinky">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${plain(description)}">
<meta property="og:url" content="${origin}${pathOf(lang, page)}">
<meta property="og:image" content="${origin}/img/share.png">
<link rel="canonical" href="${origin}${pathOf(lang, page)}">
${alternates.join("\n")}
<link rel="alternate" hreflang="x-default" href="${origin}${pathOf("en", page)}">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/chewy.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
${head}</head>
<body>
<header class="top">
  <a class="brand" href="${pathOf(lang)}"><img src="/img/icon.webp" alt="" width="44" height="44">Drinky</a>
  <nav aria-label="${nav.language}"><ul class="languages">${links.join("")}</ul></nav>
</header>
<main>
${body}
</main>
<footer class="bottom">
  <ul>
    <li><a href="${pathOf(lang, "privacy")}">${footer.privacy}</a></li>
    <li><a href="${pathOf(lang, "terms")}">${footer.terms}</a></li>
    <li><a href="${pathOf(lang, "support")}">${footer.support}</a></li>
  </ul>
  <p>© ${copyrightYears} ${provider}, ${place}</p>
</footer>
</body>
</html>
`;
};

const storeBadge = ({ lang, home }) =>
  `<a class="store" href="${appStoreUrl}"><img src="/img/app-store-${lang}.svg" alt="${home.badge}" height="56"></a>`;

/** Facts about the website and the app for search engines, nothing that the page doesn't say */
const structuredData = ({ lang, home }, languages) => {
  const person = { "@type": "Person", name: provider };
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name: "Drinky",
        url: `${origin}/`,
        inLanguage: languages.map((other) => other.lang),
        publisher: person,
      },
      {
        "@type": "MobileApplication",
        "@id": `${origin}/#app`,
        name: "Drinky",
        description: plain(home.description),
        url: `${origin}${pathOf(lang)}`,
        image: `${origin}/img/share.png`,
        operatingSystem: "iOS, iPadOS",
        applicationCategory: "HealthApplication",
        inLanguage: languages.map((other) => other.lang),
        installUrl: appStoreUrl,
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        author: person,
      },
    ],
  };
  // A "<" in a text must not end the script
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>\n`;
};

const homePage = (texts, languages) => {
  const { lang, home, time } = texts;

  const buttons = samples.map(({ id, ml, abv }) => {
    const { factor } = drinks.find((drink) => drink.id === id);
    return `<button type="button" data-ml="${ml}" data-factor="${factor}" data-abv="${abv}">${drinkImage(id, 56)}<span>${texts.drinks[id]}</span><small>${ml} ml</small></button>`;
  });
  const shelf = (isFilling) =>
    drinks
      .filter(({ factor }) => factor > 0 === isFilling)
      .map(
        ({ id, factor }) =>
          `<li>${drinkImage(id, 48)}<span>${texts.drinks[id]}</span><b>${percent(factor, lang)}</b></li>`
      )
      .join("\n");
  const facts = home.facts.map(
    ([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`
  );

  return layout({
    texts,
    languages,
    page: "",
    title: home.title,
    description: home.description,
    head: `${lang === "en" ? '<script src="/lang.js"></script>\n' : ""}<script src="/glass.js" type="module"></script>\n${structuredData(texts, languages)}`,
    body: `<section class="hero">
  <div class="pitch">
    <h1>${home.heading}</h1>
    <p>${home.lead}</p>
    ${storeBadge(texts)}
  </div>
  <div class="demo" data-start="${START_ML}" data-time="${time}" data-mood="happy">
    <div class="status"><p class="pill" aria-live="polite"><span><b class="percent">60%</b> ${home.goal}</span><span class="sober" hidden><b class="sober-time"></b> ${home.sober}</span></p></div>
    ${glass(home.glass)}
    <div class="bar">
      <p>${home.try}</p>
      <div class="buttons">${buttons.join("")}</div>
      <p class="note">${home.note} <button type="button" class="reset" hidden>${home.reset}</button></p>
    </div>
  </div>
</section>
<section class="worth">
  <h2>${home.worthHeading}</h2>
  <div class="shelves">
    <div><h3>${home.fills}</h3><p>${home.fillsText}</p><ul>${shelf(true)}</ul></div>
    <div class="drains"><h3>${home.drains}</h3><p>${home.drainsText}</p><ul>${shelf(false)}</ul></div>
  </div>
</section>
<section class="facts">
  <img class="screen" src="${screenImage(lang)}" alt="${home.screen}" width="640" height="1391" loading="lazy">
  <div>
    <h2>${home.factsHeading}</h2>
    <dl>${facts.join("\n")}</dl>
    <p class="warning">${home.warning}</p>
    ${storeBadge(texts)}
  </div>
</section>`,
  });
};

const legalPage = (page, texts, languages) => {
  const { lang, updated, [page]: content } = texts;
  const date = new Date(legalDate).toLocaleDateString(lang, {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const sections = content.sections.map(
    ([id, heading, html]) =>
      `<section id="${id}"><h2>${heading}</h2>\n${html
        .replace("{privacy}", pathOf(lang, "privacy"))
        .replace("{support}", pathOf(lang, "support"))}\n</section>`
  );

  return layout({
    texts,
    languages,
    page,
    title: `${content.title} – Drinky`,
    description: content.description,
    body: `<article class="text">
<h1>${content.title}</h1>
<p class="date">${updated} <time datetime="${legalDate}">${date}</time></p>
<div class="short">${content.intro.map((text) => `<p>${text}</p>`).join("\n")}</div>
${sections.join("\n")}
</article>`,
  });
};

const supportPage = (texts, languages) => {
  const { support } = texts;
  const items = support.items.map(
    ([question, answer]) => `<section><h2>${question}</h2>${answer}</section>`
  );

  return layout({
    texts,
    languages,
    page: "support",
    title: `${support.title} – Drinky`,
    description: support.description,
    body: `<article class="text">
<h1>${support.title}</h1>
<div class="short"><p>${support.intro}</p></div>
${items.join("\n")}
</article>`,
  });
};

const notFoundPage = (languages) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>404 – Drinky</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<main class="lost">
<img src="/img/icon.webp" alt="" width="128" height="128">
<ul>${languages
  .map(
    ({ lang, notFound, nav }) =>
      `<li lang="${lang}">${notFound} <a href="${pathOf(lang)}">${nav.home}</a></li>`
  )
  .join("\n")}</ul>
</main>
</body>
</html>
`;

/** Overview for language models, see llmstext.org */
const llmsText = (languages) => {
  const english = languages.find(({ lang }) => lang === "en");
  const link = (name, url, text) => `- [${name}](${url}): ${text}`;
  const translations = languages
    .filter((texts) => texts !== english)
    .map((texts) => link(texts.name, `${origin}${pathOf(texts.lang)}`, texts.home.title));

  return `# Drinky

> ${english.home.description}

## App

${link("Home page", `${origin}/`, "what the app does, with a glass to try out")}
${link("App Store", appStoreUrl, "download for iPhone and iPad")}

## Help and legal

${["support", "privacy", "terms"]
  .map((page) => link(english[page].title, `${origin}/${page}`, english[page].description))
  .join("\n")}

## Other languages

${translations.join("\n")}
`;
};

export { homePage, legalPage, llmsText, notFoundPage, supportPage };
