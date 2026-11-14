/**
 * Type-safe dictionaries for every user-visible string in the app.
 *
 * This module is deliberately free of React and of any `"use client"`
 * directive so it can be imported by both Server Components (layout, home,
 * success) and Client Components (cart, checkout, payment, order-status, …).
 *
 * Structure is grouped by feature, mirroring the routes/components. All leaf
 * values are plain strings; interpolation happens at call sites via the
 * `interpolate` helper in ./index.ts.
 */

export type Locale = "id" | "en";

export const DEFAULT_LOCALE: Locale = "id";

export type Dictionary = {
  meta: {
    title: string;
    description: string;
  };
  common: {
    nav: { trackOrder: string };
    themeToggle: { light: string; dark: string };
    langToId: string;
    langToEn: string;
    logoAlt: string;
  };
  home: {
    brewKicker: string;
    heroTitleGood: string;
    heroTitleCozy: string;
    heroBody: string;
    openHours: string;
    menuHeading: string;
    menuCount: string;
    allCategories: string;
    loadingMenu: string;
  };
  cart: {
    empty: { title: string; body: string };
    browseMenu: string;
    kicker: string;
    title: string;
    standard: string;
    notePlaceholder: string;
    noteAria: string;
    decreaseQty: string;
    increaseQty: string;
    removeLine: string;
    summary: string;
    subtotal: string;
    delivery: string;
    selectedAtCheckout: string;
    total: string;
    proceedToCheckout: string;
    keepShopping: string;
  };
  checkout: {
    nothingTitle: string;
    nothingBody: string;
    kicker: string;
    title: string;
    deliveryOption: string;
    pickupTitle: string;
    pickupSubtitle: string;
    deliverTitle: string;
    deliverSubtitle: string;
    pickupHour: string;
    pickupHourHint: string;
    deliveryDetails: string;
    recipientLabel: string;
    recipientPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    addressLabel: string;
    addressPlaceholder: string;
    mapPoint: string;
    mapPointHint: string;
    errHour: string;
    errRecipient: string;
    errPhone: string;
    errEmailRequired: string;
    errEmailInvalid: string;
    errAddress: string;
    errMapPoint: string;
    orderSummary: string;
    continueToPayment: string;
    backToCart: string;
  };
  payment: {
    nothingTitle: string;
    backToCheckout: string;
    kicker: string;
    title: string;
    paymentMethod: string;
    method: Record<"card" | "ewallet" | "bank", string>;
    demoNote: string;
    processing: string;
    pay: string;
  };
  success: {
    title: string;
    orderNumber: string;
    simulationNote: string;
    orderAgain: string;
  };
  orderStatus: {
    stepAcceptedTitle: string;
    stepAcceptedBody: string;
    stepProcessedTitle: string;
    stepProcessedBody: string;
    stepReadyTitle: string;
    stepReadyBody: string;
    kicker: string;
    title: string;
    subtitle: string;
    placeholder: string;
    orderNumberAria: string;
    orderNumberLabel: string;
    trackButton: string;
    loadingTitle: string;
    loadingBody: string;
    errOrderNumber: string;
    errNotFound: string;
    timelineAria: string;
    readyNotice: string;
    checkAnother: string;
  },
  mapPicker: {
    pointSelected: string;
    pinPrompt: string;
  };
  errorBoundary: {
    title: string;
    body: string;
  };
  cartFab: {
    aria: string;
  };
  productCard: {
    photoSoon: string;
    added: string;
    addToCart: string;
  };
};

