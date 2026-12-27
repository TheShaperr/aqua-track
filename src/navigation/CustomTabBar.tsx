import { useEffect, useState } from "react";
import { View, Pressable, StyleSheet, ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { TabNavigationState, ParamListBase } from "@react-navigation/native";
import { BottomTabNavigationEventMap } from "@react-navigation/bottom-tabs";
import { NavigationHelpers } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScaledSheet } from "@/utils/scaling";

import { WaterDropButton } from "@/components/navigation";

import { color, CONTENT_MAX_WIDTH, shadow, fontFamily } from "@/utils/constants";
import {
  customTabBarFontSize,
  customTabBarRadius,
  tabHighlightDuration,
} from "@/utils/constants/components";

import { DrinkRouteName } from "@/enums/routes/DrinkRouteName";
import { MainRouteName } from "@/enums/routes/MainRouteName";

interface CustomTabBarProps {
  state: TabNavigationState<ParamListBase>;
  navigation: NavigationHelpers<ParamListBase, BottomTabNavigationEventMap>;
}

interface TabLayout {
  x: number;
  width: number;
}

const highlightTiming = { duration: tabHighlightDuration };

/** Background of the focused tab, moves from one tab to the other */
function TabHighlight({ x, width }: TabLayout) {
  const shownX = useSharedValue(x);

  useEffect(() => {
    shownX.value = withTiming(x, highlightTiming);
  }, [x]);

  const positionStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shownX.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[scaledStyles.highlight, { width }, positionStyle]}
    >
      <View style={[styles.container, styles.focused]} />
    </Animated.View>
  );
}

function TabLabel({ label, isFocused }: { label: string; isFocused: boolean }) {
  const colorStyle = useAnimatedStyle(() => ({
    color: withTiming(isFocused ? color.WHITE : color.LIGHTBLUE, highlightTiming),
  }));

  return (
    <Animated.Text
      numberOfLines={1}
      adjustsFontSizeToFit
      style={[scaledStyles.text, { fontSize: customTabBarFontSize }, colorStyle]}
    >
      {label}
    </Animated.Text>
  );
}

function CustomTabBar({ state, navigation }: CustomTabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const [tabLayouts, setTabLayouts] = useState<Record<string, TabLayout>>({});
  const focusedLayout = tabLayouts[state.routes[state.index]?.name ?? ""];

  return (
    <View
      pointerEvents="box-none"
      style={[
        scaledStyles.navigationBarWrapper,
        { left: insets.left, right: insets.right },
      ]}
    >
      <View style={[{ flexDirection: "row" }, scaledStyles.navigationBar]}>
        {focusedLayout && <TabHighlight {...focusedLayout} />}
        {state.routes.map((route, index) => {
          let label = "";

          switch (route.name) {
            case MainRouteName.Home:
              label = t("tabBar.home");
              break;
            case MainRouteName.History:
              label = t("tabBar.history");
              break;
          }

          const isFocused = state.index === index;

          const onPress = () => {
            if (!isFocused) {
              if (route.name === DrinkRouteName.DrinkInput) {
                navigation.navigate(DrinkRouteName.DrinkSelection); // Update the navigation target for AddDrink
              } else {
                navigation.navigate(route.name);
              }
            }
          };

          // Render the WaterDropButton for the AddDrink tab
          if (route.name === DrinkRouteName.DrinkInput) {
            return (
              <WaterDropButton
                style={scaledStyles.waterDropButton as ViewStyle}
                key={label}
                onPress={onPress}
              />
            );
          } else {
            // Render standard button for other tabs
            return (
              <Pressable
                key={label}
                onPress={onPress}
                style={scaledStyles.wrapper}
                onLayout={({ nativeEvent }) => {
                  const { x, width } = nativeEvent.layout;
                  setTabLayouts((layouts) => ({
                    ...layouts,
                    [route.name]: { x, width },
                  }));
                }}
              >
                <View
                  style={[
                    styles.container,
                    // Until the size of the tabs is known
                    isFocused && !focusedLayout && styles.focused,
                  ]}
                >
                  <TabLabel label={label} isFocused={isFocused} />
                </View>
              </Pressable>
            );
          }
        })}
      </View>
    </View>
  );
}

export { CustomTabBar };

const scaledStyles = ScaledSheet.create({
  wrapper: {
    flex: 1,
    padding: "9@ms",
  },
  highlight: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    padding: "9@ms",
  },
  navigationBarWrapper: {
    position: "absolute",
    bottom: "10@ms",
    alignItems: "center",
  },
  navigationBar: {
    backgroundColor: color.WHITE,
    ...shadow,
    borderRadius: customTabBarRadius,
    height: "60@ms",
    width: "90%",
    maxWidth: CONTENT_MAX_WIDTH,
  },
  text: {
    fontFamily: fontFamily.DEFAULT,
    textTransform: "uppercase",
  },
  waterDropButton: {
    bottom: "39@ms",
  },
});

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: "100%",
    borderRadius: customTabBarRadius,
    paddingHorizontal: "5%",
    justifyContent: "center",
    alignItems: "center",
  },
  focused: {
    backgroundColor: color.LIGHTBLUE,
  },
});
