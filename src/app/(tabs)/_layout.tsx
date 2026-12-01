import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type {
  BottomTabSceneInterpolationProps,
  TransitionSpec,
} from "expo-router/build/react-navigation/bottom-tabs/types";
import { Easing } from "react-native";
import { useDil } from "../../lib/dil";
import { useTema } from "../../lib/tema";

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
  const { R } = useTema();
  const { dil } = useDil();
  const en = dil === "en";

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
          title: en ? "Home" : "Ana Sayfa",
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
          title: en ? "Installments" : "Taksitler",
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
          title: en ? "Expenses" : "Giderler",
          sceneStyle: { backgroundColor: R.giderBg },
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
          title: en ? "Catalog" : "Güncel",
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
          title: en ? "Settings" : "Ayarlar",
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
