import React, { useEffect, useRef } from 'react';
import { PlayerState, Enemy, Projectile, FloatingText, Position, Obstacle, EnemyType } from '../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, COMBAT_WIDTH, COMBAT_HEIGHT, WEAPONS } from '../constants';

interface CombatProps {
  playerState: PlayerState;
  onDie: (goldEarned: number) => void;
}

export const Combat: React.FC<CombatProps> = ({ playerState, onDie }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game State Refs
  // Start in the middle of the big map
  const playerPos = useRef<Position>({ x: COMBAT_WIDTH / 2, y: COMBAT_HEIGHT / 2 });
  const cameraRef = useRef<Position>({ x: (COMBAT_WIDTH - CANVAS_WIDTH)/2, y: (COMBAT_HEIGHT - CANVAS_HEIGHT)/2 });
  
  const enemies = useRef<Enemy[]>([]);
  const projectiles = useRef<Projectile[]>([]);
  const texts = useRef<FloatingText[]>([]);
  const obstacles = useRef<Obstacle[]>([]);
  const keysPressed = useRef<Record<string, boolean>>({});
  const animationFrameId = useRef<number>(0);
  
  const startTime = useRef<number>(Date.now());
  const lastSpawn = useRef<number>(0);
  const lastShot = useRef<number>(0);
  const goldEarned = useRef<number>(0);
  const currentHp = useRef<number>(playerState.maxHp);
  
  const currentWeapon = WEAPONS[playerState.equippedWeaponId] || WEAPONS.glock;

  // Initialize Obstacles once
  useEffect(() => {
    const obs: Obstacle[] = [];
    const numObstacles = 40;
    
    // Avoid center spawn area
    const safeZone = 300;
    const centerX = COMBAT_WIDTH / 2;
    const centerY = COMBAT_HEIGHT / 2;

    for (let i = 0; i < numObstacles; i++) {
      let x, y, w, h;
      let isValid = false;
      let attempts = 0;

      while (!isValid && attempts < 50) {
        w = 60 + Math.random() * 100;
        h = 60 + Math.random() * 100;
        x = Math.random() * (COMBAT_WIDTH - w);
        y = Math.random() * (COMBAT_HEIGHT - h);
        
        // Check distance from center
        const dx = (x + w/2) - centerX;
        const dy = (y + h/2) - centerY;
        const dist = Math.sqrt(dx*dx + dy*dy);

        if (dist > safeZone) {
          isValid = true;
        }
        attempts++;
      }
      
      if (isValid) {
        obs.push({ x: x!, y: y!, width: w!, height: h! });
      }
    }
    obstacles.current = obs;
  }, []);

  useEffect(() => {
    // Clear keys on mount to prevent stuck keys
    keysPressed.current = {};

    const handleKeyDown = (e: KeyboardEvent) => { keysPressed.current[e.code] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keysPressed.current[e.code] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationFrameId.current);
    };
  }, []);

  // Utility: Circle-Rectangle Collision
  const checkCollision = (cx: number, cy: number, radius: number, rect: Obstacle) => {
    const distX = Math.abs(cx - rect.x - rect.width / 2);
    const distY = Math.abs(cy - rect.y - rect.height / 2);

    if (distX > (rect.width / 2 + radius)) return false;
    if (distY > (rect.height / 2 + radius)) return false;

    if (distX <= (rect.width / 2)) return true; 
    if (distY <= (rect.height / 2)) return true;

    const dx = distX - rect.width / 2;
    const dy = distY - rect.height / 2;
    return (dx * dx + dy * dy <= (radius * radius));
  };

  const spawnEnemy = (difficultyMultiplier: number) => {
    // Spawn at random edge of viewport OR random location far away
    const angle = Math.random() * Math.PI * 2;
    const dist = 600 + Math.random() * 400; // Spawn distance from player
    
    let x = playerPos.current.x + Math.cos(angle) * dist;
    let y = playerPos.current.y + Math.sin(angle) * dist;

    // Clamp to world
    x = Math.max(50, Math.min(COMBAT_WIDTH - 50, x));
    y = Math.max(50, Math.min(COMBAT_HEIGHT - 50, y));

    // Determine Type
    const rand = Math.random();
    let type: EnemyType = 'NORMAL';
    if (rand < 0.15) type = 'TANK';
    else if (rand < 0.4) type = 'RUSHER';

    const baseHp = 20 * difficultyMultiplier;
    let finalHp = baseHp;
    let finalSpeed = 1;
    let finalRadius = 12;
    let finalColor = '#ef4444'; // Red
    let finalDamage = 5 * difficultyMultiplier;

    if (type === 'TANK') {
      finalHp = baseHp * 4;
      finalSpeed = 0.5 + (difficultyMultiplier * 0.1);
      finalRadius = 20;
      finalColor = '#581c87'; // Deep Purple
      finalDamage = 10 * difficultyMultiplier;
    } else if (type === 'RUSHER') {
      finalHp = baseHp * 0.5;
      finalSpeed = 2.5 + (difficultyMultiplier * 0.3);
      finalRadius = 10;
      finalColor = '#eab308'; // Yellow
    } else {
      // Normal
      finalSpeed = 1.2 + (difficultyMultiplier * 0.2);
    }
    
    enemies.current.push({
      id: Math.random().toString(),
      x,
      y,
      width: finalRadius * 2,
      height: finalRadius * 2,
      color: finalColor,
      hp: finalHp,
      maxHp: finalHp,
      damage: finalDamage,
      speed: finalSpeed,
      type: type
    });
  };

  const getNearestEnemy = (x: number, y: number): Enemy | null => {
    let nearest: Enemy | null = null;
    let minDist = Infinity;
    
    for (const enemy of enemies.current) {
      const dx = enemy.x - x;
      const dy = enemy.y - y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      // Limit range check to be generous but not infinite for performance/logic
      if (dist < 800 && dist < minDist) {
        minDist = dist;
        nearest = enemy;
      }
    }
    return nearest;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      const now = Date.now();
      const timeAlive = (now - startTime.current) / 1000;
      const difficultyMultiplier = 1 + Math.floor(timeAlive / 30) * 0.5; // Scale faster

      // --- MOVEMENT ---
      const speed = 5; 
      let dx = 0, dy = 0;
      
      if (keysPressed.current['KeyW'] || keysPressed.current['ArrowUp']) dy -= speed;
      if (keysPressed.current['KeyS'] || keysPressed.current['ArrowDown']) dy += speed;
      if (keysPressed.current['KeyA'] || keysPressed.current['ArrowLeft']) dx -= speed;
      if (keysPressed.current['KeyD'] || keysPressed.current['ArrowRight']) dx += speed;
      
      if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }
      
      let nextX = playerPos.current.x + dx;
      let nextY = playerPos.current.y + dy;

      // Obstacle Collision (Player)
      const playerRadius = 15;
      let collidedX = false;
      let collidedY = false;
      
      for (const obs of obstacles.current) {
        if (checkCollision(nextX, playerPos.current.y, playerRadius, obs)) collidedX = true;
        if (checkCollision(playerPos.current.x, nextY, playerRadius, obs)) collidedY = true;
      }

      if (!collidedX) playerPos.current.x = Math.max(15, Math.min(COMBAT_WIDTH - 15, nextX));
      if (!collidedY) playerPos.current.y = Math.max(15, Math.min(COMBAT_HEIGHT - 15, nextY));

      // --- CAMERA UPDATE ---
      let targetCamX = playerPos.current.x - CANVAS_WIDTH / 2;
      let targetCamY = playerPos.current.y - CANVAS_HEIGHT / 2;

      targetCamX = Math.max(0, Math.min(COMBAT_WIDTH - CANVAS_WIDTH, targetCamX));
      targetCamY = Math.max(0, Math.min(COMBAT_HEIGHT - CANVAS_HEIGHT, targetCamY));

      cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.1;
      cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.1;
      
      const camX = cameraRef.current.x;
      const camY = cameraRef.current.y;

      // --- SPAWNING ---
      // Spawn rate increases with time, capped at 100ms
      const spawnRate = Math.max(100, 1500 - (timeAlive * 30)); 
      if (now - lastSpawn.current > spawnRate) {
        // Limit max enemies to avoid lag
        if (enemies.current.length < 50) {
            spawnEnemy(difficultyMultiplier);
        }
        lastSpawn.current = now;
      }

      // --- TARGETING ---
      const nearestEnemy = getNearestEnemy(playerPos.current.x, playerPos.current.y);
      let aimAngle = 0;
      
      if (nearestEnemy) {
        aimAngle = Math.atan2(nearestEnemy.y - playerPos.current.y, nearestEnemy.x - playerPos.current.x);
      } else if (dx !== 0 || dy !== 0) {
        // Look where moving if no enemy
        aimAngle = Math.atan2(dy, dx);
      } else {
        // Default right
        aimAngle = 0;
      }

      // --- SHOOTING ---
      if (now - lastShot.current > currentWeapon.fireRate && nearestEnemy && Math.sqrt(Math.pow(nearestEnemy.x - playerPos.current.x, 2) + Math.pow(nearestEnemy.y - playerPos.current.y, 2)) <= currentWeapon.range) {
        
        const projectileCount = currentWeapon.projectileCount || 1;
        const spread = currentWeapon.spread || 0;

        for(let i=0; i<projectileCount; i++) {
            let angleOffset = 0;
            if (projectileCount > 1) {
              const step = spread / (projectileCount - 1);
              angleOffset = -spread/2 + (i * step);
            } else {
                angleOffset = (Math.random() - 0.5) * spread; 
            }

            const finalAngle = aimAngle + angleOffset;

            projectiles.current.push({
            id: Math.random().toString(),
            x: playerPos.current.x,
            y: playerPos.current.y,
            vx: Math.cos(finalAngle) * currentWeapon.projectileSpeed,
            vy: Math.sin(finalAngle) * currentWeapon.projectileSpeed,
            damage: currentWeapon.damage,
            color: currentWeapon.color,
            life: 100 // frames
          });
        }
        lastShot.current = now;
      }

      // --- UPDATE ENTITIES ---
      
      // Projectiles
      for (let i = projectiles.current.length - 1; i >= 0; i--) {
        const p = projectiles.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        
        // Wall collisions
        let hitWall = false;
        if (p.x < 0 || p.x > COMBAT_WIDTH || p.y < 0 || p.y > COMBAT_HEIGHT) hitWall = true;
        
        // Obstacle collisions
        if (!hitWall) {
           for (const obs of obstacles.current) {
             if (p.x >= obs.x && p.x <= obs.x + obs.width &&
                 p.y >= obs.y && p.y <= obs.y + obs.height) {
                 hitWall = true;
                 break;
             }
           }
        }

        if (hitWall || p.life <= 0) {
          projectiles.current.splice(i, 1);
          continue;
        }

        for (let j = enemies.current.length - 1; j >= 0; j--) {
          const e = enemies.current[j];
          // Use e.width/2 as radius approx
          const radius = e.width / 2;
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          if (Math.sqrt(dx*dx + dy*dy) < radius + 5) {
            e.hp -= p.damage;
            texts.current.push({
              id: Math.random().toString(),
              x: e.x, y: e.y - 10,
              text: `${p.damage}`,
              color: '#fff',
              life: 20,
              vy: -1
            });
            projectiles.current.splice(i, 1); 
            
            if (e.hp <= 0) {
              const goldDrop = 1; 
              goldEarned.current += goldDrop;
              texts.current.push({
                id: Math.random().toString(),
                x: e.x, y: e.y,
                text: `+${goldDrop}g`,
                color: '#facc15',
                life: 50,
                vy: -1.5
              });
              enemies.current.splice(j, 1);
            }
            break; 
          }
        }
      }

      // Enemies
      for (let i = enemies.current.length - 1; i >= 0; i--) {
        const e = enemies.current[i];
        const angle = Math.atan2(playerPos.current.y - e.y, playerPos.current.x - e.x);
        const radius = e.width / 2;
        
        let nextEX = e.x + Math.cos(angle) * e.speed;
        let nextEY = e.y + Math.sin(angle) * e.speed;

        // Simple soft collision with obstacles (stop if hitting)
        let blocked = false;
        for (const obs of obstacles.current) {
             if (checkCollision(nextEX, nextEY, radius, obs)) {
                 blocked = true;
                 break;
             }
        }

        if (!blocked) {
            e.x = nextEX;
            e.y = nextEY;
        }

        const distToPlayer = Math.sqrt(Math.pow(e.x - playerPos.current.x, 2) + Math.pow(e.y - playerPos.current.y, 2));
        if (distToPlayer < radius + 15) {
          currentHp.current -= 1; // Damage per frame touching
          if (currentHp.current <= 0) {
             onDie(goldEarned.current);
             return; 
          }
        }
      }

      texts.current.forEach(t => { t.y += t.vy; t.life--; });
      texts.current = texts.current.filter(t => t.life > 0);

      // --- RENDER ---
      ctx.clearRect(0,0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // Save for camera
      ctx.save();
      ctx.translate(-camX, -camY);

      // Background
      ctx.fillStyle = '#1f1624'; // Very dark purple/grey
      ctx.fillRect(0, 0, COMBAT_WIDTH, COMBAT_HEIGHT);

      // Grid/Floor
      ctx.strokeStyle = '#32233b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for(let x=0; x<=COMBAT_WIDTH; x+=100) { ctx.moveTo(x,0); ctx.lineTo(x,COMBAT_HEIGHT); }
      for(let y=0; y<=COMBAT_HEIGHT; y+=100) { ctx.moveTo(0,y); ctx.lineTo(COMBAT_WIDTH,y); }
      ctx.stroke();

      // Borders
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 10;
      ctx.strokeRect(0, 0, COMBAT_WIDTH, COMBAT_HEIGHT);

      // Obstacles
      ctx.fillStyle = '#475569'; // Slate 600
      ctx.strokeStyle = '#1e293b'; // Slate 800
      ctx.lineWidth = 4;
      obstacles.current.forEach(obs => {
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
        
        // 3D-ish top effect
        ctx.fillStyle = '#64748b';
        ctx.fillRect(obs.x + 4, obs.y + 4, obs.width - 8, obs.height - 8);
        ctx.fillStyle = '#475569'; // Reset
      });

      // Enemies
      enemies.current.forEach(e => {
        const radius = e.width / 2;
        
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + radius - 2, radius, radius/2, 0, 0, Math.PI*2);
        ctx.fill();

        // Body
        ctx.fillStyle = e.color;
        if (e.type === 'TANK') {
            // Square-ish for Tank
            ctx.fillRect(e.x - radius, e.y - radius, e.width, e.height);
        } else if (e.type === 'RUSHER') {
            // Triangle-ish for Rusher
            ctx.beginPath();
            ctx.moveTo(e.x + Math.cos(now/100)*radius, e.y + Math.sin(now/100)*radius);
            ctx.lineTo(e.x + Math.cos(now/100 + 2.1)*radius, e.y + Math.sin(now/100 + 2.1)*radius);
            ctx.lineTo(e.x + Math.cos(now/100 + 4.2)*radius, e.y + Math.sin(now/100 + 4.2)*radius);
            ctx.fill();
        } else {
            // Circle for Normal
            ctx.beginPath();
            ctx.arc(e.x, e.y, radius, 0, Math.PI*2);
            ctx.fill();
        }

        // Eyes
        ctx.fillStyle = '#fff';
        const eyeOff = radius * 0.4;
        ctx.beginPath();
        ctx.arc(e.x - eyeOff, e.y - eyeOff, radius * 0.25, 0, Math.PI*2);
        ctx.arc(e.x + eyeOff, e.y - eyeOff, radius * 0.25, 0, Math.PI*2);
        ctx.fill();

        // HP Bar
        ctx.fillStyle = 'red';
        ctx.fillRect(e.x - radius, e.y - radius - 10, e.width, 4);
        ctx.fillStyle = 'lime';
        ctx.fillRect(e.x - radius, e.y - radius - 10, e.width * (e.hp / e.maxHp), 4);
      });

      // Projectiles
      projectiles.current.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
        // Trail
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx*2, p.y - p.vy*2);
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      });

      // Player
      ctx.save();
      // Player Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.ellipse(playerPos.current.x, playerPos.current.y + 12, 12, 6, 0, 0, Math.PI*2);
      ctx.fill();

      // Weapon Rendering (Behind/Attached to player)
      ctx.save();
      ctx.translate(playerPos.current.x, playerPos.current.y);
      ctx.rotate(aimAngle);

      // Draw Gun based on ID
      ctx.fillStyle = '#333';
      const gunColor = currentWeapon.color;
      
      if (currentWeapon.id === 'glock') {
          ctx.fillStyle = gunColor;
          ctx.fillRect(10, -3, 12, 6); // Short barrel
      } else if (currentWeapon.id === 'deagle') {
          ctx.fillStyle = gunColor;
          ctx.fillRect(10, -4, 16, 8); // Thicker
      } else if (currentWeapon.id === 'ak47' || currentWeapon.id === 'm4') {
          ctx.fillStyle = '#5c4033'; // Stock
          ctx.fillRect(5, -2, 10, 4);
          ctx.fillStyle = gunColor; // Barrel
          ctx.fillRect(15, -3, 20, 6);
          ctx.fillStyle = '#000'; // Mag
          ctx.fillRect(15, 2, 6, 8);
      } else if (currentWeapon.id === 'sniper') {
          ctx.fillStyle = '#2f3e46';
          ctx.fillRect(10, -3, 35, 6); // Long barrel
          ctx.fillStyle = '#000'; // Scope
          ctx.fillRect(12, -8, 10, 4);
      } else if (currentWeapon.id === 'minigun') {
          ctx.fillStyle = '#444';
          ctx.fillRect(10, -8, 25, 16); // Big body
          ctx.fillStyle = gunColor;
          ctx.fillRect(35, -6, 10, 12); // Barrels
      } else if (currentWeapon.id === 'shotgun') {
          ctx.fillStyle = '#5c4033';
          ctx.fillRect(8, -4, 20, 8);
          ctx.fillStyle = '#222';
          ctx.fillRect(28, -4, 4, 8); // Muzzle
      } else {
          // Generic
          ctx.fillStyle = gunColor;
          ctx.fillRect(12, -3, 15, 6);
      }
      ctx.restore();

      // Player Body
      ctx.fillStyle = '#facc15'; 
      ctx.beginPath();
      ctx.arc(playerPos.current.x, playerPos.current.y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Angry Eyes for Combat
      ctx.fillStyle = 'black';
      ctx.beginPath();
      ctx.moveTo(playerPos.current.x - 10, playerPos.current.y - 8);
      ctx.lineTo(playerPos.current.x - 2, playerPos.current.y - 2); 
      ctx.moveTo(playerPos.current.x + 10, playerPos.current.y - 8);
      ctx.lineTo(playerPos.current.x + 2, playerPos.current.y - 2); 
      ctx.stroke();
      
      ctx.beginPath();
      ctx.arc(playerPos.current.x - 5, playerPos.current.y - 2, 2.5, 0, Math.PI * 2); 
      ctx.arc(playerPos.current.x + 5, playerPos.current.y - 2, 2.5, 0, Math.PI * 2); 
      ctx.fill();

      // Determined Mouth
      ctx.beginPath();
      ctx.moveTo(playerPos.current.x - 5, playerPos.current.y + 6);
      ctx.lineTo(playerPos.current.x + 5, playerPos.current.y + 6);
      ctx.stroke();
      ctx.restore();

      texts.current.forEach(t => {
        ctx.fillStyle = t.color;
        ctx.font = 'bold 16px Arial';
        ctx.fillText(t.text, t.x, t.y);
      });

      ctx.restore(); // End Camera

      // --- HUD (Screen Space) ---
      const grad = ctx.createRadialGradient(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 200, CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 600);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = grad;
      ctx.fillRect(0,0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.fillStyle = 'white';
      ctx.font = 'bold 20px sans-serif';
      ctx.shadowColor = 'black';
      ctx.shadowBlur = 4;
      ctx.fillText(`Time: ${Math.floor(timeAlive)}s`, 20, 40);
      ctx.fillText(`HP: ${Math.ceil(currentHp.current)}/${playerState.maxHp}`, 20, 70);
      ctx.fillText(`Gold: ${goldEarned.current}`, 20, 100);
      
      ctx.fillStyle = '#ef4444';
      ctx.textAlign = 'right';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(difficultyMultiplier > 1 ? `THREAT: ${(difficultyMultiplier-1)*100 + 100}%` : 'THREAT: LOW', CANVAS_WIDTH - 20, 40);
      ctx.shadowBlur = 0;
      ctx.textAlign = 'left';

      // Weapon Info
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(CANVAS_WIDTH/2 - 100, CANVAS_HEIGHT - 60, 200, 40);
      ctx.fillStyle = currentWeapon.color;
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(currentWeapon.name, CANVAS_WIDTH/2, CANVAS_HEIGHT - 35);

      animationFrameId.current = requestAnimationFrame(loop);
    };

    animationFrameId.current = requestAnimationFrame(loop);
  }, [playerState, currentWeapon, onDie]);

  return (
    <div className="relative border-4 border-red-900 rounded-lg shadow-2xl overflow-hidden bg-black mx-auto w-full h-full">
      <canvas 
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="block w-full h-auto object-contain"
        style={{ aspectRatio: `${CANVAS_WIDTH}/${CANVAS_HEIGHT}`, maxHeight: '80vh' }}
      />
    </div>
  );
};