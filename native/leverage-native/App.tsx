// Leverage: full React Native app. Tabs Home | Commit | Settings, behind onboarding.
import { TabBar } from './src/screens/home/parts';
import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C, F, FONTS, THEME, THEMES, applyTheme, ThemeKey } from './src/theme';
import { StoreProvider, useStore } from './src/state/store';
import { configure, initAudio, startMusic } from './src/audio/sfx';

const Tab = createBottomTabNavigator();
const navTheme = () => ({ ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: '#0A1330', border: C.line, primary: C.blue, text: C.text } });
const Icon = ({ t, on }: { t: string; on: boolean }) => <Text style={{ fontSize: 20, opacity: on ? 1 : .5 }}>{t}</Text>;

// Screens load only after the saved theme is applied (their styles read the colours when they load).
let HomeScreen: any, CreateScreen: any, SettingsScreen: any, OnboardingScreen: any;
const loadScreens = () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- screens load after the saved theme is applied, so their styles get the right colours
  HomeScreen = require('./src/screens/HomeScreen').default; CreateScreen = require('./src/screens/CreateScreen').default;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- screens load after the saved theme is applied, so their styles get the right colours
  SettingsScreen = require('./src/screens/SettingsScreen').default; OnboardingScreen = require('./src/screens/OnboardingScreen').default;
};

function Root() {
  const { s } = useStore();
  useEffect(() => { initAudio(); }, []);
  useEffect(() => { configure(s.settings); }, [s.settings]);
  useEffect(() => { if (s.ready && s.onboarded) startMusic(); }, [s.ready, s.onboarded]);
  if (!s.ready) return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}><ActivityIndicator color={C.blue} /></View>;
  if (!s.onboarded) return <OnboardingScreen />;
  return (
    <NavigationContainer theme={navTheme()}>
      <Tab.Navigator tabBar={p => { const r = p.state.routes[p.state.index].name; return r === 'Commit' ? null : <View style={{ height: 92 }}><TabBar on={r === 'Settings' ? 'settings' : 'home'} go={k => p.navigation.navigate(k === 'home' ? 'Home' : k === 'commit' ? 'Commit' : 'Settings')} /></View>; }} screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: C.bg2, borderTopColor: C.line, height: 84 },
        tabBarActiveTintColor: '#fff', tabBarInactiveTintColor: C.dim, tabBarLabelStyle: { fontFamily: F.sb, fontSize: 12 } }}>
        <Tab.Screen name="Home" options={{ tabBarIcon: ({ focused }) => <Icon t="🌱" on={focused} /> }}>
          {({ navigation }) => <HomeScreen onCreate={() => navigation.navigate('Commit')} />}
        </Tab.Screen>
        <Tab.Screen name="Commit" options={{ tabBarIcon: ({ focused }) => <Icon t="＋" on={focused} /> }}>
          {({ navigation }) => <CreateScreen onDone={() => navigation.navigate('Home')} />}
        </Tab.Screen>
        <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarIcon: ({ focused }) => <Icon t="⚙︎" on={focused} /> }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsOk] = useFonts(FONTS);
  const [themed, setThemed] = React.useState(false);
  useEffect(() => { AsyncStorage.getItem('lev.theme').then(k => { if (k) applyTheme(k as ThemeKey); }).catch(() => {}).finally(() => { loadScreens(); setThemed(true); }); }, []);
  if (!fontsOk || !themed) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style={THEMES[THEME].bar} />
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
