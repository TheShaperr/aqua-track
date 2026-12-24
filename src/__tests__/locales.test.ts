import { describe, expect, it } from "@jest/globals";

import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import hu from "@/i18n/locales/hu.json";

const getKeys = (value: object, prefix = ""): string[] =>
  Object.entries(value).flatMap(([key, entry]) =>
    typeof entry === "object" && entry !== null
      ? getKeys(entry, `${prefix}${key}.`)
      : [`${prefix}${key}`]
  );

describe("translations", () => {
  it.each([
    { language: "de", locale: de },
    { language: "hu", locale: hu },
  ])("has the same keys in $language as in English", ({ locale }) => {
    expect(getKeys(locale).sort()).toEqual(getKeys(en).sort());
  });
});
