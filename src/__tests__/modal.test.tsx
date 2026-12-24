import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider, useSelector } from "react-redux";
import { describe, expect, it, jest, beforeEach } from "@jest/globals";

import store from "@/store";
import { setModalActive, setModalContent } from "@/store/modal";
import { ActionModal } from "@/components/modals";
import { PrimaryButton } from "@/components/buttons";

import { type ModalState } from "@/types/ModalState";
import { ModalContent } from "@/models/ModalContent";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

let mockFinishAnimation: (() => void)[] = [];

jest.mock("@/utils/animations", () => ({
  ...jest.requireActual<object>("@/utils/animations"),
  springAnimation: () =>
    new Promise<void>((resolve) => {
      mockFinishAnimation.push(resolve);
    }),
}));

/** Same wiring as in MainAppScreen */
function ModalHost() {
  const modal = useSelector((state: ModalState) => state.modal);

  if (!modal.visible) return null;

  return (
    <ActionModal
      key={modal.contentId}
      modalText={modal.modalContent.modalText}
      hasDecision={modal.modalContent.hasDecision ?? false}
    />
  );
}

const open = (content: ModalContent) => {
  store.dispatch(setModalContent(content));
  store.dispatch(setModalActive(true));
};

describe("action modal", () => {
  let screen: ReactTestRenderer;

  const finishAnimations = () =>
    act(async () => {
      const pending = mockFinishAnimation;
      mockFinishAnimation = [];
      pending.forEach((finish) => finish());
    });

  const tap = async (label: string) => {
    const button = screen.root
      .findAllByType(PrimaryButton)
      .find((item) => item.props.children === label);
    if (!button) throw new Error(`No "${label}" button on screen`);
    // Do not wait for the handler, it only finishes together with the animation
    await act(async () => {
      button.props.onPress();
    });
  };

  const visibleText = () =>
    screen.root.findAllByType(ActionModal).map((item) => item.props.modalText);

  beforeEach(async () => {
    mockFinishAnimation = [];
    store.dispatch(setModalActive(false));
    await act(async () => {
      screen = create(
        <Provider store={store}>
          <ModalHost />
        </Provider>
      );
    });
  });

  it("does not run a declined action when a later modal is confirmed", async () => {
    const deleteAccount = jest.fn();

    await act(async () =>
      open({ modalText: "delete?", onConfirm: deleteAccount, hasDecision: true })
    );
    await tap("modal.no");
    await finishAnimations();
    expect(visibleText()).toEqual([]);

    await act(async () => open({ modalText: "invalid weight" }));
    await tap("modal.ok");
    await finishAnimations();

    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it("does not run a previous cancel handler either", async () => {
    const onCancel = jest.fn();

    await act(async () =>
      open({ modalText: "first", onCancel, hasDecision: true })
    );
    await tap("modal.yes");
    await finishAnimations();

    await act(async () =>
      open({ modalText: "second", onConfirm: jest.fn(), hasDecision: true })
    );
    await tap("modal.no");
    await finishAnimations();

    expect(onCancel).not.toHaveBeenCalled();
  });

  it("runs the confirmed action exactly once, even when tapped twice", async () => {
    const onConfirm = jest.fn();

    await act(async () =>
      open({ modalText: "delete?", onConfirm, hasDecision: true })
    );
    await tap("modal.yes");
    await tap("modal.yes");
    await finishAnimations();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(visibleText()).toEqual([]);
  });

  it("keeps a modal open that was opened by the confirm handler", async () => {
    const second = jest.fn();

    await act(async () =>
      open({
        modalText: "first",
        onConfirm: () => open({ modalText: "second", onConfirm: second }),
        hasDecision: true,
      })
    );
    await tap("modal.yes");
    await finishAnimations();
    expect(visibleText()).toEqual(["second"]);

    await tap("modal.ok");
    await finishAnimations();
    expect(second).toHaveBeenCalledTimes(1);
    expect(visibleText()).toEqual([]);
  });

  it("keeps a modal open that replaced the previous one while it was closing", async () => {
    const newHandler = jest.fn();

    await act(async () => open({ modalText: "first" }));
    await tap("modal.ok");
    await act(async () => open({ modalText: "error", onConfirm: newHandler }));
    await finishAnimations();
    expect(visibleText()).toEqual(["error"]);

    await tap("modal.ok");
    await finishAnimations();
    expect(newHandler).toHaveBeenCalledTimes(1);
  });
});
