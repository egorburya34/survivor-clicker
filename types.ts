export type Scene = 'CAMP' | 'COMBAT' | 'SHOP_UI';

export interface Weapon {
  id: string;
  name: string;
  damage: number;
  fireRate: number; // ms between shots
  range: number;
  price: number;
  color: string;
  projectileSpeed: number;
  projectileCount?: number; // For shotguns
  spread?: number; // Spread angle in radians
}

export interface PlayerState {
  level: number;
  currentXp: number;
  xpToNextLevel: number;
  gold: number;
  inventory: Weapon[];
  equippedWeaponId: string;
  maxSlots: number;
  hp: number;
  maxHp: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface GameEntity extends Position {
  width: number;
  height: number;
  color: string;
}

export type EnemyType = 'NORMAL' | 'TANK' | 'RUSHER';

export interface Enemy extends GameEntity {
  id: string;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  type: EnemyType;
}

export interface Projectile extends Position {
  id: string;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  life: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  vy: number;
}

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}