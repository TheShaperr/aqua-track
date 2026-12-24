import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";

import InAppBrowser from "@/screens/InAppBrowser";

const mockGoBack = jest.fn();
const mockShow = jest.fn();
const mockDismiss = jest.fn();
const mockIsAvailable = jest.fn(async () => true);

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ goBack: mockGoBack }),
}));
jest.mock("react-native-safari-view", () => ({
  __esModule: true,
  default: {
    isAvailable: () => mockIsAvailable(),
    show: (options: object) => mockShow(options),
    dismiss: () => mockDismiss(),
  },
}));

const openAndClose = async () => {
  const route = {
    key: "browser",
    name: "params" as const,
    params: { url: "https://example.com" },
  };
  let screen: ReactTestRenderer | undefined;
  await act(async () => {
    screen = create(<InAppBrowser route={route} />);
  });
  // The screen closes itself as soon as it has opened the browser
  await act(async () => screen?.unmount());
};

describe("in-app browser", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("stays open after its screen has closed itself", async () => {
    await openAndClose();

    expect(mockGoBack).toHaveBeenCalledTimes(1);
    expect(mockShow).toHaveBeenCalledWith(
      expect.objectContaining({ url: "https://example.com" })
    );
    expect(mockDismiss).not.toHaveBeenCalled();
  });

  it("only logs an error if the browser is not available", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});
    mockIsAvailable.mockRejectedValueOnce(new Error("unavailable"));

    await openAndClose();

    expect(mockShow).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledTimes(1);
    consoleError.mockRestore();
  });
});
