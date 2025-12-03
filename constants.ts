import { Weapon } from './types';

// The resolution the canvas renders at internally (Viewport)
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

// The actual size of the Camp world
export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 1200;

// The size of the Combat world (Bigger)
export const COMBAT_WIDTH = 3000;
export const COMBAT_HEIGHT = 3000;

export const WEAPONS: Record<string, Weapon> = {
  glock: {
    id: 'glock',
    name: 'Glock 17',
    damage: 10,
    fireRate: 500,
    range: 300,
    price: 0,
    color: '#9ca3af',
    projectileSpeed: 8
  },
  deagle: {
    id: 'deagle',
    name: 'Desert Eagle',
    damage: 45,
    fireRate: 800,
    range: 450,
    price: 70,
    color: '#fbbf24',
    projectileSpeed: 12
  },
  shotgun: {
    id: 'shotgun',
    name: 'Mossberg 500',
    damage: 12,
    fireRate: 900,
    range: 250,
    price: 150,
    color: '#94a3b8',
    projectileSpeed: 9,
    projectileCount: 4,
    spread: 0.4
  },
  ak47: {
    id: 'ak47',
    name: 'AK-47',
    damage: 18,
    fireRate: 150,
    range: 400,
    price: 200,
    color: '#ef4444',
    projectileSpeed: 10
  },
  sniper: {
    id: 'sniper',
    name: 'AWP Sniper',
    damage: 100,
    fireRate: 1500,
    range: 800,
    price: 400,
    color: '#10b981',
    projectileSpeed: 20
  },
  p90: {
    id: 'p90',
    name: 'P90',
    damage: 9,
    fireRate: 60,
    range: 300,
    price: 500,
    color: '#3b82f6',
    projectileSpeed: 11
  },
  minigun: {
    id: 'minigun',
    name: 'Minigun',
    damage: 8,
    fireRate: 40,
    range: 350,
    price: 1200,
    color: '#a855f7',
    projectileSpeed: 10,
    spread: 0.2
  },
  laser: {
    id: 'laser',
    name: 'Laser Rifle',
    damage: 25,
    fireRate: 100,
    range: 600,
    price: 2500,
    color: '#06b6d4',
    projectileSpeed: 25
  }
};

export const LEVEL_1_XP_REQ = 5;

// Formula: 5 * 2^(level-1)
export const getXpForLevel = (level: number) => {
  return 5 * Math.pow(2, level - 1);
};