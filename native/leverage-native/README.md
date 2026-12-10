# Leverage: React Native app

Fully native Expo app (SDK 58, TypeScript, no WebView). The 3D scenes run the HTML prototype's own three.js code through `expo-gl`.

## Run it

Use a **development build**, not Expo Go. The app uses notifications (`expo-notifications`) and restarts itself when you change theme (`expo-updates`), and Expo Go doesn't fully support either.

```bash
npm install
```

```bash
npx expo run:ios
```

or `npx expo run:android`, or an EAS development build (`eas build --profile development`).

Checks:

```bash
npx tsc --noEmit
```

```bash
npx eslint src
```

```bash
npx expo-doctor
```

## Folders

| Folder | What's in it |
|---|---|
| `assets/audio/sfx` | every sound effect (m4a), recorded from the HTML app's sounds |
| `assets/audio/music` | the intro sound and the music bed |
| `assets/fonts` | Inter, weights 400–900 |
| `assets/images` | app icon, splash, Android icons, intro art, pond lily pads |
| `assets/textures` | textures for the 3D scenes, one folder per scene |
| `src/screens` | every screen; `onboarding/` and `home/` hold the onboarding flow, seed watering, project folder, pond map, Next steps, check-in and level-up |
| `src/components` | buttons, cards, 3D views (`SceneView`, `Hero3D`, `PlantView`, `PondGL`) |
| `src/three` | the 3D scenes and their textures (`*.generated.*` are produced from the HTML prototype) |
| `src/logic` | commitments, calendar, XP, care points, growth stages, success %, trophies, seed unlocks |
| `src/state` | app state, saved on the phone (AsyncStorage) |
| `src/audio` | sound and music player, haptics |

## Generated files

The `scripts/port-*.js` and `scripts/bake-*.js` scripts regenerate `src/three/*.generated.*` from the HTML prototype. They expect the prototype next to this project at `../../app-redesign/`. The generated files are already included, so you only need these scripts if the prototype changes.

## Not included

Payments, accounts and a server. Pledges are stored on the phone only, and nothing is charged.
