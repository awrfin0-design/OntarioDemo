// First launch: the starry-night 3D intro, your name, your first commitment, then watering its seed.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { C, F, R } from '../theme';
import { Btn, H1, P } from '../components/ui';
import IntroScene from '../components/IntroScene';
import CreateScreen from './CreateScreen';
import WaterSeedScreen from './WaterSeedScreen';
import { useStore } from '../state/store';
import { playIntro, startMusic } from '../audio/sfx';

export default function OnboardingScreen() {
  const { d } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
  }, []);

  if (step === 2) return <CreateScreen first onDone={() => setStep(3)} />;
  if (step === 3) return <WaterSeedScreen onDone={() => { d({ t: 'onboard', name: name.trim() }); startMusic(); }} />;
  return (
    <LinearGradient colors={['#020614', '#060D22', '#0B1736']} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, padding: 24 }}>
        {step === 0 && <View style={StyleSheet.absoluteFill}>
          <IntroScene />
          <View style={{ position: 'absolute', left: 24, right: 24, bottom: 40 }}><Btn title="Begin" onPress={() => setStep(1)} sound="next" /></View>
        </View>}
        {step === 1 && <>
          <View style={{ flex: 1, justifyContent: 'center', gap: 14 }}>
            <H1>What should we call you?</H1>
            <P>Just a first name is fine.</P>
            <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={C.dim} style={st.in} maxLength={20} autoFocus />
          </View>
          <Btn title="Next" disabled={!name.trim()} onPress={() => setStep(2)} sound="next" />
        </>}
      </SafeAreaView>
    </LinearGradient>
  );
}
const st = StyleSheet.create({
  title: { color: '#F2F5FF', fontFamily: F.b, fontSize: 44, letterSpacing: -.9 },
  sub: { color: '#B9C8EE', fontFamily: F.m, fontSize: 17 },
  in: { backgroundColor: C.card, color: C.text, fontFamily: F.m, fontSize: 20, borderRadius: R.md, padding: 16, borderWidth: 1, borderColor: C.line },
});
