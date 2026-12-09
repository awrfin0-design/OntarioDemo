# Leverage — full React Native app (phase 1)

A fully native Expo app (no WebView). The 3D plants are the same three.js code as the HTML app, running natively through `expo-gl`.

## Run it

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `i` / `a` for a simulator.

## Folders

| Folder | What's in it |
|---|---|
| `assets/audio/sfx` | 61 sound effects (m4a), recorded from the HTML app's sounds |
| `assets/audio/music` | `intro.m4a` (the intro sound), `ambient.m4a` (the music bed) |
| `assets/fonts` | Inter, weights 400–900 |
| `assets/images` | app icon, splash, Android icons |
| `assets/textures` | bark, leaf and birch textures for the 3D plants |
| `src/logic` | commitments, calendar, XP, care points, growth stages, trophies, seed unlocks |
| `src/state` | the app's state, saved on the phone (AsyncStorage) |
| `src/three` | plant builders (generated), textures, tap reactions |
| `src/audio` | sound and music player, haptics |
| `src/components` | buttons, cards, option pills, `PlantView` (3D) |
| `src/screens` | onboarding, home, create, finish/trophy, trophies, settings |

## Generated files

- `npm run port-plants` regenerates `src/three/plants.generated.js` from `app-redesign/src/shared/garden.js`, so tree changes in the HTML app carry over.
- `npm run names` regenerates the species names.
- `npm run audio-manifest` regenerates the sound list after adding clips to `assets/audio`.

## What phase 1 covers

- Onboarding: intro (sequoia + intro sound + "Leverage"), name, first commitment
- Home: level and XP, swipeable 3D plants (one per commitment, plus the Honesty Tree), tap a plant for its reaction
- Commitment cards: Yes / No check-in, last 7 days, movable end date
- "That's it for today", then the pledge release, one at a time
- Care points and growth stages per plant
- Finishing: 100% trophy, 40–99% claim or let go, under 40% the grey trophy bursts into bubbles
- Trophy cabinet with a detail sheet; stats
- Settings: sound, music, volume, skip to next day, reset

## Later phases (see PORTING-STATUS.md)

1. Full onboarding flow (pledge, reminders, share)
2. The road / path animation per commitment
3. The 3D garden you walk around in
4. The starry-night 3D intro scene
5. Real payments for pledges (Apple requires in-app purchase or an approved payment flow), accounts and a server

Not yet tested on a physical phone.
