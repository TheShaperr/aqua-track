import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useTranslation } from "react-i18next";
import { EdgeInsets } from "react-native-safe-area-context";

import { color, CONTENT_MAX_WIDTH, fontFamily } from "@/utils/constants";
import {
  historyBottomFontSize,
  historyBottomLineBorderTopWidth,
  historyBottomLineHeight,
  historyBottomTextIndent,
} from "@/utils/constants/components/history";

import { useDisplayUnits } from "@/hooks";

interface HistoryBottomProps {
  totalDrinkQuantityToday: number;
  /** Space beside the content, which the line covers as well */
  insets: EdgeInsets;
}

function HistoryBottom({
  totalDrinkQuantityToday,
  insets,
}: HistoryBottomProps) {
  const { t } = useTranslation();

  const { displayVolumeUnit } = useDisplayUnits();

  return (
    <>
      <LinearGradient
        colors={[color.GRADIENT_LIGHTER_BLUE, color.GRADIENT_DARKER_BLUE]}
        style={{ marginLeft: -insets.left, marginRight: -insets.right }}
      >
        <View style={styles.bottomLine}></View>
      </LinearGradient>
      <View style={styles.bottomSection}>
        <Text style={styles.bottomText}>{`${t("history.todayTotal")}:`}</Text>
        <Text style={styles.bottomValue}>{`${totalDrinkQuantityToday} ${t(
          displayVolumeUnit()
        )}`}</Text>
      </View>
    </>
  );
}

export { HistoryBottom };

const styles = StyleSheet.create({
  bottomLine: {
    width: "100%",
    height: historyBottomLineHeight,
    borderTopWidth: historyBottomLineBorderTopWidth,
    borderColor: color.DARK_BLUE,
  },
  bottomSection: {
    width: "90%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: historyBottomTextIndent / 2,
  },
  bottomText: {
    fontFamily: fontFamily.DEFAULT,
    fontSize: historyBottomFontSize,
    color: color.DARK_BLUE,
  },
  bottomValue: {
    fontFamily: fontFamily.DEFAULT,
    fontSize: historyBottomFontSize,
    color: color.DARK_BLUE,
  },
});
