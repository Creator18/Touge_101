import * as THREE from 'three';

const std = (opts) => new THREE.MeshStandardMaterial({ flatShading: true, ...opts });

export function createMaterials(color) {
  return {
    paint: std({ color, metalness: 0.3, roughness: 0.45 }),
    glass: std({ color: 0x16222f, metalness: 0.3, roughness: 0.15, side: THREE.DoubleSide }),
    trim: std({ color: 0x1a1a1a, roughness: 0.8 }),
    chrome: std({ color: 0xd0d4d8, metalness: 0.9, roughness: 0.25 }),
    tire: std({ color: 0x141414, roughness: 0.95 }),
    rim: std({ color: 0xa9adb3, metalness: 0.7, roughness: 0.35 }),
    disc: std({ color: 0x5a5a5a, metalness: 0.6, roughness: 0.5 }),
    caliper: std({ color: 0xf2b705, roughness: 0.5 }),
    headlight: std({ color: 0xffffff, emissive: 0xfff4c2, emissiveIntensity: 1.3 }),
    taillight: std({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 1.1 }),
    indicator: std({ color: 0x663300, emissive: 0xff8c00, emissiveIntensity: 0.9 }),
    reverse: std({ color: 0xdddddd, emissive: 0xffffff, emissiveIntensity: 0.25 }),
    plate: std({ color: 0xf2f2f2, roughness: 0.6 }),
    underbody: std({ color: 0x0c0c0c, roughness: 1 }),
  };
}
