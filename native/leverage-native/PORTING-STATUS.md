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
| `garden.js` (plant builders) | All 28 species at every growth stage | `src/three/plants.generated.js`, `src/components/PlantView.tsx` |
| `sfx.js` | Every sound effect and the music | `assets/audio/` (recorded), `src/audio/sfx.ts` |
| Fonts | Inter | `assets/fonts/` |
| Logic | Commitments, calendar, XP, care points, growth stages, success %, trophies, seed unlocks | `src/logic/model.ts` |
| State | Saved on the phone | `src/state/store.tsx` |
| Screens (simplified, to be matched to the prototype) | Home, create commitment, trophies, settings, finish outcomes | `src/screens/` |

## Still to port

| Prototype file | What it is | Plan |
|---|---|---|
| `garden.js` (garden scene) | The walk-around 3D garden, joysticks, seed watering, Honesty Tree | Convert the scene with `port-scene`; rebuild the joysticks and panels as RN views |
| `roadfx.js` | Road effects: breathing bubbles, koi, lily pads, splashes, 3D ground | Koi and lily pads as Reanimated + SVG; the 3D ground via `port-scene` |
| `glass.js` | Liquid-glass day bubbles (GLSL) | Same shader in expo-gl, positioned over the RN road |
| `art3d.js` | Onboarding 3D art: star, cookie, target, stick person | Convert each scene with `port-scene` |
| `kintsugi.js` | The honesty bowl | Convert with `port-scene` |
| `path.js`, `path.css` | The road: days, check-ins, trophy finish, bubble burst | RN components + Reanimated |
| `onboard.js`, `onboard.css` | The full onboarding (about 20 pages, pledge, typewriter, slide to agree) | RN screens |
| `welcome.js`, `screens.js`, `today.js`, `more.js` + CSS | Home, commitment hub, Next steps feed, popups, settings, themes | RN screens matched to screenshots of the prototype |
| Payments, accounts, server | Not in the prototype | To be built by the dev team |
