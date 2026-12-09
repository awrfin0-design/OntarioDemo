# Leverage — native app (WebView version)

The whole Leverage UI from `app-redesign/` running inside a native iOS / Android app (Expo + React Native).
Every screen, 3D scene, shader, animation and sound is the same code as the HTML build, so it looks identical.

## Run it
```
npm install
npx expo start          # scan the QR with Expo Go, or press i / a for a simulator
```

## Update after changing the design
```
cd ../../app-redesign && python3 build.py
cd ../native/leverage-webview && npm run sync-web
```
`sync-web` copies `road-spatial-crystal.html` in, bundles three.js and the Inter font (so the app works with
no internet), and hides the prototype's demo buttons.

## Submit to the App Store
```
npm install -g eas-cli
eas login
eas build --platform ios
eas submit --platform ios
```
Needs an Apple Developer account. Set `ios.bundleIdentifier` in `app.json` to your own before the first build.

## What's native vs web
- Native: the app shell, status bar, haptics (the page's vibrate calls become real iOS/Android haptics).
- Web (inside the WebView): all UI, 3D, sound. Saved data uses the WebView's local storage on the phone.
- Not yet: accounts, a server, real payments, push notifications. The HTML has no backend, so data lives on one phone.
