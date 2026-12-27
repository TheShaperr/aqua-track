import { ReactNode, useCallback } from "react";
import { StyleProp, ViewStyle } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { cardFadeDuration, glassDelay } from "@/utils/constants/components";

interface FadeInOnFocusProps {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * New content fades in when the user is on the screen and can see it.
 * Give it another key when the content is replaced
 */
function FadeInOnFocus({ style, children }: FadeInOnFocusProps) {
  const opacity = useSharedValue(0);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useFocusEffect(
    useCallback(() => {
      opacity.value = withDelay(
        glassDelay,
        withTiming(1, { duration: cardFadeDuration })
      );
    }, [])
  );

  return <Animated.View style={[style, fadeStyle]}>{children}</Animated.View>;
}

export { FadeInOnFocus };
