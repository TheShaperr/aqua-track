import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Statistics } from "@/screens/Statistics";

import { color } from "@/utils/constants";
import { sheetPaddingBottom, sheetPaddingTop } from "@/utils/constants/components";

import { useTodaysDrinks } from "@/hooks";

/** Content of the system's sheet, which AppNavigation sets up */
function StatisticsSheet() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const hasDrinks = useTodaysDrinks().length > 0;
  const hadDrinks = useRef(false);

  /** The day can end while the statistics are open */
  useEffect(() => {
    if (hadDrinks.current && !hasDrinks) navigation.goBack();
    hadDrinks.current = hasDrinks;
  }, [hasDrinks]);

  return (
    <LinearGradient
      colors={[color.WHITE, color.GRADIENT_DARKER_BLUE]}
      style={[
        styles.sheet,
        {
          paddingTop: sheetPaddingTop,
          paddingBottom: Math.max(insets.bottom, sheetPaddingBottom),
        },
      ]}
    >
      <View style={styles.content}>
        <Statistics />
      </View>
    </LinearGradient>
  );
}

export { StatisticsSheet };

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
  },
  content: {
    flex: 1,
    width: "90%",
    alignSelf: "center",
    alignItems: "center",
  },
});
