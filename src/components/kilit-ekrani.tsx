import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo } from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDil } from "../lib/dil";
import { useKilit } from "../lib/kilit";
import { RenkPaleti, useTema } from "../lib/tema";

export default function KilitEkrani() {
  const { kilidiAc, dogrulaniyor } = useKilit();
  const { dil } = useDil();
  const { R, buyukGolge, koyuMu } = useTema();
  const en = dil === "en";
  const s = useMemo(() => stilleriOlustur(R, buyukGolge, koyuMu), [R, buyukGolge, koyuMu]);

  useEffect(() => {
    const zamanlayici = setTimeout(() => {
      kilidiAc();
    }, 250);
    return () => clearTimeout(zamanlayici);
  }, [kilidiAc]);

  return (
    <SafeAreaView style={s.kap}>
      <View style={s.halkaUst} />
      <View style={s.halkaAlt} />

      <View style={s.kart}>
        <View style={s.ikonHalka}>
          <Ionicons name="finger-print" size={42} color="#fff" />
        </View>
        <Text style={s.baslik}>
          {en ? "App Locked" : "Uygulama Kilitli"}
        </Text>
        <Text style={s.alt}>
          {en
            ? "Verify with Face ID, fingerprint, or device PIN to view your subscriptions and installments."
            : "Abonelik ve taksit verilerini görüntülemek için parmak izi, yüz tanıma veya ekran kilidinle doğrula."}
        </Text>

        <Pressable
          onPress={kilidiAc}
          disabled={dogrulaniyor}
          style={({ pressed }) => [
            s.buton,
            (pressed || dogrulaniyor) && { opacity: 0.82 },
          ]}
        >
          <Ionicons name="lock-open-outline" size={20} color="#fff" />
          <Text style={s.butonYazi}>
            {dogrulaniyor
              ? en
                ? "Verifying..."
                : "Doğrulanıyor..."
              : en
                ? "Unlock Now"
                : "Kilidi Aç"}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function stilleriOlustur(R: RenkPaleti, buyukGolge: ViewStyle, koyuMu: boolean) {
  return StyleSheet.create({
    kap: {
      flex: 1,
      backgroundColor: R.bg,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    halkaUst: {
      position: "absolute",
      width: 260,
      height: 260,
      borderRadius: 130,
      backgroundColor: R.ana,
      opacity: koyuMu ? 0.14 : 0.1,
      top: -70,
      right: -70,
    },
    halkaAlt: {
      position: "absolute",
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: R.taksit,
      opacity: koyuMu ? 0.12 : 0.1,
      bottom: -50,
      left: -60,
    },
    kart: {
      width: "100%",
      maxWidth: 380,
      backgroundColor: R.kart,
      borderRadius: 28,
      padding: 28,
      alignItems: "center",
      borderWidth: koyuMu ? 1 : 0,
      borderColor: R.cizgi,
      ...buyukGolge,
    },
    ikonHalka: {
      width: 84,
      height: 84,
      borderRadius: 28,
      backgroundColor: R.ana,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 18,
    },
    baslik: {
      color: R.yazi,
      fontSize: 24,
      fontWeight: "800",
    },
    alt: {
      color: R.soluk,
      fontSize: 13,
      textAlign: "center",
      lineHeight: 20,
      marginTop: 8,
      marginBottom: 24,
    },
    buton: {
      width: "100%",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: R.ana,
      borderRadius: 16,
      paddingVertical: 15,
    },
    butonYazi: {
      color: "#fff",
      fontSize: 16,
      fontWeight: "800",
    },
  });
}
