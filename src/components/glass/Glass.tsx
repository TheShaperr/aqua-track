import { useEffect, useState } from "react";
import { LayoutChangeEvent, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";

import {
  glassDelay,
  glassFaceDuration,
  glassMaxHeight,
  glassWaterDuration,
} from "@/utils/constants/components";
import {
  GLASS_VIEW,
  getFaceOffset,
  getWater,
  splash,
  type GlassMood,
} from "@/utils/glass";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

const VIEW_BOX = `${GLASS_VIEW.x} ${GLASS_VIEW.y} ${GLASS_VIEW.width} ${GLASS_VIEW.height}`;
const LINE_COLOR = "#00274d";
const LINE_WIDTH = 23;

interface GlassProps {
  /** From 0 (empty) to 1 (full) */
  level: number;
  mood: GlassMood;
}

/** The glass of the app icon, as large as the space it gets */
function Glass({ level, mood }: GlassProps) {
  const [scale, setScale] = useState(0);

  const shownLevel = useSharedValue(level);
  const faceOffset = useSharedValue(getFaceOffset(level));

  useEffect(() => {
    shownLevel.value = withDelay(
      glassDelay,
      withTiming(level, { duration: glassWaterDuration, easing: splash })
    );
    faceOffset.value = withDelay(
      glassDelay,
      withTiming(getFaceOffset(level), { duration: glassFaceDuration })
    );
  }, [level]);

  const waterProps = useAnimatedProps(() => ({
    d: getWater(shownLevel.value).path,
  }));
  const surfaceProps = useAnimatedProps(() => {
    const { y, rx, ry } = getWater(shownLevel.value);
    return { cy: y, rx, ry };
  });
  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: faceOffset.value * scale }],
  }));

  const handleOnLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const { width, height } = nativeEvent.layout;
    setScale(
      Math.min(
        width / GLASS_VIEW.width,
        Math.min(height, glassMaxHeight) / GLASS_VIEW.height
      )
    );
  };

  const size = {
    width: GLASS_VIEW.width * scale,
    height: GLASS_VIEW.height * scale,
  };

  return (
    <View style={styles.wrapper} pointerEvents="none" onLayout={handleOnLayout}>
      {scale > 0 && (
        <View style={size}>
          <Svg {...size} viewBox={VIEW_BOX}>
            <Defs>
              <LinearGradient id="line" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#003f7a" />
                <Stop offset="1" stopColor={LINE_COLOR} />
              </LinearGradient>
              <LinearGradient id="water" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#63caec" />
                <Stop offset="1" stopColor="#52b5e4" />
              </LinearGradient>
              <LinearGradient id="surface" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#36b0e3" />
                <Stop offset="1" stopColor="#66cdee" />
              </LinearGradient>
              <LinearGradient id="inside" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#ffffff" />
                <Stop offset="1" stopColor="#cfe4f9" />
              </LinearGradient>
            </Defs>
            {/* Shadow */}
            <Path
              fill="#8fb9e0"
              opacity={0.55}
              d="M700 604c120 2 224 22 210 46-60 80-150 172-222 222-20 14-50 18-70 18z"
            />
            {/* Inside */}
            <Ellipse cx={512} cy={227} rx={270} ry={103} fill="url(#inside)" />
            <Path
              fill="url(#inside)"
              d="M242 227 332 830a180 69 0 0 0 360 0l90-603z"
            />
            <AnimatedPath animatedProps={waterProps} fill="url(#water)" />
            <AnimatedEllipse
              animatedProps={surfaceProps}
              cx={512}
              fill="url(#surface)"
              stroke="url(#line)"
              strokeWidth={LINE_WIDTH}
            />
            {/* Reflection */}
            <Path
              fill="#ffffff"
              opacity={0.5}
              d="M285 300 322 320 400 860 362 838zM268 288 276 294 356 832 350 822z"
            />
            {/* Outline */}
            <Path
              fill="none"
              stroke="url(#line)"
              strokeWidth={LINE_WIDTH}
              strokeLinejoin="round"
              d="M242 227 332 830a180 69 0 0 0 360 0l90-603"
            />
            <Ellipse
              cx={512}
              cy={227}
              rx={270}
              ry={103}
              fill="none"
              stroke="url(#line)"
              strokeWidth={LINE_WIDTH}
            />
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, faceStyle]}>
            <Svg {...size} viewBox={VIEW_BOX}>
              <Face mood={mood} />
            </Svg>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

function Face({ mood }: { mood: GlassMood }) {
  return (
    <G fill="none" stroke={LINE_COLOR} strokeWidth={25} strokeLinecap="round">
      {mood === "tipsy" && (
        <G testID="cheeks" fill="#ff8f9c" stroke="none">
          <Ellipse cx={384} cy={746} rx={26} ry={16} />
          <Ellipse cx={641} cy={746} rx={26} ry={16} />
        </G>
      )}
      <Path d="M397 704a35.5 35.5 0 0 1 71 0" />
      {mood === "tipsy" ? (
        <Path testID="wink" d="M557 690h71" />
      ) : (
        <Path testID="eye" d="M557 704a35.5 35.5 0 0 1 71 0" />
      )}
      {/* Without the keys, the flat mouth would keep the missing stroke of the smile */}
      {mood === "thirsty" ? (
        <Path key="flat-mouth" testID="flat-mouth" d="M480 764h64" />
      ) : (
        <Path
          key="smile"
          testID="smile"
          fill={LINE_COLOR}
          stroke="none"
          d="M468 743h89a44.5 44.5 0 0 1-89 0z"
        />
      )}
    </G>
  );
}

export { Glass };

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
