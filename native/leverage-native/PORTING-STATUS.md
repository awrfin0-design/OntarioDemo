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
| Trophy cabinet | Detail sheet per trophy, stats | `src/screens/TrophiesScreen.tsx` |

Scene list and conversion rules: `scripts/scenes.json`. Re-run everything with `npm run port-plants && npm run port-scenes && npm run bake-all`.

## Still to port

| Prototype file | What it is | Plan |
|---|---|---|
| `welcome.js`, `screens.js`, `today.js`, `more.js` + CSS | Commitment hub, Next steps feed, popups, themes | RN screens matched to the prototype |
| `path.js` extras | Week/month goal popups, catch-up for missed days, road intro tour, zoomed day card, splash on Yes | Add to `RoadScreen.tsx` |
| `onboard.js` extras | Per-kind pickers styled as the prototype (Every / By / On / times per), reminder time, start/end pages | Today they are in `CreateScreen.tsx` in a simpler layout |
| Payments, accounts, server | Not in the prototype | Dev team |
