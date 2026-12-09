// The same plant builders as the HTML app (generated from garden.js by `npm run port-plants`).
import * as THREE from 'three';
import { loadTextures } from './textures';
// @ts-ignore generated JS
import { createPlants } from './plants.generated';

export type PlantKit = { plant: (sp: string, gr: number, seed?: number) => THREE.Group; SP: Record<string, { name: string; note: string; leaf: number }> };
let kit: Promise<PlantKit> | null = null;
export const getPlants = () => kit || (kit = loadTextures().then(tex => createPlants(THREE, tex)));
