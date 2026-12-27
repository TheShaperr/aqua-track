# Drinky website

Home page, privacy policy, terms and support page on https://drinky.party, in English, German and Hungarian. Plain HTML without a framework, served as files by Cloudflare.

| Folder | |
| --- | --- |
| `content/` | all texts, one file per language with the same structure |
| `src/` | page templates, the glass and shared values such as links and the date of the legal texts |
| `public/` | files that are published as they are: styles, scripts, pictures, font, headers |
| `test/` | checks links, languages and that the numbers match the app |

The build also writes `sitemap.txt`, `robots.txt` and `llms.txt` (overview for language models). The home pages contain facts about the app as JSON-LD, both are in `src/pages.mjs`.

`npm test` builds the website into `dist/` and runs the tests, nothing has to be installed.

## Changing the privacy policy or the terms

Change the text in all three languages and set `legalDate` in `src/site.mjs`.

## Preview and publishing

Wrangler is installed in `../server` (`npm install` there).

```sh
../server/node_modules/.bin/wrangler dev      # http://localhost:8787
../server/node_modules/.bin/wrangler deploy   # publishes to drinky.party
```

## Font

`public/fonts/chewy.woff2` is Chewy (Apache License 2.0, see `LICENSE.txt` next to it), reduced to the letters used. ő, ű and the minus sign were added, the original doesn't have them.
