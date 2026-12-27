import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import { VictoryPie } from "victory-native";
import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { t } from "i18next";

import { PrimaryText } from "@/components/texts";

import { color, CONTENT_MAX_WIDTH, fontFamily } from "@/utils/constants";
import { getDrinkShares } from "@/utils/drinkShares";
import {
  paragraphLargeFontSize,
  paragraphSmallFontSize,
  paragraphVerySmallFontSize,
} from "@/utils/constants/components/typography";
import {
  pieCornerRadius,
  pieInnerRadius,
  pieLabelMinPercent,
  pieLandscapeRatio,
  pieLegendDotSize,
  pieLegendGap,
  pieLegendMaxRows,
  pieMaxDiameter,
  piePadAngle,
} from "@/utils/constants/components/pieChart";

import { useDisplayUnits, useTodaysDrinks } from "@/hooks";

function Statistics() {
  const drinkHistory = useTodaysDrinks();
  const { displayTotalVolume, displayVolumeUnit } = useDisplayUnits();
  const [isLandscape, setIsLandscape] = useState(false);
  const [diameter, setDiameter] = useState(0);
  const [_, setIsFocused] = useState(false); // State to trigger rerender

  const radius = diameter / 2;

  const shares = getDrinkShares(drinkHistory);
  const totalQuantity = displayTotalVolume(drinkHistory);

  /** The sheet can be upright on a landscape screen, so the window says nothing */
  const handleOnLayoutWrapper = ({ nativeEvent }: LayoutChangeEvent) => {
    const { width, height } = nativeEvent.layout;
    setIsLandscape(width > height * pieLandscapeRatio);
  };

  /** The pie takes the room which the legend leaves */
  const handleOnLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const { width, height } = nativeEvent.layout;
    setDiameter(Math.min(width, height, pieMaxDiameter));
  };

  // Update state when screen is focused
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, [])
  );

  return (
    <View
      style={[styles.wrapper, isLandscape && styles.wrapperLandscape]}
      onLayout={handleOnLayoutWrapper}
    >
      <View style={styles.pieWrapper} onLayout={handleOnLayout}>
        {diameter > 0 && (
          <VictoryPie
            animate={{ easing: "exp", duration: 150 }}
            data={shares.map(({ label, percent }) => ({
              x: label,
              y: percent,
            }))}
            colorScale={shares.map((share) => share.color)}
            width={diameter}
            height={diameter}
            padding={0}
            radius={radius}
            innerRadius={radius * pieInnerRadius}
            labelRadius={(radius * (1 + pieInnerRadius)) / 2}
            cornerRadius={radius * pieCornerRadius}
            padAngle={shares.length > 1 ? piePadAngle : 0}
            labels={({ datum }) =>
              Math.round(datum.y) >= pieLabelMinPercent
                ? `${Math.round(datum.y)}%`
                : ""
            }
            style={{
              labels: {
                fontFamily: fontFamily.DEFAULT,
                fill: color.DARK_BLUE,
                fontSize: paragraphSmallFontSize,
                textAnchor: "middle",
                verticalAnchor: "middle",
              },
            }}
          />
        )}
        <View style={styles.total}>
          <View style={{ width: diameter * pieInnerRadius * 0.8 }}>
            <PrimaryText
              textAlign="center"
              numberOfLines={1}
              fontSize={paragraphLargeFontSize}
              color={color.BLUE}
            >
              {`${totalQuantity} ${t(displayVolumeUnit())}`}
            </PrimaryText>
            <PrimaryText
              textAlign="center"
              numberOfLines={2}
              fontSize={paragraphVerySmallFontSize}
            >
              {t("history.todayTotal")}
            </PrimaryText>
          </View>
        </View>
      </View>
      <View style={[styles.legend, isLandscape && styles.legendLandscape]}>
        {shares.map(({ typeID, label, percent, color: backgroundColor }) => (
          <View
            key={typeID}
            style={[
              styles.legendItem,
              isLandscape &&
                shares.length <= pieLegendMaxRows &&
                styles.legendItemFullWidth,
            ]}
          >
            <View style={[styles.legendDot, { backgroundColor }]} />
            <View style={styles.legendLabel}>
              <PrimaryText numberOfLines={1} fontSize={paragraphSmallFontSize}>
                {t(label)}
              </PrimaryText>
            </View>
            <PrimaryText fontSize={paragraphSmallFontSize} color={color.BLUE}>
              {`${Math.max(Math.round(percent), 1)}%`}
            </PrimaryText>
          </View>
        ))}
      </View>
    </View>
  );
}

export { Statistics };

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
  },
  wrapperLandscape: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: pieLegendGap * 4,
  },
  pieWrapper: {
    flex: 1,
    alignSelf: "stretch",
    marginTop: pieLegendGap,
    alignItems: "center",
    justifyContent: "center",
  },
  total: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: pieLegendGap / 2,
    paddingTop: pieLegendGap * 2,
  },
  legendLandscape: {
    flex: 1,
    paddingTop: 0,
  },
  legendItem: {
    width: "47%",
    flexDirection: "row",
    alignItems: "center",
    columnGap: pieLegendGap,
  },
  legendItemFullWidth: {
    width: "100%",
  },
  legendDot: {
    width: pieLegendDotSize,
    height: pieLegendDotSize,
    borderRadius: pieLegendDotSize / 2,
  },
  legendLabel: {
    flex: 1,
  },
});
