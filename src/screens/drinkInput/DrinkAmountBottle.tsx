import { View, StyleSheet, useWindowDimensions } from "react-native";

import { shadow, color } from "@/utils/constants";
import {
  drinkAmountBorderWidth,
  drinkAmountRadius,
} from "@/utils/constants/components/drinks";
import { ScaledSheet } from "@/utils/scaling";

interface DrinkAmountBottleProps {
  heightVal: number;
  liquidColor: string;
}

/** Stays a bottle on short and wide windows as well */
const getMaxWidth = (windowHeight: number) =>
  Math.min(400, windowHeight * 0.31);

function DrinkAmountBottle({ heightVal, liquidColor }: DrinkAmountBottleProps) {
  const { height } = useWindowDimensions();

  return (
    <View style={[styles.glass, { maxWidth: getMaxWidth(height) }]}>
      <View
        style={[
          scaledStyles.liquid,
          { height: `${(heightVal / 100) * 90}%` },
          { backgroundColor: liquidColor },
        ]}
      ></View>
    </View>
  );
}

export { DrinkAmountBottle };

const scaledStyles = ScaledSheet.create({
  liquid: {
    position: "absolute",
    bottom: "10@ms",
    left: "5%",
    width: "90%",
    borderRadius: "8@ms",
  },
});

const styles = StyleSheet.create({
  glass: {
    ...shadow,
    width: "60%",
    height: "90%",
    borderColor: color.DARK_BLUE,
    borderBottomWidth: drinkAmountBorderWidth,
    borderLeftWidth: drinkAmountBorderWidth,
    borderRightWidth: drinkAmountBorderWidth,
    borderTopLeftRadius: drinkAmountBorderWidth,
    borderTopRightRadius: drinkAmountBorderWidth,
    borderBottomRightRadius: drinkAmountRadius,
    borderBottomLeftRadius: drinkAmountRadius,
  },
});
