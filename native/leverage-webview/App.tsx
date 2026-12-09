import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView as RNWebView, WebViewMessageEvent } from 'react-native-webview';

// react-native-webview's class typings don't yet line up with React 19.3's; the component itself works.
const WebView = RNWebView as unknown as React.ComponentType<any>;
import * as Haptics from 'expo-haptics';

// The whole Leverage UI, built from app-redesign (see scripts/sync-web.js).
const APP_HTML: string = require('./web/app-html.js');

// Native bridge: the page's navigator.vibrate becomes real iOS/Android haptics.
const BRIDGE = `
  (function () {
    var post = function (m) { window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
    navigator.vibrate = function (p) { post({ type: 'haptic', pattern: p }); return true; };
    window.LeverageNative = { post: post };
  })();
  true;
`;

export default function App() {
  const web = useRef<RNWebView>(null);

  const onMessage = (e: WebViewMessageEvent) => {
    let m: any;
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.type === 'haptic') {
      const ms = Array.isArray(m.pattern) ? m.pattern[0] : m.pattern;
      Haptics.impactAsync(ms >= 30 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <WebView
        ref={web}
        style={styles.root}
        originWhitelist={['*']}
        source={{ html: APP_HTML, baseUrl: 'https://app.leverage.local/' }}
        injectedJavaScriptBeforeContentLoaded={BRIDGE}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        bounces={false}
        scrollEnabled={false}
        allowsBackForwardNavigationGestures={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#060D22' } });
