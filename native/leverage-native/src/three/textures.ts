// Loads the baked bark / leaf / birch textures into three.js for expo-gl.
import * as THREE from 'three';
import { Asset } from 'expo-asset';

const FILES = {
  bark: require('../../assets/textures/bark.png'),
  leaf: require('../../assets/textures/leaf.png'),
  birch: require('../../assets/textures/birch.png'),
};
export type Tex = Record<keyof typeof FILES, THREE.Texture>;
let cache: Promise<Tex> | null = null;

export function loadTextures(): Promise<Tex> {
  if (cache) return cache;
  cache = (async () => {
    const out: any = {};
    for (const [k, mod] of Object.entries(FILES)) {
      const a = Asset.fromModule(mod); await a.downloadAsync();
      const t = new THREE.Texture();
      // expo-gl reads { localUri } images straight into GL textures.
      (t as any).image = { data: a, localUri: a.localUri || a.uri, width: a.width || 128, height: a.height || 128 };
      (t as any).isDataTexture = true; t.needsUpdate = true;
      out[k] = t;
    }
    return out as Tex;
  })();
  return cache;
}
