import { act, create } from "react-test-renderer";
import { Provider } from "react-redux";

import store from "@/store";

/** Renders a hook inside the redux store of the app and returns its latest result */
export const renderHook = async <T,>(useHook: () => T) => {
  const result = {} as { current: T };

  function Host() {
    result.current = useHook();
    return null;
  }

  await act(async () => {
    create(
      <Provider store={store}>
        <Host />
      </Provider>
    );
  });

  return result;
};
