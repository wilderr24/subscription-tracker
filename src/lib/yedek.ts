import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { DilKodu, kartAdiCevir, kategoriCevir, planAdiCevir } from "./dil";
import { gecerliBirimMi, KurTablosu, ParaBirimi, tutarCevir } from "./kur";
import {
  Abonelik,
  aylikTutar,
  denemeDurumu,
  kisiBasiFaturaTutari,
  Taksit,
  taksitDurumu,
  YedekYuklemeGirdisi,
} from "./store";

export type YedekDosyasiPaketi = YedekYuklemeGirdisi & {
  uygulama: string;
  surum: number;
  tarih: string;
  anaBirim?: ParaBirimi;
};

function tarihDamgasi() {
  const s = new Date();
  const y = s.getFullYear();
  const m = String(s.getMonth() + 1).padStart(2, "0");
  const d = String(s.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function webDosyaIndir(icerik: string, dosyaAdi: string, mimeType: string) {
  if (typeof document === "undefined") return;
  const blob = new Blob([icerik], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const bag = document.createElement("a");
  bag.href = url;
  bag.download = dosyaAdi;
  document.body.appendChild(bag);
  bag.click();
  document.body.removeChild(bag);
  URL.revokeObjectURL(url);
}

export async function jsonYedekPaylas({
  abonelikler,
  taksitler,
  profilAdi,
  butceLimiti,
  anaBirim,
  dil,
}: {
  abonelikler: Abonelik[];
  taksitler: Taksit[];
  profilAdi: string;
  butceLimiti: number | null;
  anaBirim: ParaBirimi;
  dil: DilKodu;
}) {
  const paket: YedekDosyasiPaketi = {
    uygulama: "abonelik-takip",
    surum: 2,
    tarih: new Date().toISOString(),
    anaBirim,
    profilAdi,
    butceLimiti,
    abonelikler,
    taksitler,
  };
  const icerik = JSON.stringify(paket, null, 2);
  const dosyaAdi = `abonelik-takip-yedek-${tarihDamgasi()}.json`;

  if (Platform.OS === "web") {
    webDosyaIndir(icerik, dosyaAdi, "application/json;charset=utf-8");
    return;
  }

  const dosya = new File(Paths.cache, dosyaAdi);
  await dosya.write(icerik);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(dosya.uri, {
      mimeType: "application/json",
      UTI: "public.json",
      dialogTitle:
        dil === "en" ? "Save or Share Backup (JSON)" : "Yedeği Kaydet veya Paylaş (JSON)",
    });
  }
}

export async function jsonYedekSecVeOku(dil: DilKodu): Promise<YedekDosyasiPaketi | null> {
  const en = dil === "en";
  const secim = await DocumentPicker.getDocumentAsync({
    type: ["application/json", "text/json", "*/*"],
    copyToCacheDirectory: true,
  });

  if (secim.canceled || !secim.assets || secim.assets.length === 0) {
    return null;
  }

  const varlik = secim.assets[0];
  let hamMetin = "";

  if (Platform.OS === "web" && varlik.file) {
    hamMetin = await varlik.file.text();
  } else {
    const dosya = new File(varlik.uri);
    hamMetin = await dosya.text();
  }

  let cozulmus: any;
  try {
    cozulmus = JSON.parse(hamMetin);
  } catch {
    throw new Error(
      en
        ? "Selected file is not a valid JSON backup."
        : "Seçilen dosya geçerli bir JSON yedek dosyası değil.",
    );
  }

  if (
    !cozulmus ||
    typeof cozulmus !== "object" ||
    (!Array.isArray(cozulmus.abonelikler) && !Array.isArray(cozulmus.taksitler))
  ) {
    throw new Error(
      en
        ? "No subscription or installment records found in this backup file."
        : "Bu yedek dosyasında abonelik veya taksit kaydı bulunamadı.",
    );
  }

  return {
    uygulama: String(cozulmus.uygulama ?? "abonelik-takip"),
    surum: Number(cozulmus.surum ?? 1),
    tarih: String(cozulmus.tarih ?? ""),
    anaBirim: gecerliBirimMi(cozulmus.anaBirim) ? cozulmus.anaBirim : undefined,
    profilAdi: typeof cozulmus.profilAdi === "string" ? cozulmus.profilAdi : undefined,
    butceLimiti:
      cozulmus.butceLimiti === null || typeof cozulmus.butceLimiti === "number"
        ? cozulmus.butceLimiti
        : undefined,
    abonelikler: Array.isArray(cozulmus.abonelikler) ? cozulmus.abonelikler : [],
    taksitler: Array.isArray(cozulmus.taksitler) ? cozulmus.taksitler : [],
  };
}

function csvHucre(deger: string | number | undefined | null) {
  const metin = deger === undefined || deger === null ? "" : String(deger);
  if (metin.includes(",") || metin.includes('"') || metin.includes("\n")) {
    return `"${metin.replace(/"/g, '""')}"`;
  }
  return metin;
}

export async function csvRaporPaylas({
  abonelikler,
  taksitler,
  anaBirim,
  kurlar,
  dil,
}: {
  abonelikler: Abonelik[];
  taksitler: Taksit[];
  anaBirim: ParaBirimi;
  kurlar: KurTablosu;
  dil: DilKodu;
}) {
  const en = dil === "en";
  const basliklar = en
    ? [
        "Type",
        "Name",
        "Plan / Card",
        "Category",
        "Bill Amount",
        "Currency",
        "Split People",
        "Your Share",
        `Monthly Eq (${anaBirim})`,
        "Cycle / Progress",
        "Billing Day",
        "Status",
      ]
    : [
        "Tür",
        "Ad",
        "Plan / Kart",
        "Kategori",
        "Fatura Tutarı",
        "Para Birimi",
        "Ortak Kişi",
        "Senin Payın",
        `Aylık Karşılık (${anaBirim})`,
        "Periyot / Taksit",
        "Ödeme Günü",
        "Durum",
      ];

  const satirlar: string[] = [basliklar.map(csvHucre).join(",")];

  for (const ab of abonelikler) {
    const pay = kisiBasiFaturaTutari(ab);
    const deneme = denemeDurumu(ab);
    const durum = ab.silinmeTarihi
      ? en
        ? "Ended"
        : "Sonlandırıldı"
      : ab.donduruldu
        ? en
          ? "Paused"
          : "Donduruldu"
        : deneme.aktif
          ? en
            ? "Free Trial"
            : "Ücretsiz Deneme"
          : en
            ? "Active"
            : "Aktif";
    const aylikAna = ab.silinmeTarihi ? 0 : aylikTutar(ab, undefined, anaBirim, kurlar);
    const planKart = ab.kartAdi
      ? `${planAdiCevir(ab.plan, dil)} (${kartAdiCevir(ab.kartAdi, dil)})`
      : planAdiCevir(ab.plan, dil);

    satirlar.push(
      [
        en ? "Subscription" : "Abonelik",
        ab.ad,
        planKart,
        kategoriCevir(ab.kategori, dil),
        ab.tutar.toFixed(2),
        ab.birim,
        ab.ortakSayisi ?? 1,
        pay.toFixed(2),
        aylikAna.toFixed(2),
        ab.periyot === "yillik" ? (en ? "Yearly" : "Yıllık") : en ? "Monthly" : "Aylık",
        ab.odemeGunu,
        durum,
      ]
        .map(csvHucre)
        .join(","),
    );
  }

  for (const tk of taksitler) {
    const td = taksitDurumu(tk);
    const aktifMi = !tk.silinmeTarihi && td.kalanAdet > 0;
    const aylikAna = aktifMi ? tutarCevir(tk.aylikTutar, tk.birim, anaBirim, kurlar) : 0;

    satirlar.push(
      [
        en ? "Installment" : "Taksit",
        tk.ad,
        kartAdiCevir(tk.kartAdi, dil),
        kategoriCevir(tk.kategori, dil),
        tk.aylikTutar.toFixed(2),
        tk.birim,
        1,
        tk.aylikTutar.toFixed(2),
        aylikAna.toFixed(2),
        `${td.kacinci}/${td.toplam}`,
        tk.odemeGunu,
        aktifMi ? (en ? "Active" : "Aktif") : en ? "Completed" : "Tamamlandı",
      ]
        .map(csvHucre)
        .join(","),
    );
  }

  // Excel'de Türkçe karakterlerin düzgün açılması için UTF-8 BOM eklenir
  const csvIcerik = `\uFEFF${satirlar.join("\r\n")}`;
  const dosyaAdi = `abonelik-takip-rapor-${tarihDamgasi()}.csv`;

  if (Platform.OS === "web") {
    webDosyaIndir(csvIcerik, dosyaAdi, "text/csv;charset=utf-8");
    return;
  }

  const dosya = new File(Paths.cache, dosyaAdi);
  await dosya.write(csvIcerik);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(dosya.uri, {
      mimeType: "text/csv",
      UTI: "public.comma-separated-values-text",
      dialogTitle:
        dil === "en" ? "Export Expense Report (CSV)" : "Harcama Tablosunu Paylaş (CSV)",
    });
  }
}
