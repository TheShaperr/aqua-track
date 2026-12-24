/** Only the parts used in the tests, the package itself ships without types */
declare module "react-test-renderer" {
  import { ComponentType, ReactElement } from "react";

  export interface ReactTestInstance {
    findAllByType<P>(type: ComponentType<P>): { props: P }[];
  }

  export interface ReactTestRenderer {
    root: ReactTestInstance;
    unmount(): void;
  }

  export function create(element: ReactElement): ReactTestRenderer;
  export function act(callback: () => void | Promise<void>): Promise<void>;
}
