const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const serverPath = path.join(__dirname, "server") + path.sep;
const serverFolder = new RegExp(`^${serverPath.replace(/\W/g, "\\$&")}`);

module.exports = (() => {
  const config = getDefaultConfig(__dirname);

  const { transformer, resolver } = config;

  config.transformer = {
    ...transformer,
    babelTransformerPath: require.resolve("react-native-svg-transformer"),
  };
  config.resolver = {
    ...resolver,
    assetExts: resolver.assetExts.filter((ext) => ext !== "svg"),
    sourceExts: [...resolver.sourceExts, "svg"],
    /** The server is a project of its own */
    blockList: [resolver.blockList ?? [], serverFolder].flat(),
    /**
     * Resolve firebase without package exports. Otherwise "@firebase/app" is
     * bundled twice (esm and cjs) and auth is registered in the wrong copy.
     */
    resolveRequest: (context, moduleName, platform) => {
      const isFirebase = /^@?firebase\//.test(moduleName);

      return context.resolveRequest(
        isFirebase
          ? { ...context, unstable_enablePackageExports: false }
          : context,
        moduleName,
        platform
      );
    },
  };

  return config;
})();
