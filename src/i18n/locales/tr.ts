import type { LocaleBundle } from './en';

/**
 * Turkish locale bundle — type-checked against `LocaleBundle` (enLocale schema)
 * to guarantee 100% key parity across every OS screen and React UI modal.
 */
export const trLocale: LocaleBundle = {
  desktop: {
    arcade: 'Oyun',
    store: 'Mağaza',
    programs: 'Programlar',
    radio: 'Radyo',
    ai: 'Sohbet',
    wap: 'İnternet',
    synth: 'Melodi',
    phone: 'Telefon',
    contacts: 'Rehber',
    sms: 'Mesaj',
    profiles: 'Profil',
    calc: 'Hesap',
    clock: 'Saat',
    paint: 'Çizim',
    weather: 'Hava',
    notes: 'Notlar',
    term: 'Konsol',
    stats: 'Skor',
    setup: 'Ayar',
    wallpapers: 'Resimler',
    format: 'Format',
    device: 'Cihaz',
  },
  os: {

    // Setup
    setupResetDone: 'Ayarlar ilk haline döndü',
    on: 'Açık',
    off: 'Kapalı',
    analog: 'Kadran',
    digital: 'Rakam',
    active: 'Seçili',

    // Keyguard & Common
    unlockPrompt: "Açmak için A'ya iki kez bas",
    unlockNow: "A'ya bir daha bas",
    newMsgSingle: 'yeni mesaj',
    newMsgPlural: 'yeni mesaj',
    smsNewBanner: 'Yeni mesaj',
    smsDeleted: 'Mesaj silindi',
    back: 'Geri',
    cleared: 'Temizlendi',

    // Footer Bars
    footerDesktop: 'A açar, oklar gezer',

    // AI Chat
    aiWelcome1: "AI> Merhaba. A'ya bas ve bana bir şey sor.",
    aiWelcome2: 'AI> Senin için uygulama ve oyun da açabilirim.',
    aiWelcome3: 'AI> Kendi API anahtarını ikinci sekmeye yazabilirsin.',
    aiCleared1: 'AI> Sohbet temizlendi.',
    aiCleared2: "AI> Yazmak için A'ya bas.",

    // Arcade / Themes / Pro in-LCD
    arcadeHeader: 'Oyunlar {cur}/{total}',
    proRestoring: 'Satın alımların aranıyor',
    proRestored: 'Satın alımların geri yüklendi',
    proNoPurchases: 'Satın alım bulunamadı',
    proRestoreErr: 'Olmadı. Tekrar dene.',
    proRevoking: 'Pro sıfırlanıyor',
    proRevoked: 'Pro sıfırlandı (test)',
    proAlreadyActive: 'Pro zaten açık',
    proPurchasing: 'Mağaza açılıyor',
    proActivated: "RetroDeck Pro'ya hoş geldin",
    proCancelled: 'Satın alma iptal edildi',
    proDeclined: 'Ödeme gerçekleşmedi',
    proStoreErr: 'Mağaza hatası. Tekrar dene.',

    // SMS & Postcard Studio
    smsPostcardSent: 'Kartpostal kaydedildi',
    smsSentTo: '{sender} kişisine gitti. Gerçek SMS değil.',
    smsFailedPrefix: 'Ödeme gerçekleşmedi',
    smsSuccessPrefix: 'Pro açıldı',

    // Contacts (Rehber)
    contactsAddedBanner: '{name} kaydedildi',
    contactsDeletedBanner: 'Kişi silindi',
    contactsBuiltInLocked: 'Hazır kişiler silinemez',
  },
  keyboard: {

    lblWap: 'Adres',
    phWap: 'https://www.metaframelabs.space/',
    lblTerm: '{cwd}',
    phTerm: 'help, ls, open snake',
    lblWeather: 'Şehir',
    phWeather: 'İstanbul, Tokyo, Londra',
    lblNote: 'Yeni not',
    phNote: 'Kısa bir not yaz',
    lblTune: 'Ad',
    phTune: 'Melodinin adı',
    lblSmsReply: '{sender}',
    phSmsReply: 'Cevabın, gerçek SMS değil',
    lblPostcard: 'Kartpostal',
    phPostcard: 'Karta yaz',
    lblNewContact: 'Yeni kişi',
    phNewContact: 'Ad ve numara: Ahmet 0532 123',
    lblKey: '{name} anahtarı',
    phKeyDefault: 'API anahtarını yapıştır',
    lblModel: '{name} modeli',
    lblAi: 'Sohbet',
    phAi: 'Bir şey sor',
  },
  ui: {
    // App.tsx shell
    carts: 'Oyunlar',
    pause: 'Duraklat',
    reboot: 'Yeniden başlat',
    reset: 'Sıfırla',

    // RetroKeypad & Decks
    numDel: 'Sil',
    numBack: 'Geri',
    kbdPlaceholder: 'Buraya yaz',
    kbdBuffer: 'Yazı',

    // ThemePickerModal
    themeTitle: 'Temalar',
    themeNext: 'Sonraki',
    themeDone: 'Tamam',
    themeActive: 'Seçili',
    themePro: 'Pro, dene',
    themeAll: 'Hepsi',
    themeFavs: 'Favoriler ({count})',

    // CartridgeBayPage
    vaultBack: 'Geri',
    vaultTitle: 'Bütün oyunlar',
    vaultStudioTitle: 'Oyun stüdyosu',
    vaultBest: 'Rekor {score}',
    vaultNoScore: 'Henüz skor yok',
    favLabel: 'Favori',
    vaultInserted: 'Şu an açık',
    vaultProReq: 'Pro gerekli',
    vaultEmptyTitle: 'Henüz favorin yok',
    vaultEmptySub: 'Buraya eklemek için bir oyunun yıldızına dokun.',

    // DevCartModal
    devTitle: 'Kendi oyununu yap',
    devGameTitleLbl: 'Ad',
    devGameTitlePh: 'Oyunun adı',
    devEditorTitle: 'Kod',
    devErrTitle: 'Kodda hata var',
    devErrDefault: 'Oyun başlatılamadı. Kodu kontrol et.',
    devPreparing: 'Hazırlanıyor',
    devInsertPlay: 'Oyna',
  },
};
