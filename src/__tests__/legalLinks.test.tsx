import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { GestureResponderEvent, Text, TouchableOpacity } from "react-native";
import { act, create, ReactTestRenderer } from "react-test-renderer";

import de from "@/i18n/locales/de.json";
import en from "@/i18n/locales/en.json";
import hu from "@/i18n/locales/hu.json";

import LinkButton from "@/components/buttons/LinkButton";
import { LoginForm, RegisterForm, SettingsList } from "@/components/settings";
import { SourcesSettings } from "@/screens/settings/SourcesSettings";

const mockNavigate = jest.fn();

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate, dispatch: jest.fn() }),
  StackActions: { pop: jest.fn() },
}));
jest.mock("firebase/auth", () => ({}));
jest.mock("@/hooks", () => ({
  useFirebaseAuth: () => ({}),
  useFormValidation: () => ({ formState: {}, formErrors: {} }),
}));

const render = async (screen: React.JSX.Element) => {
  let renderer: ReactTestRenderer | undefined;
  await act(async () => {
    renderer = create(screen);
  });
  return renderer!.root;
};

const form = { loading: false, setLoading: () => {} };
const screens = [
  { name: "menu", element: <SettingsList />, hasConsent: false },
  { name: "login at the start", element: <LoginForm {...form} />, hasConsent: true },
  {
    name: "login",
    element: <LoginForm {...form} setAccountSettingsState={() => {}} />,
    hasConsent: true,
  },
  {
    name: "registration",
    element: <RegisterForm {...form} setAccountSettingsState={() => {}} />,
    hasConsent: true,
  },
];

describe("privacy policy and terms of use", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it.each(screens)("can be opened in the $name", async ({ element }) => {
    const root = await render(element);

    const links = root.findAllByType(LinkButton);
    expect(links.map(({ props }) => props.url)).toEqual([
      "legal.privacyUrl",
      "legal.termsUrl",
    ]);

    act(() => {
      links[0]
        ?.findAllByType(TouchableOpacity)[0]
        ?.props.onPress?.({} as GestureResponderEvent);
    });
    expect(mockNavigate).toHaveBeenCalledWith("InAppBrowser", {
      url: "legal.privacyUrl",
    });
  });

  it.each(screens)(
    "asks for the consent only where an account is used: $name",
    async ({ element, hasConsent }) => {
      const root = await render(element);
      const texts = root.findAllByType(Text).map(({ props }) => props.children);

      expect(texts.includes("legal.consent")).toBe(hasConsent);
    }
  );

  it("has the consent above the buttons that need it", async () => {
    const root = await render(<LoginForm {...form} />);
    const texts = root
      .findAllByType(Text)
      .map(({ props }) => String(props.children));
    const consent = texts.indexOf("legal.consent");

    expect(consent).toBeGreaterThanOrEqual(0);
    expect(consent).toBeLessThan(texts.indexOf("SETTINGS.ACCOUNT.LOGIN"));
    expect(consent).toBeLessThan(
      texts.findIndex((text) => text.includes("settings.account.loginApple"))
    );
  });

  it("opens the FAQ of the website", async () => {
    const root = await render(<SourcesSettings />);
    const urls = root.findAllByType(LinkButton).map(({ props }) => props.url);

    expect(urls).toContain("legal.supportUrl");
  });

  it.each([
    { language: "en", legal: en.legal, folder: "" },
    { language: "de", legal: de.legal, folder: "de/" },
    { language: "hu", legal: hu.legal, folder: "hu/" },
  ])("leads to the pages in $language", ({ legal, folder }) => {
    const website = `https://drinky.party/${folder}`;
    expect(legal.privacyUrl).toBe(`${website}privacy`);
    expect(legal.termsUrl).toBe(`${website}terms`);
    expect(legal.supportUrl).toBe(`${website}support`);
  });
});
