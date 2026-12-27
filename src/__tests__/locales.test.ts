import { describe, expect, it, jest } from "@jest/globals";

import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import hu from "@/i18n/locales/hu.json";

const getKeys = (value: object, prefix = ""): string[] =>
  Object.entries(value).flatMap(([key, entry]) =>
    typeof entry === "object" && entry !== null
      ? getKeys(entry, `${prefix}${key}.`)
      : [`${prefix}${key}`]
  );

const getTexts = (value: object): string[] =>
  Object.values(value).flatMap((entry) =>
    typeof entry === "object" && entry !== null ? getTexts(entry) : [entry]
  );

const { readFileSync } = jest.requireActual<{
  readFileSync: (path: string) => Uint8Array;
}>("fs");

/** Letters of a font, from its character map (format 4) */
const getFontLetters = (path: string) => {
  const file = readFileSync(path);
  const font = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const list = (length: number, getOffset: (index: number) => number) =>
    Array.from({ length }, (_, index) => getOffset(index));

  const CMAP = 0x636d6170;
  const entry = list(font.getUint16(4), (i) => 12 + i * 16).find(
    (offset) => font.getUint32(offset) === CMAP
  )!;
  const cmap = font.getUint32(entry + 8);
  const table = list(
    font.getUint16(cmap + 2),
    (i) => cmap + font.getUint32(cmap + 8 + i * 8)
  ).find((offset) => font.getUint16(offset) === 4)!;

  const segments = font.getUint16(table + 6) / 2;
  const letters = new Set<string>();
  for (let i = 0; i < segments; i++) {
    const end = font.getUint16(table + 14 + i * 2);
    const start = font.getUint16(table + 16 + (segments + i) * 2);
    for (let code = start; code <= end && code < 0xffff; code++) {
      letters.add(String.fromCharCode(code));
    }
  }
  return letters;
};

describe("translations", () => {
  it.each([
    { language: "de", locale: de },
    { language: "hu", locale: hu },
  ])("has the same keys in $language as in English", ({ locale }) => {
    expect(getKeys(locale).sort()).toEqual(getKeys(en).sort());
  });

  it("writes Hungarian with ő and ű, not with letters that look similar", () => {
    expect(getTexts(hu).filter((text) => /[ôûõũ]/i.test(text))).toEqual([]);
  });

  it.each([
    { language: "en", locale: en },
    { language: "de", locale: de },
    { language: "hu", locale: hu },
  ])("only uses letters in $language which the font has", ({ locale }) => {
    const fontLetters = getFontLetters("assets/fonts/Chewy-Regular.ttf");
    const text = getTexts(locale).join("");
    // The tab bar and buttons show capital letters
    const letters = `${text}${text.toUpperCase()}`.match(/\p{L}/gu) ?? [];

    expect(fontLetters.has("a")).toBe(true);
    expect([...new Set(letters)].filter((x) => !fontLetters.has(x))).toEqual([]);
  });
});
