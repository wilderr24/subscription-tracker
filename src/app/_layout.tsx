import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import KarsilamaEkrani from "../components/karsilama";
import KilitEkrani from "../components/kilit-ekrani";
import { BildirimProvider } from "../lib/bildirim";
import { DilProvider } from "../lib/dil";
import { FiyatProvider } from "../lib/fiyatlar";
import { KilitProvider, useKilit } from "../lib/kilit";
import { KurProvider } from "../lib/kur";
import { SubsProvider, useSubs } from "../lib/store";
import { TemaProvider, useTema } from "../lib/tema";

function AnaAkim() {
  const { profilYuklendi, karsilamaTamam } = useSubs();
  const { kilitli, yuklendi: kilitYuklendi } = useKilit();
  const { R, koyuMu } = useTema();

  if (!profilYuklendi || !kilitYuklendi) {
    return <View style={{ flex: 1, backgroundColor: R.bg }} />;
  }

  if (kilitli) {
    return (
      <>
        <StatusBar style={koyuMu ? "light" : "dark"} />
        <KilitEkrani />
      </>
    );
  }

  if (!karsilamaTamam) {
    return (
      <>
        <StatusBar style={koyuMu ? "light" : "dark"} />
        <KarsilamaEkrani />
      </>
    );
  }

  return (
    <>
      <StatusBar style={koyuMu ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: R.bg },
        }}
      >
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
    <TemaProvider>
      <DilProvider>
        <KilitProvider>
          <KurProvider>
            <SubsProvider>
              <FiyatProvider>
                <BildirimProvider>
                  <AnaAkim />
                </BildirimProvider>
              </FiyatProvider>
            </SubsProvider>
          </KurProvider>
        </KilitProvider>
      </DilProvider>
    </TemaProvider>
  );
}
