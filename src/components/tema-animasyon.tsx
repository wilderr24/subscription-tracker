import { ReactNode, useEffect } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export const TEMA_SURE_MS = 220;
export const YUMUSAK_EGRI = Easing.out(Easing.cubic);

/**
 * Ekstra React state/re-render üretmeden ve gölge (elevation) maliyetine girmeden,
 * sabit bir dış kapsayıcı içindeki düz arka plan katmanını C++ UI thread'de yumuşakça geçirir.
 */
export function YumusakRenkKatmani({
  renk,
  kenarRenk,
  style,
  children,
}: {
  renk: string;
  kenarRenk?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const eskiRenk = useSharedValue(renk);
  const yeniRenk = useSharedValue(renk);
  const eskiKenar = useSharedValue(kenarRenk ?? "transparent");
  const yeniKenar = useSharedValue(kenarRenk ?? "transparent");
  const ilerleme = useSharedValue(1);

  useEffect(() => {
    const hedefKenar = kenarRenk ?? "transparent";
    if (yeniRenk.value === renk && yeniKenar.value === hedefKenar) return;

    const oran = ilerleme.value;
    eskiRenk.value = interpolateColor(oran, [0, 1], [eskiRenk.value, yeniRenk.value]);
    eskiKenar.value = interpolateColor(oran, [0, 1], [eskiKenar.value, yeniKenar.value]);

    yeniRenk.value = renk;
    yeniKenar.value = hedefKenar;
    ilerleme.value = 0;
    ilerleme.value = withTiming(1, {
      duration: TEMA_SURE_MS,
      easing: YUMUSAK_EGRI,
    });
  }, [renk, kenarRenk, eskiRenk, yeniRenk, eskiKenar, yeniKenar, ilerleme]);

  const duz = StyleSheet.flatten(style);
  const borderRadius = duz?.borderRadius ?? 0;
  const kenarKalinligi = kenarRenk ? (duz?.borderWidth ?? 1) : 0;

  const arkaStil = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(ilerleme.value, [0, 1], [eskiRenk.value, yeniRenk.value]),
    borderColor: kenarKalinligi
      ? interpolateColor(ilerleme.value, [0, 1], [eskiKenar.value, yeniKenar.value])
      : "transparent",
  }));

  return (
    <View style={[style, { overflow: "hidden" }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius,
            borderWidth: kenarKalinligi,
          },
          arkaStil,
        ]}
      />
      {children}
    </View>
  );
}
