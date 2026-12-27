import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import de from "./content/de.mjs";
import en from "./content/en.mjs";
import hu from "./content/hu.mjs";
import {
  homePage,
  legalPage,
  llmsText,
  notFoundPage,
  supportPage,
} from "./src/pages.mjs";
import { origin } from "./src/site.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, "dist");
const languages = [en, de, hu];

const pages = languages.flatMap((texts) => {
  // English is the default and has no folder
  const folder = texts.lang === "en" ? "" : `${texts.lang}/`;
  return [
    [`${folder}index.html`, homePage(texts, languages)],
    [`${folder}privacy.html`, legalPage("privacy", texts, languages)],
    [`${folder}terms.html`, legalPage("terms", texts, languages)],
    [`${folder}support.html`, supportPage(texts, languages)],
  ];
});

const addresses = pages.map(
  ([file]) => `${origin}/${file.replace(/(index)?\.html$/, "")}`
);

const files = [
  ...pages,
  ["404.html", notFoundPage(languages)],
  ["llms.txt", llmsText(languages)],
  ["sitemap.txt", `${addresses.join("\n")}\n`],
  ["robots.txt", `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.txt\n`],
];

await rm(dist, { recursive: true, force: true });
await cp(join(root, "public"), dist, { recursive: true });
for (const [file, content] of files) {
  await mkdir(dirname(join(dist, file)), { recursive: true });
  await writeFile(join(dist, file), content);
}
console.log(`${files.length} files written to dist`);
