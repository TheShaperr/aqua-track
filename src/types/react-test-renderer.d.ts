/** Only the parts used in the tests, the package itself ships without types */
declare module "react-test-renderer" {
  import { ComponentType, ReactElement } from "react";

  export interface ReactTestInstance<P = Record<string, unknown>> {
    type: unknown;
    props: P;
    parent: ReactTestInstance | null;
    findAllByType<P>(type: ComponentType<P>): ReactTestInstance<P>[];
    findAllByProps(props: object): ReactTestInstance[];
  }

  export interface ReactTestRenderer {
    root: ReactTestInstance;
    update(element: ReactElement): void;
    unmount(): void;
  }

  export function create(element: ReactElement): ReactTestRenderer;
  export function act(callback: () => void | Promise<void>): Promise<void>;
}
