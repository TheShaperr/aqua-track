import { describe, expect, it } from "@jest/globals";

import packageJson from "../../package.json";

describe("build scripts", () => {
  const easScripts = Object.entries(packageJson.scripts).filter(([name]) =>
    name.startsWith("build-")
  );

  it("does not install eas-cli with the app", () => {
    expect(packageJson.dependencies).not.toHaveProperty("eas-cli");
    expect(packageJson.devDependencies).not.toHaveProperty("eas-cli");
  });

  it("has build scripts to check", () => {
    expect(easScripts.length).toBeGreaterThan(0);
  });

  it.each(easScripts)("%s runs eas-cli through npx", (_name, command) => {
    expect(command).toMatch(/^npx eas-cli@latest build /);
  });
});
