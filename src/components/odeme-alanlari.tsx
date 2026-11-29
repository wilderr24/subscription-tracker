import { Ionicons } from "@expo/vector-icons";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { AYLAR_KISA, OdemePeriyodu } from "../lib/store";
import { R, golge } from "../lib/tema";

const HIZLI_SURELER = ["3", "6", "12", "24"];

export function PeriyotSecici({
  deger,
  onDegistir,
}: {
  deger: OdemePeriyodu;
  onDegistir: (yeni: OdemePeriyodu) => void;
}) {
  return (
    <View>
      <Text style={s.etiket}>Ödeme periyodu</Text>
      <View style={s.segmentKap}>
        <Pressable
          onPress={() => onDegistir("aylik")}
          style={[s.segmentButon, deger === "aylik" && s.segmentAktif]}
        >
          <Ionicons
            name="calendar-outline"
            size={17}
            color={deger === "aylik" ? "#fff" : R.yazi}
          />
          <Text style={[s.segmentYazi, deger === "aylik" && s.segmentYaziAktif]}>Aylık</Text>
        </Pressable>
        <Pressable
          onPress={() => onDegistir("yillik")}
          style={[s.segmentButon, deger === "yillik" && s.segmentAktif]}
        >
          <Ionicons
            name="repeat-outline"
            size={17}
            color={deger === "yillik" ? "#fff" : R.yazi}
          />
          <Text style={[s.segmentYazi, deger === "yillik" && s.segmentYaziAktif]}>Yıllık</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function OdemeTarihiAlanlari({
  periyot,
  gun,
  onGunDegistir,
  odemeAyi,
  onOdemeAyiDegistir,
}: {
  periyot: OdemePeriyodu;
  gun: string;
  onGunDegistir: (v: string) => void;
  odemeAyi: number;
  onOdemeAyiDegistir: (ay: number) => void;
}) {
  return (
    <View>
      {periyot === "yillik" ? (
        <>
          <Text style={s.etiket}>Hangi ayda yenileniyor?</Text>
          <View style={s.ayIzgara}>
            {AYLAR_KISA.map((ayAd, idx) => {
              const aktif = odemeAyi === idx;
              return (
                <Pressable
                  key={ayAd}
                  onPress={() => onOdemeAyiDegistir(idx)}
                  style={[s.ayChip, aktif && s.ayChipAktif]}
                >
                  <Text style={[s.ayChipYazi, aktif && s.ayChipYaziAktif]}>{ayAd}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={s.etiket}>Ayın kaçıncı günü ödeniyor?</Text>
          <TextInput
            style={s.input}
            placeholder="Ödeme günü (1-31)"
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={gun}
            onChangeText={onGunDegistir}
            maxLength={2}
          />
        </>
      ) : (
        <>
          <Text style={s.etiket}>Her ayın kaçında ödeniyor?</Text>
          <TextInput
            style={s.input}
            placeholder="Ödeme günü (1-31)"
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={gun}
            onChangeText={onGunDegistir}
            maxLength={2}
          />
        </>
      )}
    </View>
  );
}

export function SureAlanlari({
  suresiz,
  onSuresizDegistir,
  kalanAy,
  onKalanAyDegistir,
}: {
  suresiz: boolean;
  onSuresizDegistir: (yeni: boolean) => void;
  kalanAy: string;
  onKalanAyDegistir: (v: string) => void;
}) {
  return (
    <View>
      <Text style={s.etiket}>Abonelik süresi</Text>
      <View style={s.segmentKap}>
        <Pressable
          onPress={() => onSuresizDegistir(true)}
          style={[s.segmentButon, suresiz && s.segmentAktif]}
        >
          <Ionicons
            name="infinite-outline"
            size={18}
            color={suresiz ? "#fff" : R.yazi}
          />
          <Text style={[s.segmentYazi, suresiz && s.segmentYaziAktif]}>Süresiz</Text>
        </Pressable>
        <Pressable
          onPress={() => onSuresizDegistir(false)}
          style={[s.segmentButon, !suresiz && s.segmentAktif]}
        >
          <Ionicons
            name="hourglass-outline"
            size={16}
            color={!suresiz ? "#fff" : R.yazi}
          />
          <Text style={[s.segmentYazi, !suresiz && s.segmentYaziAktif]}>Belirli süreli</Text>
        </Pressable>
      </View>

      {suresiz ? (
        <Text style={s.ipucu}>İptal edene kadar her dönem otomatik devam eder.</Text>
      ) : (
        <View style={{ marginTop: 12 }}>
          <View style={s.sureChipler}>
            {HIZLI_SURELER.map((deger) => {
              const aktif = kalanAy.trim() === deger;
              return (
                <Pressable
                  key={deger}
                  onPress={() => onKalanAyDegistir(deger)}
                  style={[s.sureChip, aktif && s.sureChipAktif]}
                >
                  <Text style={[s.sureChipYazi, aktif && s.sureChipYaziAktif]}>{deger} ay</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            style={s.input}
            placeholder="Kalan ay sayısı (örn. 12)"
            placeholderTextColor={R.soluk}
            keyboardType="number-pad"
            value={kalanAy}
            onChangeText={onKalanAyDegistir}
            maxLength={3}
          />
        </View>
      )}
    </View>
  );
}

export function odemeVeSureDogrula(gunStr: string, suresiz: boolean, kalanAyStr: string) {
  const gun = parseInt(gunStr, 10);
  if (!Number.isInteger(gun) || gun < 1 || gun > 31) {
    Alert.alert("Geçersiz gün", "Ödeme gününü 1 ile 31 arasında bir sayı olarak gir.");
    return null;
  }
  if (!suresiz) {
    const kalanAy = Number(kalanAyStr.trim());
    if (!Number.isInteger(kalanAy) || kalanAy < 1 || kalanAy > 999) {
      Alert.alert("Geçersiz süre", "Kalan ay sayısını 1 ile 999 arasında tam sayı olarak gir.");
      return null;
    }
    return { gun, kalanAy };
  }
  return { gun, kalanAy: undefined };
}

const s = StyleSheet.create({
  etiket: { color: R.yazi, fontWeight: "700", fontSize: 16, marginTop: 18, marginBottom: 10 },
  segmentKap: {
    flexDirection: "row",
    backgroundColor: R.kart,
    borderRadius: 16,
    padding: 5,
    gap: 6,
    ...golge,
  },
  segmentButon: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  segmentAktif: { backgroundColor: R.ana },
  segmentYazi: { color: R.yazi, fontWeight: "700", fontSize: 14 },
  segmentYaziAktif: { color: "#fff" },
  ayIzgara: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  ayChip: {
    width: "23%",
    flexGrow: 1,
    backgroundColor: R.kart,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    ...golge,
  },
  ayChipAktif: { backgroundColor: R.ana },
  ayChipYazi: { color: R.yazi, fontWeight: "700", fontSize: 13 },
  ayChipYaziAktif: { color: "#fff" },
  input: {
    backgroundColor: R.kart,
    color: R.yazi,
    borderRadius: 14,
    padding: 14,
    marginBottom: 4,
    ...golge,
  },
  ipucu: { color: R.soluk, fontSize: 12, marginTop: 8 },
  sureChipler: { flexDirection: "row", gap: 8, marginBottom: 10 },
  sureChip: {
    flex: 1,
    backgroundColor: R.kart,
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: "center",
    ...golge,
  },
  sureChipAktif: { backgroundColor: R.ana },
  sureChipYazi: { color: R.yazi, fontWeight: "700", fontSize: 13 },
  sureChipYaziAktif: { color: "#fff" },
});
