# RetroDeck OS

[![RetroDeck OS, a console in your pocket](docs/hero.png)](https://play.google.com/store/apps/details?id=com.metaframe.retrodeck)

RetroDeck turns an Android phone into a handheld console: a tall LCD on top, a D-pad and two buttons below. It holds 25 small games, a radio and a set of small apps, all drawn in two LCD colors.

[Get it on Google Play](https://play.google.com/store/apps/details?id=com.metaframe.retrodeck) · Made by [MetaFrame Labs](https://www.metaframelabs.space/)

![Eight views of the app: games, console colors, radio, Java games, melodies and paint](docs/screens.png)

## What is inside

| | |
| :--- | :--- |
| **Games** | 25 built-in games with saved best scores. Five are free: snake, falling blocks, brick breaker, a runner and a space shooter. |
| **Console colors** | 112 themes that change the case, the keys and the LCD. 11 are free, and any Pro theme can be tried for 20 seconds. |
| **Keys** | D-pad, number keys or a full keyboard, switched with one key under the LCD. |
| **Java games** | Runs Java ME `.jar` games on the device. No games are included and not every game works. |
| **Radio** | 10 SomaFM stations. |
| **Chat** | An AI chat that can also open games and change settings. It uses your own key (Gemini, OpenAI, Claude, Groq, DeepSeek, xAI, OpenRouter) or your own computer (Ollama, LM Studio). |
| **Messages and phone** | Postcards made of pictures and stamps, contacts and a make-believe phone line. Nothing is sent to real numbers. |
| **Tools** | Melody maker, 16 x 10 paint, notes, calculator, clock, stopwatch, timer, weather, a small web reader and a shell. |
| **Format** | A disk formatting game. It erases nothing. |
| **Game studio** | Write a small game in JavaScript and play it as a cartridge. |

The app is in English and Turkish.

### Free and Pro

Pro is a single payment through Google Play, with no subscription. It opens the other 20 games, all themes, Java games, your own melodies, your own background picture and the game studio.

## Run it

You need Node.js, the Android SDK and a phone or emulator. The Java runtime and the billing module are native code, so Expo Go is not enough.

```bash
git clone https://github.com/metaframe-labs/retrodeck-arcade.git
cd retrodeck-arcade
npm install
npx expo run:android
```

Type check: `npm run typecheck`

### Release builds

Release signing is read from `android/keystore.properties`, which is not in the repository:

```properties
storeFile=your-upload-key.jks
storePassword=...
keyAlias=...
keyPassword=...
```

`storeFile` is relative to `android/app`. Then:

```bash
cd android
./gradlew bundleRelease
```

## Where things are

```text
App.tsx                  The console: case, keys, frame loop
src/hardware/            Keys, LCD parts and case colors
src/arcade/              Games, cartridges and scores
src/os/                  Menu, apps and input (engine/), screens (render/)
src/audio/               Sound engine
src/theme/palettes.ts    The 112 themes
src/services/            Billing, radio, AI providers, updates
src/i18n/                English and Turkish texts
src/j2me/                The view that shows Java games
android/j2me-core/       Java ME runtime
android/dexlib/          Java bytecode to DEX
modules/retro-billing/   Google Play Billing module
scripts/hardware/        Draws the icons, app icon and splash
scripts/sound/           Renders every sound and tune
store-screenshots/       Google Play images and texts
```

`src/services/revenueCatService.ts` keeps its old name, but RevenueCat is gone: it talks to `modules/retro-billing`.

## License

[MIT](LICENSE). The Java runtime builds on J2ME-Loader, JL-Mod and dexlib under the Apache License 2.0; see [NOTICE](NOTICE), [`android/j2me-core`](android/j2me-core/README.md) and [`android/dexlib`](android/dexlib/README.md).

The radio stations belong to [SomaFM](https://somafm.com/). This project is not affiliated with SomaFM.
