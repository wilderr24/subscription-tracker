# Abonelik & Taksit Takip · Subscription & Installment Tracker

[![Expo SDK 58](https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square&logo=expo)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-0.86-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](LICENSE)

An **offline-first**, **bilingual (TR / EN)**, and **multi-currency (`₺ TRY`, `€ EUR`, `$ USD`, `£ GBP`)** personal finance mobile application built with **Expo Router** and **React Native** to track recurring digital subscriptions, free trials, and credit card / shopping installments from a single unified dashboard.

Dijital aboneliklerini, ücretsiz deneme sürelerini ve kredi kartı / alışveriş taksitlerini tek ekrandan takip etmeni sağlayan; çevrimdışı öncelikli, çift dilli (**Türkçe & English**) ve çoklu para birimi (**`₺ TRY`**, **`€ EUR`**, **`$ USD`**, **`£ GBP`**) destekli mobil finans uygulaması.

---

## ✨ Key Features · Temel Özellikler

- **💱 Multi-Currency & Live FX Engine (Çoklu Para Birimi):**
  - Record each subscription or installment in **`₺ TRY`**, **`€ EUR`**, **`$ USD`**, or **`£ GBP`** independently.
  - Choose your global **Display Currency** in Settings — dashboard totals, 12-month analytics, calendar day sums, and monthly caps convert automatically via live cached exchange rates (`src/lib/kur.tsx`), while individual cards preserve their native billing currency alongside an `≈` live equivalent.
- **🌍 Bilingual Interface (Türkçe & English):**
  - Instant runtime switching between **Türkçe** and **English** across all screens, category labels, catalog plan names, and scheduled local notifications (`src/lib/dil.tsx`).
- **🌙 Light, Dark & System Themes + Smoked Liquid Glass:**
  - Deep midnight-slate **Dark Mode**, crisp **Light Mode**, and automatic **System** appearance (`src/lib/tema.tsx`), paired with a seasonal **Liquid Glass / Smoked Glass** aesthetic in the Expenses analytics view.
- **🎁 Free Trial Tracking & Cancellation Alerts (Ücretsiz Deneme Takibi):**
  - Mark subscriptions on a free trial (`7d`, `14d`, `30d`, or custom days). Excludes pre-billing months from expense totals and schedules dedicated **2-day, 1-day, and same-day** trial-expiration warnings before the first charge hits.
- **📅 Pull-Down Interactive Payment Calendar (Açılır Ödeme Takvimi):**
  - Tucked neatly beneath a sleek pull-bar inside Expenses (`src/components/acilir-takvim.tsx`) — tap the bar to slide open a monthly grid with color-coded payment & trial-end dots and per-day itemized breakdowns.
- **🎯 Monthly Fixed Payment Limit (Aylık Sabit Ödeme Limiti):**
  - Optional monthly spending cap in Settings with proportional FX conversion and a color-coded (green / amber / red) capacity bar on the Home dashboard.
- **💳 Credit Card & Shopping Installments (`Taksitler`):**
  - Compute plans either from total purchase price or monthly installment, account for already-paid months, filter by card/bank, and monitor remaining balance with 60/120fps category-themed transitions.
- **🤖 Automated Catalog Price Checker (GitHub Actions):**
  - Weekly scheduled workflow (`.github/workflows/fiyat-guncelle.yml` + `scripts/fiyat-guncelle.mjs`) inspects official pricing pages & live FX rates, applies outlier protection guards, and opens an automated Pull Request when prices change.

---

## 🏗️ Architecture & Project Structure · Mimari Yapı

```text
abonelik-takip/
├── .github/workflows/
│   └── fiyat-guncelle.yml       # Weekly automated catalog & FX price check PR pipeline
├── data/
│   └── fiyatlar.json            # Versioned remote catalog snapshot synced by clients
├── scripts/
│   └── fiyat-guncelle.mjs       # Scraper + outlier guardrails for subscription plans
└── src/
    ├── app/                     # Expo Router file-based navigation
    │   ├── (tabs)/
    │   │   ├── index.tsx        # Home Dashboard (summary, budget bar, cashflow, upcoming)
    │   │   ├── taksitler.tsx    # Installments tracker & debt payoff progress
    │   │   ├── harcamalar.tsx   # Seasonal Liquid Glass analytics & 12-month chart
    │   │   ├── guncel.tsx       # 30+ service catalog with online sync
    │   │   └── ayarlar.tsx      # Theme, language, main currency, budget cap & reminders
    │   ├── ekle.tsx             # Add subscription from catalog modal
    │   ├── duzenle.tsx          # Edit / archive / delete subscription modal
    │   ├── ozel.tsx             # Custom subscription with photo picker modal
    │   ├── taksit-ekle.tsx      # Add & edit installment modal
    │   └── _layout.tsx          # Root Stack & context provider tree
    ├── components/
    │   ├── acilir-takvim.tsx    # Reanimated pull-down monthly payment calendar
    │   ├── karsilama.tsx        # First-launch onboarding screen
    │   ├── logo.tsx             # Brand avatar & custom image renderer
    │   ├── odeme-alanlari.tsx   # Reusable currency, billing cycle, trial & term inputs
    │   └── tema-animasyon.tsx   # GPU-accelerated opacity crossfade layer (Reanimated)
    └── lib/
        ├── bildirim.tsx         # Local notification scheduler (payments + trial alerts)
        ├── dil.tsx              # TR / EN localization context & helpers
        ├── fiyatlar.tsx         # Offline-first catalog sync & AsyncStorage cache
        ├── katalog.ts           # Bundled fallback service catalog
        ├── kur.tsx              # Multi-currency FX engine (TRY, EUR, USD, GBP)
        ├── store.tsx            # Subscriptions, installments & budget state management
        └── tema.tsx             # Light / Dark / System palette provider
```

---

## 🚀 Getting Started · Kurulum ve Çalıştırma

### Prerequisites / Gereksinimler
- **Node.js** 20+
- **Expo Go** on iOS / Android (or an Android Emulator / iOS Simulator)

### Installation / Kurulum

```bash
# Clone the repository / Depoyu klonla
git clone https://github.com/wilderr24/subscription-tracker.git
cd subscription-tracker

# Install dependencies / Bağımlılıkları yükle
npm install

# Start the Expo development server / Geliştirme sunucusunu başlat
npx expo start
```

### Typecheck / Tip Kontrolü

```bash
npx tsc --noEmit
```

---

## 🗺️ Roadmap · Yol Haritası

- [x] Local payment reminders with custom hour/minute picker
- [x] Monthly & 12-month yearly expense analytics + projections
- [x] Automated catalog price updates via GitHub Actions PRs
- [x] Subscription editing, unlimited & fixed-term plans, yearly billing cycles
- [x] Credit card & shopping installment tracking (`Taksitler`)
- [x] Bilingual UI (**Türkçe & English**)
- [x] Dark, Light & System themes
- [x] Free trial tracking + pre-charge cancellation alerts
- [x] Pull-down interactive monthly payment calendar
- [x] Monthly fixed payment limit & capacity bar
- [x] Multi-currency support (**`₺ TRY`**, **`€ EUR`**, **`$ USD`**, **`£ GBP`**) with live FX conversion
- [ ] Encrypted JSON / CSV backup & export

---

## 📄 License · Lisans

Released under the [MIT License](LICENSE).