const en: Dictionary = {
  meta: {
    title: "KolShop | Online Coffee Shop",
    description: "Order coffee, espresso, and more for pickup or delivery.",
  },
  common: {
    nav: { trackOrder: "Track your order" },
    themeToggle: {
      light: "Switch to light mode",
      dark: "Switch to dark mode",
    },
    langToId: "Switch language to Indonesian",
    langToEn: "Switch language to English",
    logoAlt: "KolShop logo",
  },
  home: {
    brewKicker: "Brewed fresh daily",
    heroTitleGood: "Good coffee,",
    heroTitleCozy: "made cozy.",
    heroBody:
      "Pick your favorite brew, choose ice or hot, and we will have it ready for pickup or delivery.",
    openHours: "Open 09:00 – 21:00",
    menuHeading: "Our Menu",
    menuCount: "{count} drinks on the menu",
    allCategories: "All",
    loadingMenu: "Brewing the menu…",
  },
  cart: {
    empty: {
      title: "Your cart is empty",
      body: "Add some drinks from the menu and they will show up here, ready for checkout.",
    },
    browseMenu: "Browse Menu",
    kicker: "Your order",
    title: "Cart",
    standard: "Standard",
    notePlaceholder: "Add a note (e.g. Use sugar)",
    noteAria: "Note for {name}",
    decreaseQty: "Decrease quantity of {name}",
    increaseQty: "Increase quantity of {name}",
    removeLine: "Remove {name} from cart",
    summary: "Summary",
    subtotal: "Subtotal",
    delivery: "Delivery",
    selectedAtCheckout: "Selected at checkout",
    total: "Total",
    proceedToCheckout: "Proceed to Checkout",
    keepShopping: "Keep shopping",
  },
  checkout: {
    nothingTitle: "Nothing to check out",
    nothingBody: "Your cart is empty. Add some drinks first.",
    kicker: "Almost there",
    title: "Checkout",
    deliveryOption: "Delivery Option",
    pickupTitle: "Pick Up",
    pickupSubtitle: "Grab it at our store · 09:00–21:00",
    deliverTitle: "Deliver to My Address",
    deliverSubtitle: "We bring it to your door",
    pickupHour: "Pick Up Hour",
    pickupHourHint: "Available hourly between 09:00 and 21:00.",
    deliveryDetails: "Delivery Details",
    recipientLabel: "Recipient Name",
    recipientPlaceholder: "e.g. Budi Santoso",
    phoneLabel: "Phone Number",
    phonePlaceholder: "e.g. 0812 3456 7890",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    addressLabel: "Full Address",
    addressPlaceholder:
      "Street name, building/unit, district, city, province, postal code",
    mapPoint: "Map Point",
    mapPointHint: "Pin the exact delivery point on the map.",
    errHour: "Please choose a pickup hour.",
    errRecipient: "Recipient name is required.",
    errPhone: "Phone number is required.",
    errEmailRequired: "Email is required.",
    errEmailInvalid: "Enter a valid email address.",
    errAddress: "Enter your full address (min. 10 characters).",
    errMapPoint: "Pin your delivery point on the map.",
    orderSummary: "Order Summary",
    continueToPayment: "Continue to Payment",
    backToCart: "Back to cart",
  },
  payment: {
    nothingTitle: "Nothing to pay for",
    backToCheckout: "Back to Checkout",
    kicker: "Secure checkout",
    title: "Payment",
    paymentMethod: "Payment Method",
    method: {
      card: "Credit / Debit Card",
      ewallet: "E-Wallet (QRIS)",
      bank: "Bank Transfer",
    },
    demoNote:
      "Demo checkout: no real money is charged. Replace with a payment provider to go live.",
    processing: "Processing…",
    pay: "Pay {amount}",
  },
  success: {
    title: "Thank you! Your order is confirmed",
    orderNumber: "Order number",
    simulationNote:
      "Your order is simulated for this demo: no email was sent and no real payment was charged.",
    orderAgain: "Order Again",
  },
  orderStatus: {
    stepAcceptedTitle: "Order accepted",
    stepAcceptedBody: "We’ve received your order.",
    stepProcessedTitle: "Processed",
    stepProcessedBody: "Your drinks are being prepared.",
    stepReadyTitle: "Ready to Pick-Up",
    stepReadyBody: "Grab it at our store counter.",
    kicker: "Customer care",
    title: "Check order status",
    subtitle: "Enter your order number to see the latest update.",
    placeholder: "e.g. KS-A12B3C",
    orderNumberAria: "Order number",
    orderNumberLabel: "Order number",
    trackButton: "Track Order",
    loadingTitle: "Looking up order {number}",
    loadingBody: "This usually takes a moment…",
    errOrderNumber: "Enter your order number.",
    errNotFound: "Order not found. Please check your order number and try again.",
    timelineAria: "Order status timeline",
    readyNotice: "Your order is ready to be picked up. See you at the store!",
    checkAnother: "Check another order",
  },
  mapPicker: {
    pointSelected:
      "Point selected: {lat}, {lng}. Click the map to move it",
    pinPrompt: "Click on the map to pin your delivery point.",
  },
  errorBoundary: {
    title: "Something went wrong",
    body: "The page hit an unexpected error. Please refresh to continue.",
  },
  cartFab: {
    aria: "Open cart",
  },
  productCard: {
    photoSoon: "Photo soon",
    added: "Added",
    addToCart: "Add to Cart",
  },
};

