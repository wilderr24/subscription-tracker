import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import KarsilamaEkrani from "../components/karsilama";
import { BildirimProvider } from "../lib/bildirim";
import { FiyatProvider } from "../lib/fiyatlar";
import { SubsProvider, useSubs } from "../lib/store";
import { R } from "../lib/tema";

function AnaAkim() {
  const { profilYuklendi, karsilamaTamam } = useSubs();

  if (!profilYuklendi) {
    return <View style={{ flex: 1, backgroundColor: R.bg }} />;
  }

  if (!karsilamaTamam) {
    return (
      <>
        <StatusBar style="dark" />
        <KarsilamaEkrani />
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="ekle" options={{ presentation: "modal" }} />
        <Stack.Screen name="duzenle" options={{ presentation: "modal" }} />
        <Stack.Screen name="ozel" options={{ presentation: "modal" }} />
        <Stack.Screen name="taksit-ekle" options={{ presentation: "modal" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SubsProvider>
      <FiyatProvider>
        <BildirimProvider>
          <AnaAkim />
        </BildirimProvider>
      </FiyatProvider>
    </SubsProvider>
  );
}
