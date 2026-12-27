import { StyleSheet, View } from "react-native";
import { useCallback, useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useNavigation, ParamListBase } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";

import { MainHeader } from "@/components/MainHeader";
import { IntakeInfoCard } from "@/components/intakeCard/IntakeInfoCard";
import { SettingsButton } from "@/components/buttons";
import { FadeInOnFocus, GradientWrapper } from "@/components/wrappers";
import { PrimaryText } from "@/components/texts";
import { DrinkSummaryCard, TipCard } from "@/components/cards";
import { HydrationGlass } from "@/components/glass";
import { BottomSheet } from "@/components/modals";

import { Statistics } from "@/screens/Statistics";

import { MainRouteName } from "@/enums/routes/MainRouteName";

import { paragraphMediumFontSize } from "@/utils/constants/components/typography";
import { customTabBarSpace } from "@/utils/constants/components";
import { color, ONE_MIN } from "@/utils/constants";
import { ms } from "@/utils/scaling";
import { getTip } from "@/utils/tipManager";

import { usePeriodicRerender, useTodaysDrinks } from "@/hooks";

function RootScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const drinkHistory = useTodaysDrinks();

  const { t } = useTranslation();

  const [tipString, setTipString] = useState("Hmmm...");
  const [isStatisticsOpen, setIsStatisticsOpen] = useState(false);

  const hasDrinks = drinkHistory.length > 0;

  const openStatistics = () => setIsStatisticsOpen(true);
  const closeStatistics = useCallback(() => setIsStatisticsOpen(false), []);

  const handleOnPressTipCard = () => {
    setTipString(getTip());
  };

  useEffect(() => {
    setTipString(getTip());
  }, []);

  /** The day can end while the statistics are open */
  useEffect(() => {
    if (!hasDrinks) closeStatistics();
  }, [hasDrinks]);

  /**
   * Rerender component every minute
   * to update time until sober and
   * hydration percent to make sure it's
   * set back to 0% after midnight
   */
  usePeriodicRerender(true, ONE_MIN);

  return (
    <GradientWrapper style={styles.screen}>
      <View style={styles.wrapper}>
        <View style={styles.headerWrapper}>
          <View style={styles.header}>
            <MainHeader />
          </View>
          <SettingsButton
            onPress={() => navigation.navigate(MainRouteName.Settings)}
          ></SettingsButton>
        </View>
        <View style={styles.totalIntakeWrapper}>
          <IntakeInfoCard></IntakeInfoCard>
        </View>
        <View style={styles.glassWrapper}>
          <HydrationGlass onPress={hasDrinks ? openStatistics : undefined} />
        </View>
        <FadeInOnFocus
          key={hasDrinks ? "summary" : "tip"}
          style={styles.contentWrapper}
        >
          {hasDrinks ? (
            <DrinkSummaryCard onPress={openStatistics} />
          ) : (
            <TipCard onPress={handleOnPressTipCard}>
              <PrimaryText
                color={color.BLUE}
                fontSize={paragraphMediumFontSize}
              >
                {t(tipString)}
              </PrimaryText>
            </TipCard>
          )}
        </FadeInOnFocus>
        {hasDrinks && isStatisticsOpen && (
          <BottomSheet onClose={closeStatistics}>
            <Statistics />
          </BottomSheet>
        )}
        <StatusBar style="auto" />
      </View>
    </GradientWrapper>
  );
}

export { RootScreen };

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  wrapper: {
    width: "90%",
    left: "5%",
    height: "100%",
  },
  headerWrapper: {
    height: "10%",
    justifyContent: "center",
  },
  /** In the middle of the screen, without running into the settings button */
  header: {
    ...StyleSheet.absoluteFill,
    justifyContent: "center",
    marginHorizontal: ms(52),
  },
  totalIntakeWrapper: {
    height: "10%",
    justifyContent: "center",
    alignItems: "center",
  },
  /** The glass takes the room which the card leaves, up to the edge of the screen */
  glassWrapper: {
    flex: 1,
    marginHorizontal: "-5%",
  },
  contentWrapper: {
    alignItems: "center",
    marginTop: ms(10),
    marginBottom: customTabBarSpace,
  },
});
