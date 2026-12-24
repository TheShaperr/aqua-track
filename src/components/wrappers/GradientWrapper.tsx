import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient, LinearGradientProps } from "expo-linear-gradient";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { color } from "@/utils/constants";

/**
 * Colors property of the
 * LinearGradientProps component
 * must be omitted so that the colors
 * cannot be set over props spread
 *
 * The background fills the screen, but the content stays clear of the camera
 * and the clock, which are at the side on the iPhone Duo.
 */
function GradientWrapper({
  children,
  ...props
}: Omit<LinearGradientProps, "colors">) {
  // Null in App.tsx, where the wrapper is only the background of the whole app
  const insets = useContext(SafeAreaInsetsContext);

  return (
    <LinearGradient
      colors={[
        color.APP_PRIMARY_BACKGROUND_FIRST_GRADIENT,
        color.APP_PRIMARY_BACKGROUND_SECOND_GRADIENT,
      ]}
      {...props}
    >
      <View
        style={[
          styles.content,
          { marginLeft: insets?.left, marginRight: insets?.right },
        ]}
      >
        {/* A wrapper inside of this one must not add the space again */}
        <SafeAreaInsetsContext.Provider
          value={insets && { ...insets, left: 0, right: 0 }}
        >
          {children}
        </SafeAreaInsetsContext.Provider>
      </View>
    </LinearGradient>
  );
}

export { GradientWrapper };

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
});
