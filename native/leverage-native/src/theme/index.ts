// Colours, fonts and spacing taken from the HTML app's dark-blue theme.
export const C: Record<string, string> & {
  bg: string; bg2: string; card: string; card2: string; line: string; text: string; sub: string; dim: string;
  blue: string; blueDk: string; purple: string; purpleDk: string; green: string; gold: string; yellow: string; red: string; grey: string } = {
  bg: '#060D22', bg2: '#0B1736', card: '#111F45', card2: '#18295A', line: 'rgba(160,185,255,.14)',
  text: '#F2F5FF', sub: '#B9C8EE', dim: '#7C8BB5',
  blue: '#3F6BFF', blueDk: '#2747C9', purple: '#7B5CFF', purpleDk: '#5637D6',
  green: '#3DDC84', gold: '#F5C542', yellow: '#FFC94D', red: '#FF5C6C', grey: '#5B6380',
};
export const F = {
  r: 'Inter-400', m: 'Inter-500', sb: 'Inter-600', b: 'Inter-700', xb: 'Inter-800', bl: 'Inter-900',
};
export const FONTS = {
  'Inter-400': require('../../assets/fonts/Inter-400.ttf'), 'Inter-500': require('../../assets/fonts/Inter-500.ttf'),
  'Inter-600': require('../../assets/fonts/Inter-600.ttf'), 'Inter-700': require('../../assets/fonts/Inter-700.ttf'),
  'Inter-800': require('../../assets/fonts/Inter-800.ttf'), 'Inter-900': require('../../assets/fonts/Inter-900.ttf'),
};
export const R = { sm: 10, md: 16, lg: 22, pill: 999 };

/* ---------- the four looks (themes.css): dark blue, sky, zap (black + orange), orange ----------
   Styles are made once when a screen's file first loads, so a theme is applied before the screens load
   (see App.tsx) and changing it restarts the app's JS. */
export type ThemeKey = 'blue' | 'sky' | 'zap' | 'orange';
export const THEMES: Record<ThemeKey, { name: string; c: Partial<typeof C>; grad: [string, string, string]; bar: 'light' | 'dark' }> = {
  blue: { name: 'Dark blue', c: {}, grad: ['#020614', '#060D22', '#0B1736'], bar: 'light' },
  sky: { name: 'Sky blue', grad: ['#63BFF7', '#3FA4EC', '#2A8BD8'], bar: 'light',
    c: { bg: '#3FA4EC', bg2: '#2A8BD8', card: '#2E7FCB', card2: '#3A8FDB', line: 'rgba(255,255,255,.28)', text: '#FFFFFF', sub: '#EAF6FF', dim: '#BFE2FA', blue: '#2F6FED', blueDk: '#1B43A8' } },
  zap: { name: 'Black and orange', grad: ['#000000', '#0A0705', '#140C06'], bar: 'light',
    c: { bg: '#000000', bg2: '#0A0705', card: '#121212', card2: '#1C1C1C', line: 'rgba(255,255,255,.12)', text: '#FFFFFF', sub: '#D8D8D8', dim: '#8A8A8A', blue: '#FF6A1A', blueDk: '#C2470A', purple: '#FF8A3D', purpleDk: '#C2470A' } },
  orange: { name: 'Orange', grad: ['#FF8A2B', '#FF7A1A', '#F06A0A'], bar: 'dark',
    c: { bg: '#FF7A1A', bg2: '#F06A0A', card: '#FFFFFF', card2: '#FFF1E6', line: 'rgba(0,0,0,.9)', text: '#000000', sub: '#1A1A1A', dim: '#5A3A20', blue: '#000000', blueDk: '#000000', purple: '#000000', purpleDk: '#000000' } },
};
export let THEME: ThemeKey = 'blue';
export function applyTheme(k: ThemeKey) { if (!THEMES[k]) return; THEME = k; Object.assign(C, THEMES.blue.c, BASE, THEMES[k].c); }
const BASE = { ...C };
