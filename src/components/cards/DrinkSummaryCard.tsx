import { Pressable, StyleSheet, View } from "react-native";
import { VictoryPie } from "victory-native";
import { useTranslation } from "react-i18next";

import { PrimaryText } from "@/components/texts";

import { color, CONTENT_MAX_WIDTH, shadow } from "@/utils/constants";
import {
  piePadAngle,
  pieInnerRadius,
  summaryDotSize,
  summaryMaxDrinks,
  summaryPieDiameter,
  summaryRadius,
} from "@/utils/constants/components";
import {
  paragraphLargeFontSize,
  paragraphSmallFontSize,
  paragraphVerySmallFontSize,
} from "@/utils/constants/components/typography";
import { getDrinkShares } from "@/utils/drinkShares";
import { ms, ScaledSheet } from "@/utils/scaling";

import { useDisplayUnits, useTodaysDrinks } from "@/hooks";

interface DrinkSummaryCardProps {
  onPress: () => void;
}

/** Short version of the statistics */
function DrinkSummaryCard({ onPress }: DrinkSummaryCardProps) {
  const { t } = useTranslation();
  const drinkHistory = useTodaysDrinks();
  const { displayTotalVolume, displayVolumeUnit } = useDisplayUnits();

  const shares = getDrinkShares(drinkHistory);
  const radius = summaryPieDiameter / 2;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [scaledStyles.card, pressed && styles.pressed]}
    >
      {/* The chart would keep the touches for itself */}
      <View pointerEvents="none">
        <VictoryPie
          data={shares.map(({ label, percent }) => ({ x: label, y: percent }))}
          colorScale={shares.map((share) => share.color)}
          width={summaryPieDiameter}
          height={summaryPieDiameter}
          padding={0}
          radius={radius}
          innerRadius={radius * pieInnerRadius}
          padAngle={shares.length > 1 ? piePadAngle : 0}
          labels={() => ""}
        />
      </View>
      <View style={styles.total}>
        <PrimaryText
          numberOfLines={1}
          fontSize={paragraphLargeFontSize}
          color={color.BLUE}
        >
          {`${displayTotalVolume(drinkHistory)} ${t(displayVolumeUnit())}`}
        </PrimaryText>
        <PrimaryText numberOfLines={2} fontSize={paragraphVerySmallFontSize}>
          {t("history.todayTotal")}
        </PrimaryText>
      </View>
      <View style={styles.legend}>
        {shares
          .slice(0, summaryMaxDrinks)
          .map(({ typeID, label, percent, color: backgroundColor }) => (
            <View key={typeID} style={scaledStyles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor }]} />
              <View style={styles.legendLabel}>
                <PrimaryText
                  numberOfLines={1}
                  fontSize={paragraphSmallFontSize}
                >
                  {t(label)}
                </PrimaryText>
              </View>
              <PrimaryText fontSize={paragraphSmallFontSize} color={color.BLUE}>
                {`${Math.max(Math.round(percent), 1)}%`}
              </PrimaryText>
            </View>
          ))}
      </View>
    </Pressable>
  );
}

export { DrinkSummaryCard };

const scaledStyles = ScaledSheet.create({
  card: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    minHeight: "92@ms",
    flexDirection: "row",
    alignItems: "center",
    columnGap: "12@ms",
    paddingHorizontal: "16@ms",
    paddingVertical: "12@ms",
    borderRadius: summaryRadius,
    backgroundColor: color.WHITE,
    ...shadow,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: "6@ms",
  },
});

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
  total: {
    flex: 1,
  },
  legend: {
    flex: 1.4,
    rowGap: ms(2),
  },
  legendDot: {
    width: summaryDotSize,
    height: summaryDotSize,
    borderRadius: summaryDotSize / 2,
  },
  legendLabel: {
    flex: 1,
  },
});