const id: Dictionary = {
  meta: {
    title: "KolShop | Kedai Kopi Online",
    description: "Pesan kopi, espresso, dan lainnya untuk diambil atau diantar.",
  },
  common: {
    nav: { trackOrder: "Lacak pesanan" },
    themeToggle: {
      light: "Alihkan ke mode terang",
      dark: "Alihkan ke mode gelap",
    },
    langToId: "Alihkan bahasa ke Indonesia",
    langToEn: "Alihkan bahasa ke Inggris",
    logoAlt: "Logo KolShop",
  },
  home: {
    brewKicker: "Diseduh segar setiap hari",
    heroTitleGood: "Kopi enak,",
    heroTitleCozy: "terasa hangat.",
    heroBody:
      "Pilih minuman favoritmu, pilih es atau panas, dan kami akan menyiapkannya untuk diambil atau diantar.",
    openHours: "Buka 09:00 – 21:00",
    menuHeading: "Menu Kami",
    menuCount: "{count} minuman di menu",
    allCategories: "Semua",
    loadingMenu: "Menyeduh menu…",
  },
  cart: {
    empty: {
      title: "Keranjangmu kosong",
      body: "Tambahkan minuman dari menu dan minuman tersebut akan muncul di sini, siap untuk checkout.",
    },
    browseMenu: "Lihat Menu",
    kicker: "Pesananmu",
    title: "Keranjang",
    standard: "Standar",
    notePlaceholder: "Tambahkan catatan (mis. pakai gula)",
    noteAria: "Catatan untuk {name}",
    decreaseQty: "Kurangi jumlah {name}",
    increaseQty: "Tambah jumlah {name}",
    removeLine: "Hapus {name} dari keranjang",
    summary: "Ringkasan",
    subtotal: "Subtotal",
    delivery: "Pengiriman",
    selectedAtCheckout: "Dipilih saat checkout",
    total: "Total",
    proceedToCheckout: "Lanjut ke Checkout",
    keepShopping: "Lanjut belanja",
  },
  checkout: {
    nothingTitle: "Tidak ada yang di-checkout",
    nothingBody: "Keranjangmu kosong. Tambahkan minuman dulu.",
    kicker: "Hampir selesai",
    title: "Checkout",
    deliveryOption: "Opsi Pengiriman",
    pickupTitle: "Ambil Sendiri",
    pickupSubtitle: "Ambil di toko kami · 09:00–21:00",
    deliverTitle: "Antar ke Alamat Saya",
    deliverSubtitle: "Kami antar sampai depan pintu",
    pickupHour: "Jam Ambil",
    pickupHourHint: "Tersedia setiap jam antara 09:00 dan 21:00.",
    deliveryDetails: "Detail Pengiriman",
    recipientLabel: "Nama Penerima",
    recipientPlaceholder: "mis. Budi Santoso",
    phoneLabel: "Nomor Telepon",
    phonePlaceholder: "mis. 0812 3456 7890",
    emailLabel: "Email",
    emailPlaceholder: "anda@contoh.com",
    addressLabel: "Alamat Lengkap",
    addressPlaceholder:
      "Nama jalan, gedung/unit, kecamatan, kota, provinsi, kode pos",
    mapPoint: "Titik Peta",
    mapPointHint: "Tandai titik pengiriman yang tepat di peta.",
    errHour: "Silakan pilih jam ambil.",
    errRecipient: "Nama penerima wajib diisi.",
    errPhone: "Nomor telepon wajib diisi.",
    errEmailRequired: "Email wajib diisi.",
    errEmailInvalid: "Masukkan alamat email yang valid.",
    errAddress: "Masukkan alamat lengkap (min. 10 karakter).",
    errMapPoint: "Tandai titik pengirimanmu di peta.",
    orderSummary: "Ringkasan Pesanan",
    continueToPayment: "Lanjut ke Pembayaran",
    backToCart: "Kembali ke keranjang",
  },
  payment: {
    nothingTitle: "Tidak ada yang dibayar",
    backToCheckout: "Kembali ke Checkout",
    kicker: "Checkout aman",
    title: "Pembayaran",
    paymentMethod: "Metode Pembayaran",
    method: {
      card: "Kartu Kredit / Debit",
      ewallet: "E-Wallet (QRIS)",
      bank: "Transfer Bank",
    },
    demoNote:
      "Checkout demo: tidak ada uang asli yang dikenakan. Ganti dengan penyedia pembayaran untuk versi langsung.",
    processing: "Memproses…",
    pay: "Bayar {amount}",
  },
  success: {
    title: "Terima kasih! Pesananmu dikonfirmasi",
    orderNumber: "Nomor pesanan",
    simulationNote:
      "Pesananmu disimulasikan untuk demo ini: tidak ada email yang dikirim dan tidak ada pembayaran asli yang dikenakan.",
    orderAgain: "Pesan Lagi",
  },
  orderStatus: {
    stepAcceptedTitle: "Pesanan diterima",
    stepAcceptedBody: "Kami telah menerima pesananmu.",
    stepProcessedTitle: "Diproses",
    stepProcessedBody: "Minumanmu sedang disiapkan.",
    stepReadyTitle: "Siap Diambil",
    stepReadyBody: "Ambil di konter toko kami.",
    kicker: "Layanan pelanggan",
    title: "Cek status pesanan",
    subtitle: "Masukkan nomor pesanan untuk melihat pembaruan terbaru.",
    placeholder: "mis. KS-A12B3C",
    orderNumberAria: "Nomor pesanan",
    orderNumberLabel: "Nomor pesanan",
    trackButton: "Lacak Pesanan",
    loadingTitle: "Mencari pesanan {number}",
    loadingBody: "Ini biasanya membutuhkan waktu sebentar…",
    errOrderNumber: "Masukkan nomor pesanan.",
    errNotFound: "Pesanan tidak ditemukan. Silakan periksa nomor pesanan dan coba lagi.",
    timelineAria: "Linimasa status pesanan",
    readyNotice: "Pesananmu siap diambil. Sampai jumpa di toko!",
    checkAnother: "Cek pesanan lain",
  },
  mapPicker: {
    pointSelected: "Titik dipilih: {lat}, {lng}. Klik peta untuk memindahkannya",
    pinPrompt: "Klik peta untuk menandai titik pengirimanmu.",
  },
  errorBoundary: {
    title: "Terjadi kesalahan",
    body: "Halaman mengalami kesalahan tak terduga. Silakan muat ulang untuk melanjutkan.",
  },
  cartFab: {
    aria: "Buka keranjang",
  },
  productCard: {
    photoSoon: "Foto segera",
    added: "Ditambahkan",
    addToCart: "Tambah ke Keranjang",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { id, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** Normalize an arbitrary stored value to a supported locale; default "id". */
export function resolveLocale(value: string | undefined): Locale {
  return value === "en" ? "en" : DEFAULT_LOCALE;
}

