import { afterEach } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider } from "react-redux";

import store from "@/store";

let renderers: ReactTestRenderer[] = [];

/** Unmount everything, so that no timers keep running after the tests */
afterEach(async () => {
  await act(async () => renderers.forEach((renderer) => renderer.unmount()));
  renderers = [];
});

/** Renders a hook inside the redux store of the app and returns its latest result */
export const renderHook = async <T,>(useHook: () => T) => {
  const result = {} as { current: T };

  function Host() {
    result.current = useHook();
    return null;
  }

  await act(async () => {
    renderers.push(
      create(
        <Provider store={store}>
          <Host />
        </Provider>
      )
    );
  });

  return result;
};
