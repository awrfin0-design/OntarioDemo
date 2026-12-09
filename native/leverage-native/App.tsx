// Leverage: full React Native app. Tabs Home | Commit | Settings, behind onboarding.
import React, { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { C, F, FONTS } from './src/theme';
import { StoreProvider, useStore } from './src/state/store';
import { configure, initAudio, startMusic } from './src/audio/sfx';
import HomeScreen from './src/screens/HomeScreen';
import CreateScreen from './src/screens/CreateScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';

const Tab = createBottomTabNavigator();
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: '#0A1330', border: C.line, primary: C.blue, text: C.text } };
const Icon = ({ t, on }: { t: string; on: boolean }) => <Text style={{ fontSize: 20, opacity: on ? 1 : .5 }}>{t}</Text>;

function Root() {
  const { s } = useStore();
  useEffect(() => { initAudio(); }, []);
  useEffect(() => { configure(s.settings); }, [s.settings]);
  useEffect(() => { if (s.ready && s.onboarded) startMusic(); }, [s.ready]);
  if (!s.ready) return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}><ActivityIndicator color={C.blue} /></View>;
  if (!s.onboarded) return <OnboardingScreen />;
  return (
    <NavigationContainer theme={theme}>
      <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: { backgroundColor: '#0A1330', borderTopColor: C.line, height: 84 },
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
  if (!fontsOk) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
