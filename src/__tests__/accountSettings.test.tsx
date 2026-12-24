import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider } from "react-redux";

import store from "@/store";
import { setModalActive } from "@/store/modal";
import { setUserAuth } from "@/store/userData";

import { AccountSettings } from "@/screens/settings/AccountSettings";
import { AccountDetails } from "@/components/settings";

const mockRemoveAccount = jest.fn();
const mockNavigate = jest.fn();
let mockProviderId = "apple.com";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock("firebase/auth", () => ({
  getAuth: () => ({
    currentUser: { providerData: [{ providerId: mockProviderId }] },
  }),
}));
jest.mock("@/components/settings", () => ({
  AccountDetails: () => null,
  LoginForm: () => null,
}));
jest.mock("@/components/wrappers", () => ({
  ContentPage: ({ children }: { children: unknown }) => children,
}));
jest.mock("@/hooks", () => ({
  ...jest.requireActual<object>("@/hooks/useModal"),
  useFirebaseAuth: () => ({
    firebaseRemoveAccount: mockRemoveAccount,
    firebaseLogout: jest.fn(),
  }),
}));

describe("removing the account in the settings", () => {
  let screen: ReactTestRenderer;

  const pressRemove = () =>
    act(async () => {
      screen.root.findAllByType(AccountDetails)[0]?.props.onRemoveAccount();
    });

  beforeEach(async () => {
    jest.clearAllMocks();
    store.dispatch(setModalActive(false));
    store.dispatch(setUserAuth({ isLoggedIn: true }));
    await act(async () => {
      screen = create(
        <Provider store={store}>
          <AccountSettings />
        </Provider>
      );
    });
  });

  it("deletes an Apple account after a single confirmation", async () => {
    mockProviderId = "apple.com";
    await pressRemove();

    const { visible, modalContent } = store.getState().modal;
    expect(visible).toBe(true);
    expect(modalContent.hasDecision).toBe(true);
    expect(mockRemoveAccount).not.toHaveBeenCalled();

    window.modalHandlers.onConfirm();
    expect(mockRemoveAccount).toHaveBeenCalledTimes(1);
  });

  it("asks email users for their password first", async () => {
    mockProviderId = "password";
    await pressRemove();

    expect(mockNavigate).toHaveBeenCalledWith("DeleteAccount");
    expect(store.getState().modal.visible).toBe(false);
  });
});
