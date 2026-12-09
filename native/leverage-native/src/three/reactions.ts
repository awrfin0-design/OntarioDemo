// What each species does when you tap it (same families as the HTML home screen).
import * as THREE from 'three';

type Fam = { kind: 'petal' | 'fruit' | 'leaf' | 'needle' | 'spark' | 'drop' | 'snap'; col: number[]; n: number; sound: string; up?: boolean };
const FAM: Record<string, Fam> = {
  cherry: { kind: 'petal', col: [0xF8B7CF, 0xFFD9E6], n: 18, sound: 'twinkle' },
  magnolia: { kind: 'petal', col: [0xF3C6DA, 0xFFFFFF], n: 14, sound: 'twinkle' },
  jacaranda: { kind: 'petal', col: [0xA78BFA, 0xC4B5FD], n: 18, sound: 'twinkle' },
  apple: { kind: 'fruit', col: [0xD93A3A], n: 1, sound: 'tok' }, orange: { kind: 'fruit', col: [0xF39A1E], n: 1, sound: 'tok' },
  peach: { kind: 'fruit', col: [0xF7A072], n: 1, sound: 'tok' }, blackcherry: { kind: 'fruit', col: [0x5A1020], n: 2, sound: 'tok' },
  banana: { kind: 'fruit', col: [0xF2D64B], n: 1, sound: 'tok' }, palm: { kind: 'fruit', col: [0x6B4A2B], n: 1, sound: 'land' },
  maple: { kind: 'leaf', col: [0xC8372D, 0xE87A2B], n: 12, sound: 'swoosh' }, ginkgo: { kind: 'leaf', col: [0xF2C230, 0xE0A820], n: 12, sound: 'swoosh' },
  birch: { kind: 'leaf', col: [0xE8D25A, 0x9BC45A], n: 10, sound: 'swoosh' },
  pine: { kind: 'needle', col: [0x2F5E3A], n: 16, sound: 'soft' }, fir: { kind: 'needle', col: [0x2B5A40], n: 16, sound: 'soft' },
  cypress: { kind: 'needle', col: [0x355E3B], n: 16, sound: 'soft' }, sequoia: { kind: 'needle', col: [0x2F6B3A], n: 16, sound: 'soft' },
  flytrap: { kind: 'snap', col: [0xC0392B], n: 0, sound: 'crunch' },
  cactus: { kind: 'petal', col: [0xFF6FA8, 0xFFD166], n: 6, sound: 'popin' }, joshua: { kind: 'petal', col: [0xF4F1DE], n: 6, sound: 'popin' },
  sunflower: { kind: 'petal', col: [0xFFC93C], n: 10, sound: 'popin' },
  succulent: { kind: 'drop', col: [0x9FD3FF], n: 10, sound: 'pour' },
  honesty: { kind: 'spark', col: [0xF5C542, 0xFFE38A], n: 22, sound: 'goldcoin', up: true },
};
const DEF: Fam = { kind: 'leaf', col: [0x4F9A45, 0x6DB85A], n: 12, sound: 'swoosh' };

export function reactionFor(sp: string, scene: THREE.Scene, h: number) {
  const f = FAM[sp] || DEF;
  const parts: { m: THREE.Mesh; v: THREE.Vector3; spin: THREE.Vector3; life: number; bounce: boolean }[] = [];
  const geo = f.kind === 'fruit' ? new THREE.SphereGeometry(h * .045, 14, 10)
    : f.kind === 'needle' ? new THREE.BoxGeometry(h * .006, h * .04, h * .006)
    : f.kind === 'spark' || f.kind === 'drop' ? new THREE.SphereGeometry(h * .014, 8, 6)
    : new THREE.PlaneGeometry(h * .035, h * .025);
  let snapT = -1;
  return {
    sound: f.sound,
    play() {
      if (f.kind === 'snap') { snapT = 0; return; }
      for (let i = 0; i < f.n; i++) {
        const mat = new THREE.MeshStandardMaterial({ color: f.col[i % f.col.length], side: THREE.DoubleSide, roughness: .6, emissive: f.kind === 'spark' ? f.col[0] : 0x000000, emissiveIntensity: .8, transparent: true });
        const m = new THREE.Mesh(geo, mat);
        const a = Math.random() * Math.PI * 2, r = h * (.1 + Math.random() * .3);
        m.position.set(Math.cos(a) * r, h * (f.up ? .3 + Math.random() * .4 : .55 + Math.random() * .35), Math.sin(a) * r);
        const v = f.up ? new THREE.Vector3((Math.random() - .5) * .2, .5 + Math.random() * .4, (Math.random() - .5) * .2).multiplyScalar(h)
          : new THREE.Vector3((Math.random() - .5) * .3, f.kind === 'fruit' ? 0 : -.1, (Math.random() - .5) * .3).multiplyScalar(h);
        scene.add(m); parts.push({ m, v, spin: new THREE.Vector3(Math.random() * 4, Math.random() * 4, Math.random() * 4), life: 2.4, bounce: f.kind === 'fruit' });
      }
    },
    tick(dt: number) {
      if (snapT >= 0) { snapT += dt; scene.children.forEach(o => { if (o.userData?.sp === 'flytrap') o.scale.y = 1 - Math.sin(Math.min(1, snapT * 4) * Math.PI) * .25; }); if (snapT > .5) snapT = -1; }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.life -= dt;
        const g = f.kind === 'fruit' ? 2.2 : f.kind === 'spark' ? -.05 : .35;
        p.v.y -= g * h * dt; if (f.kind !== 'fruit') p.v.multiplyScalar(1 - dt * 1.5);
        p.m.position.addScaledVector(p.v, dt);
        if (p.m.position.y < .02 && p.bounce) { p.m.position.y = .02; p.v.y = Math.abs(p.v.y) * .35; p.v.x *= .7; p.v.z *= .7; }
        else if (p.m.position.y < .01) { p.m.position.y = .01; p.v.set(0, 0, 0); }
        p.m.rotation.x += p.spin.x * dt; p.m.rotation.z += p.spin.z * dt;
        (p.m.material as THREE.MeshStandardMaterial).opacity = Math.min(1, p.life / .6);
        if (p.life <= 0) { scene.remove(p.m); (p.m.material as THREE.Material).dispose(); parts.splice(i, 1); }
      }
    },
  };
}
