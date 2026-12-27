/**
 * Master English locale catalog (Source-of-Truth schema for all RetroLang locales).
 * Adding a new language only requires implementing `LocaleBundle` in a new locale file.
 */
export const enLocale = {
  desktop: {
    arcade: 'Games',
    store: 'Store',
    programs: 'Programs',
    radio: 'Radio',
    ai: 'Chat',
    wap: 'Web',
    synth: 'Melody',
    phone: 'Phone',
    contacts: 'Contacts',
    sms: 'SMS',
    profiles: 'Profiles',
    calc: 'Calc',
    clock: 'Clock',
    paint: 'Paint',
    weather: 'Weather',
    notes: 'Notes',
    term: 'Shell',
    stats: 'Scores',
    setup: 'Setup',
    wallpapers: 'Pictures',
    format: 'Format',
    device: 'Device',
  },
  os: {

    // Setup
    setupResetDone: 'Settings are back to standard',
    on: 'On',
    off: 'Off',
    analog: 'Dial',
    digital: 'Digits',
    active: 'In use',

    // Keyguard & Common
    unlockPrompt: 'Press A twice to unlock',
    unlockNow: 'Press A again',
    newMsgSingle: 'new message',
    newMsgPlural: 'new messages',
    smsNewBanner: 'New message',
    smsDeleted: 'Message deleted',
    back: 'Back',
    cleared: 'Cleared',

    // Footer Bars
    footerDesktop: 'A opens, arrows move',

    // AI Chat
    aiWelcome1: 'AI> Hello. Press A and ask me something.',
    aiWelcome2: 'AI> I can also open apps and games for you.',
    aiWelcome3: 'AI> Your own API key goes in the second tab.',
    aiCleared1: 'AI> The chat is empty again.',
    aiCleared2: 'AI> Press A to write.',

    // Arcade / Themes / Pro in-LCD
    arcadeHeader: 'Games {cur}/{total}',
    proRestoring: 'Looking for your purchases',
    proRestored: 'Your purchases are back',
    proNoPurchases: 'No purchases found',
    proRestoreErr: 'That did not work. Try again.',
    proRevoking: 'Resetting Pro',
    proRevoked: 'Pro is reset (test)',
    proAlreadyActive: 'Pro is already active',
    proPurchasing: 'Opening the store',
    proActivated: 'Welcome to RetroDeck Pro',
    proCancelled: 'Purchase cancelled',
    proDeclined: 'The payment did not go through',
    proStoreErr: 'Store error. Try again.',

    // SMS & Postcard Studio
    smsPostcardSent: 'Postcard saved',
    smsSentTo: 'Sent to {sender}. Not a real SMS.',
    smsFailedPrefix: 'The payment did not go through',
    smsSuccessPrefix: 'Pro is active',

    // Contacts (Phonebook)
    contactsAddedBanner: '{name} saved',
    contactsDeletedBanner: 'Contact deleted',
    contactsBuiltInLocked: 'Built-in contacts stay',
  },
  keyboard: {

    lblWap: 'Address',
    phWap: 'https://www.metaframelabs.space/',
    lblTerm: '{cwd}',
    phTerm: 'help, ls, open snake',
    lblWeather: 'City',
    phWeather: 'Istanbul, Tokyo, London',
    lblNote: 'New note',
    phNote: 'Write a short note',
    lblTune: 'Name',
    phTune: 'Name of the melody',
    lblSmsReply: 'To {sender}',
    phSmsReply: 'Your reply, not a real SMS',
    lblPostcard: 'Postcard',
    phPostcard: 'Write on the card',
    lblNewContact: 'New contact',
    phNewContact: 'Name and number: Alex 555 0199',
    lblKey: '{name} key',
    phKeyDefault: 'Paste your API key',
    lblModel: '{name} model',
    lblAi: 'Chat',
    phAi: 'Ask something',
  },
  ui: {
    // App.tsx shell
    carts: 'Games',
    pause: 'Pause',
    reboot: 'Restart',
    reset: 'Reset',

    // RetroKeypad & Decks
    numDel: 'Delete',
    numBack: 'Back',
    kbdPlaceholder: 'Write here',
    kbdBuffer: 'Text',

    // ThemePickerModal
    themeTitle: 'Themes',
    themeNext: 'Next',
    themeDone: 'Done',
    themeActive: 'In use',
    themePro: 'Pro, try it on',
    themeAll: 'All',
    themeFavs: 'Favourites ({count})',

    // CartridgeBayPage
    vaultBack: 'Back',
    vaultTitle: 'All games',
    vaultStudioTitle: 'Game studio',
    vaultBest: 'Best {score}',
    vaultNoScore: 'No score yet',
    favLabel: 'Favourite',
    vaultInserted: 'Playing now',
    vaultProReq: 'Needs Pro',
    vaultEmptyTitle: 'No favourites yet',
    vaultEmptySub: 'Tap the star on a game to keep it here.',

    // DevCartModal
    devTitle: 'Make your own game',
    devGameTitleLbl: 'Name',
    devGameTitlePh: 'Name of the game',
    devEditorTitle: 'Code',
    devErrTitle: 'The code has an error',
    devErrDefault: 'The game could not start. Check the code.',
    devPreparing: 'Preparing',
    devInsertPlay: 'Play',
  },
};

export type LocaleBundle = typeof enLocale;
