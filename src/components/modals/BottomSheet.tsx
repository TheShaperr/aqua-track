import { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import { color } from "@/utils/constants";
import {
  bottomSheetCloseDistance,
  bottomSheetCloseVelocity,
  bottomSheetDuration,
  bottomSheetHeight,
  bottomSheetHeightLandscape,
  bottomSheetRadius,
} from "@/utils/constants/components";
import { ScaledSheet } from "@/utils/scaling";

interface BottomSheetProps {
  /** Called when the sheet has left the screen */
  onClose: () => void;
  children: React.ReactNode;
}

/** Slides in from the bottom. Closes by a tap beside it or by dragging it down. */
function BottomSheet({ onClose, children }: BottomSheetProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const sheetHeight =
    height * (width > height ? bottomSheetHeightLandscape : bottomSheetHeight);

  /** How far the sheet is below its final place */
  const offset = useRef(new Animated.Value(sheetHeight)).current;

  const slideTo = (toValue: number, callback?: () => void) =>
    Animated.timing(offset, {
      toValue,
      duration: bottomSheetDuration,
      useNativeDriver: true,
    }).start(callback);

  const close = () => slideTo(sheetHeight, onClose);

  useEffect(() => slideTo(0), []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        // Before the chart takes the touch
        onMoveShouldSetPanResponderCapture: (_, { dx, dy }) =>
          dy > 5 && dy > Math.abs(dx),
        onPanResponderMove: (_, { dy }) => offset.setValue(Math.max(0, dy)),
        onPanResponderRelease: (_, { dy, vy }) =>
          dy > bottomSheetCloseDistance || vy > bottomSheetCloseVelocity
            ? close()
            : slideTo(0),
        onPanResponderTerminate: () => slideTo(0),
      }),
    [sheetHeight, onClose]
  );

  return (
    <Modal
      transparent
      visible
      onRequestClose={close}
      supportedOrientations={["portrait", "landscape"]}
    >
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: offset.interpolate({
              inputRange: [0, sheetHeight],
              outputRange: [1, 0],
              extrapolate: "clamp",
            }),
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel={t("button.back")}
          onPress={close}
        />
      </Animated.View>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.sheet,
          { height: sheetHeight, transform: [{ translateY: offset }] },
        ]}
      >
        <LinearGradient
          colors={[color.WHITE, color.GRADIENT_DARKER_BLUE]}
          style={[
            styles.content,
            {
              paddingBottom: Math.max(insets.bottom, bottomSheetRadius),
              paddingLeft: insets.left,
              paddingRight: insets.right,
            },
          ]}
        >
          <View style={scaledStyles.handle} />
          <View style={styles.children}>{children}</View>
        </LinearGradient>
      </Animated.View>
    </Modal>
  );
}

export { BottomSheet };

const scaledStyles = ScaledSheet.create({
  handle: {
    width: "40@ms",
    height: "5@ms",
    marginVertical: "12@ms",
    borderRadius: "3@ms",
    alignSelf: "center",
    backgroundColor: color.LIGHTBLUE,
  },
});

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 48, 97, 0.25)",
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    borderTopLeftRadius: bottomSheetRadius,
    borderTopRightRadius: bottomSheetRadius,
  },
  children: {
    flex: 1,
    width: "90%",
    alignSelf: "center",
    alignItems: "center",
  },
});
