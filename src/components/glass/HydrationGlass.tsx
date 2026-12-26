import { useCallback, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useTranslation } from "react-i18next";

import { Glass } from "@/components/glass/Glass";

import { getGlassMood } from "@/utils/glass";

import { useHydration } from "@/hooks";

interface HydrationGlassProps {
  /** Without it, the glass can't be pressed */
  onPress?: (() => void) | undefined;
}

/** Glass which is as full as the daily goal is reached */
function HydrationGlass({ onPress }: HydrationGlassProps) {
  const { t } = useTranslation();
  const { hydrationLevelInPercent, isTipsy } = useHydration();
  const [shownPercent, setShownPercent] = useState(hydrationLevelInPercent);

  /** The water moves when the user is back and can see it */
  useFocusEffect(
    useCallback(() => {
      setShownPercent(hydrationLevelInPercent);
    }, [hydrationLevelInPercent])
  );

  return (
    <Pressable
      style={styles.wrapper}
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : "image"}
      accessibilityLabel={`${t("home.header")}: ${hydrationLevelInPercent}%`}
    >
      <Glass
        level={shownPercent / 100}
        mood={getGlassMood(shownPercent, isTipsy)}
      />
    </Pressable>
  );
}

export { HydrationGlass };

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
});
