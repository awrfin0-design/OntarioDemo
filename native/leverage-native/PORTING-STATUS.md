# Porting status: HTML prototype → React Native

The source of truth for the design is the HTML prototype (`app-redesign/src`). This file tracks each part of it and where it lives in this React Native project.

**How the 3D is moved over.** The prototype's three.js scenes are converted by a script, not rewritten, so they keep the same geometry, shaders and animation:
- `npm run port-scene <file> <function> <name>` turns a browser scene module into `src/three/<name>.generated.js`.
- `npm run bake-textures <name>` saves the textures that scene draws with the browser canvas as PNGs in `assets/textures/<name>/`.
- `src/three/SceneView.tsx` runs any converted scene in an expo-gl view.

## Done

| Prototype file | What it is | React Native |
|---|---|---|
| `intro3d.js` | Starry-night intro: figure, lever, seed, tree, lake, moon, Milky Way | `src/components/IntroScene.tsx` + `src/three/intro.generated.js` |
| `art3d.js` | Onboarding 3D art: star, cookie, target, stick person | `src/components/Art3D.tsx` + `src/three/art.generated.js` |
| `kintsugi.js` | The honesty bowl mended with silver | `src/components/KintsugiBowl.tsx` + `src/three/kintsugi.generated.js` |
| `screens.js` (3D mount) | Home plant scene: seed, husk, growth stages, wet soil, tap reactions; 3D coin and trophy | `src/components/Hero3D.tsx`, `HeroCarousel.tsx` + `src/three/hero.generated.js` |
| `welcome.js` (water) | Water your seed: can, spray, three taps, sprout | `src/screens/WaterSeedScreen.tsx` |
| `garden.js` (world + build) | Walk-around garden: island, stream, bridges, grass, trees, mountains, clouds; orbit, tap, arrows, Go In with thumb sticks | `src/screens/GardenScreen.tsx` + `world()` in `src/three/plants.generated.js` |
| `garden.js` (plants) | All 28 species at every growth stage | `src/three/plants.generated.js`, `src/components/PlantView.tsx` |
| `sfx.js` | Every sound and the music | `assets/audio/`, `src/audio/sfx.ts` |
| Logic and state | Commitments, calendar, XP, care, growth, success %, trophies, unlocks, saving | `src/logic/model.ts`, `src/state/store.tsx` |
| Finishing | Trophy / claim or let go / grey bubble burst | `src/screens/FinishSheet.tsx` |
| `path.js`, `roadfx.js` | The road: winding days, check-in, ripples, two koi, drifting lily pads, dragonfly | `src/screens/RoadScreen.tsx`, `src/components/PondLife.tsx`, lily pads in `assets/images/pond/` |
| `roadfx.js` water + `glass.js` | Pond water and liquid-glass day bubbles, the same GLSL shaders | `src/components/PondGL.tsx` + `src/three/pondShader.generated.ts` |
| `welcome.html` / `onboard.js` | Onboarding: intro, achieve, welcome, 100% free, first step, name, commitment, Leverage, I pledge (typewriter, slide to agree), warning, cookies, reminders, share, water your seed | `src/screens/OnboardingScreen.tsx` |
| `path.js` extras | Commitment hub card, day card, catch-up (last 7 days), splash on Yes, week/month goal popup with bonus XP, first-visit road tour | `src/screens/RoadScreen.tsx`, `periodHit` in `src/logic/model.ts` |
| `onboard.js` commitment pages | I will (suggestions by category), # times per / Every / By / On, Starting / Ending, in order to (suggestions that fit), pledge, choose your seed | `src/screens/CreateScreen.tsx` |
| `today.js` | Next steps feed: Overdue / Today / Coming up | `NextSteps` in `src/screens/HomeScreen.tsx` |
| `themes.css` | Four looks: dark blue, sky blue, black and orange, orange | `THEMES` in `src/theme/index.ts`, picker in Settings |
| Trophy cabinet | Detail sheet per trophy, stats | `src/screens/TrophiesScreen.tsx` |

Scene list and conversion rules: `scripts/scenes.json`. Re-run everything with `npm run port-plants && npm run port-scenes && npm run bake-all`.

## Still to do

| Item | Notes |
|---|---|
| Payments, accounts, server | Not in the prototype. Needed before any pledge is charged (Apple in-app rules apply). |
| Theme effects | The four looks change colours. The prototype's extra theme effects (sky clouds and jelly buttons, zap sparks, orange sunburst and sticker buttons) are not ported. |
| Device testing | Builds pass for iOS and Android and `expo-doctor` passes, but nothing has been run on a phone yet. |
| Lint | `npx expo lint` reports React Compiler style rules (mostly `react-hooks/refs` on the usual `useRef(new Animated.Value())` pattern). They don't stop the build. |
