import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Easing } from "react-native";
import type {
  BottomTabSceneInterpolationProps,
  TransitionSpec,
} from "expo-router/build/react-navigation/bottom-tabs/types";
import { R } from "../../lib/tema";

// Sabit referans: Her render'da yeniden oluşturulup animasyonu sıfırlamasın diye modül düzeyinde tanımlandı
const SEKME_GECIS_SPEC: TransitionSpec = {
  animation: "timing",
  config: {
    duration: 210,
    easing: Easing.out(Easing.cubic),
  },
};

function sekmeStilInterpolator({ current }: BottomTabSceneInterpolationProps) {
  return {
    sceneStyle: {
      opacity: current.progress.interpolate({
        inputRange: [-1, 0, 1],
        outputRange: [0, 1, 0],
      }),
      transform: [
        {
          translateX: current.progress.interpolate({
            inputRange: [-1, 0, 1],
            outputRange: [-14, 0, 14],
          }),
        },
      ],
    },
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      detachInactiveScreens={false}
      screenOptions={{
        headerShown: false,
        lazy: false,
        animation: "shift",
        transitionSpec: SEKME_GECIS_SPEC,
        sceneStyleInterpolator: sekmeStilInterpolator,
        sceneStyle: { backgroundColor: R.bg },
        tabBarActiveTintColor: R.ana,
        tabBarInactiveTintColor: R.soluk,
        tabBarLabelStyle: { fontWeight: "700", fontSize: 11 },
        tabBarStyle: {
          height: 66,
          paddingTop: 7,
          paddingBottom: 9,
          backgroundColor: R.kart,
          borderTopWidth: 1,
          borderTopColor: R.cizgi,
          elevation: 14,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Ana Sayfa",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? "grid" : "grid-outline"}
              size={size - 1}
              color={focused ? R.ana : R.soluk}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="taksitler"
        options={{
          title: "Taksitler",
          tabBarActiveTintColor: R.taksit,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? "card" : "card-outline"}
              size={size}
              color={focused ? R.taksit : R.soluk}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="harcamalar"
        options={{
          title: "Giderler",
          sceneStyle: { backgroundColor: "#EAF3FC" },
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? "pie-chart" : "pie-chart-outline"}
              size={size}
              color={focused ? R.ana : R.soluk}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="guncel"
        options={{
          title: "Güncel",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? "pricetags" : "pricetags-outline"}
              size={size - 1}
              color={focused ? R.ana : R.soluk}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ayarlar"
        options={{
          title: "Ayarlar",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name={focused ? "settings" : "settings-outline"}
              size={size - 1}
              color={focused ? R.ana : R.soluk}
            />
          ),
        }}
      />
    </Tabs>
  );
}
