import React, { useEffect, useRef } from 'react';
import { PlayerState, Position, FloatingText } from '../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, WORLD_WIDTH, WORLD_HEIGHT } from '../constants';

interface CampProps {
  playerState: PlayerState;
  onUpdatePlayer: (newState: Partial<PlayerState>) => void;
  onEnterPortal: () => void;
  onOpenShop: () => void;
}

export const Camp: React.FC<CampProps> = ({ playerState, onUpdatePlayer, onEnterPortal, onOpenShop }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Start player in the middle of the world
  const posRef = useRef<Position>({ x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 });
  const cameraRef = useRef<Position>({ x: 0, y: 0 });
  
  const keysPressed = useRef<Record<string, boolean>>({});
  const lastXpTick = useRef<number>(0);
  const texts = useRef<FloatingText[]>([]);
  const animationFrameId = useRef<number>(0);

  const playerStateRef = useRef(playerState);

  useEffect(() => {
    playerStateRef.current = playerState;
  }, [playerState]);

  // Zones Layout in the Large World
  const runZone = { x: 100, y: 100, w: 400, h: 800, label: 'TRAINING CAMP' };
  const shopZone = { x: WORLD_WIDTH - 400, y: 200, w: 300, h: 250, label: 'ARMORY' };
  const portalZone = { x: WORLD_WIDTH / 2 - 100, y: WORLD_HEIGHT - 250, w: 200, h: 200, label: 'DARK DIMENSION' };

  useEffect(() => {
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const update = () => {
      // --- PLAYER MOVEMENT ---
      const speed = 5;
      let dx = 0;
      let dy = 0;
      let isMoving = false;

      if (keysPressed.current['KeyW'] || keysPressed.current['ArrowUp']) dy -= speed;
      if (keysPressed.current['KeyS'] || keysPressed.current['ArrowDown']) dy += speed;
      if (keysPressed.current['KeyA'] || keysPressed.current['ArrowLeft']) dx -= speed;
      if (keysPressed.current['KeyD'] || keysPressed.current['ArrowRight']) dx += speed;

      if (dx !== 0 || dy !== 0) isMoving = true;

      if (dx !== 0 && dy !== 0) {
        dx *= 0.707;
        dy *= 0.707;
      }

      const currentX = posRef.current.x;
      const currentY = posRef.current.y;

      const newX = Math.max(15, Math.min(WORLD_WIDTH - 15, currentX + dx));
      const newY = Math.max(15, Math.min(WORLD_HEIGHT - 15, currentY + dy));
      
      posRef.current = { x: newX, y: newY };

      // --- CAMERA UPDATE ---
      // Center camera on player, but clamp to world bounds
      let targetCamX = newX - CANVAS_WIDTH / 2;
      let targetCamY = newY - CANVAS_HEIGHT / 2;

      targetCamX = Math.max(0, Math.min(WORLD_WIDTH - CANVAS_WIDTH, targetCamX));
      targetCamY = Math.max(0, Math.min(WORLD_HEIGHT - CANVAS_HEIGHT, targetCamY));

      // Smooth camera
      cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.1;
      cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.1;

      const camX = cameraRef.current.x;
      const camY = cameraRef.current.y;

      const now = Date.now();

      // --- LOGIC ---

      // Run Zone Logic
      const inRunZone = 
        newX > runZone.x && newX < runZone.x + runZone.w &&
        newY > runZone.y && newY < runZone.y + runZone.h;

      if (inRunZone && isMoving && now - lastXpTick.current > 500) {
        lastXpTick.current = now;
        const currentXp = playerStateRef.current.currentXp;
        onUpdatePlayer({ currentXp: currentXp + 1 });
        
        texts.current.push({
          id: Math.random().toString(),
          x: newX,
          y: newY - 20,
          text: '+1 XP',
          color: '#4ade80',
          life: 60,
          vy: -1
        });
      }

      // Shop Zone Logic
      const inShopZone = 
        newX > shopZone.x && newX < shopZone.x + shopZone.w &&
        newY > shopZone.y && newY < shopZone.y + shopZone.h; 
      
      // Portal Zone Logic
      const pCenterX = portalZone.x + portalZone.w/2;
      const pCenterY = portalZone.y + portalZone.h/2;
      const dxP = newX - pCenterX;
      const dyP = newY - pCenterY;
      const distToPortal = Math.sqrt(dxP*dxP + dyP*dyP);
      const inPortalZone = distToPortal < 60;

      // --- RENDERING ---
      
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // Save context for Camera Translation
      ctx.save();
      ctx.translate(-camX, -camY);

      // 0. World Background
      ctx.fillStyle = '#14532d'; // Deep green
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      
      // Grid/Grass Texture
      ctx.fillStyle = '#166534';
      for(let i=0; i<WORLD_WIDTH; i+=50) {
        for(let j=0; j<WORLD_HEIGHT; j+=50) {
           if ((i+j)%100 === 0) ctx.fillRect(i, j, 4, 4);
        }
      }

      // World Borders
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 20;
      ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      // 1. RUNNING TRACK (The Gym)
      ctx.save();
      // Ground
      ctx.fillStyle = '#78350f'; // Dirt color
      ctx.beginPath();
      ctx.roundRect(runZone.x, runZone.y, runZone.w, runZone.h, 20);
      ctx.fill();
      
      // Track Lines
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.roundRect(runZone.x + 20, runZone.y + 20, runZone.w - 40, runZone.h - 40, 20);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // Label
      ctx.fillStyle = '#fcd34d';
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(runZone.label, runZone.x + runZone.w/2, runZone.y + runZone.h/2);
      if (inRunZone) {
         ctx.fillStyle = '#4ade80';
         ctx.fillText("TRAINING IN PROGRESS...", runZone.x + runZone.w/2, runZone.y + runZone.h/2 + 40);
      }
      ctx.restore();

      // 2. SHOP (The Armory)
      ctx.save();
      const shopRoofY = shopZone.y;
      const shopBodyY = shopZone.y + 50;
      const shopBodyH = shopZone.h - 50;

      // Ground/Pad for Shop
      ctx.fillStyle = '#374151';
      ctx.fillRect(shopZone.x - 20, shopZone.y - 20, shopZone.w + 40, shopZone.h + 40);

      // Building Body
      ctx.fillStyle = '#4b5563'; // Gray wall
      ctx.fillRect(shopZone.x, shopBodyY, shopZone.w, shopBodyH);
      
      // Door
      ctx.fillStyle = '#1f2937'; // Dark door
      ctx.fillRect(shopZone.x + shopZone.w/2 - 40, shopBodyY + shopBodyH - 80, 80, 80);

      // Roof
      ctx.fillStyle = '#b45309'; // Orange/Brown roof
      ctx.beginPath();
      ctx.moveTo(shopZone.x - 20, shopBodyY);
      ctx.lineTo(shopZone.x + shopZone.w/2, shopRoofY - 30);
      ctx.lineTo(shopZone.x + shopZone.w + 20, shopBodyY);
      ctx.fill();

      // Sign
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(shopZone.x + 20, shopBodyY + 10, shopZone.w - 40, 40);
      ctx.fillStyle = '#854d0e';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(shopZone.label, shopZone.x + shopZone.w/2, shopBodyY + 38);

      // Interaction Prompt (World Space)
      if (inShopZone) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText("PRESS 'E' TO ENTER", shopZone.x + shopZone.w/2, shopZone.y + shopZone.h + 40);
        if (keysPressed.current['KeyE']) {
          onOpenShop();
          keysPressed.current['KeyE'] = false; // debounce
        }
      }
      ctx.restore();

      // 3. PORTAL (Go To Die)
      ctx.save();
      
      // Ground scorched
      ctx.fillStyle = '#2e1065';
      ctx.beginPath();
      ctx.arc(pCenterX, pCenterY, 100, 0, Math.PI*2);
      ctx.fill();

      // Pillars
      ctx.fillStyle = '#581c87';
      ctx.fillRect(portalZone.x, portalZone.y, 30, portalZone.h);
      ctx.fillRect(portalZone.x + portalZone.w - 30, portalZone.y, 30, portalZone.h);
      
      // Arch
      ctx.fillRect(portalZone.x, portalZone.y, portalZone.w, 30);

      // Swirl
      ctx.translate(pCenterX, pCenterY);
      ctx.rotate(now / 300);
      
      const gradient = ctx.createRadialGradient(0, 0, 5, 0, 0, 70);
      gradient.addColorStop(0, '#e879f9');
      gradient.addColorStop(1, '#6b21a8');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, 70, 0, Math.PI * 2);
      ctx.fill();
      
      // Sparkles
      ctx.strokeStyle = '#fff';
      for(let i=0; i<6; i++) {
         ctx.rotate(Math.PI / 3);
         ctx.beginPath();
         ctx.moveTo(20, 0); ctx.lineTo(60, 0);
         ctx.stroke();
      }
      
      ctx.restore();

      ctx.fillStyle = '#d8b4fe';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(portalZone.label, pCenterX, portalZone.y + portalZone.h + 40);
      
      if (inPortalZone) {
         ctx.fillStyle = '#fff';
         ctx.fillText("Teleporting...", pCenterX, portalZone.y - 40);
         onEnterPortal();
      }

      // --- PLAYER (Smiley) ---
      ctx.save();
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(newX, newY + 12, 12, 6, 0, 0, Math.PI*2);
      ctx.fill();

      // Body
      ctx.fillStyle = '#facc15'; 
      ctx.beginPath();
      ctx.arc(newX, newY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Face
      ctx.fillStyle = 'black';
      ctx.beginPath();
      ctx.arc(newX - 5, newY - 4, 2.5, 0, Math.PI * 2); // Left Eye
      ctx.arc(newX + 5, newY - 4, 2.5, 0, Math.PI * 2); // Right Eye
      ctx.fill();

      ctx.beginPath();
      ctx.arc(newX, newY + 2, 8, 0.2 * Math.PI, 0.8 * Math.PI); // Smile
      ctx.stroke();
      
      // Name
      ctx.fillStyle = 'white';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Lvl ${playerStateRef.current.level}`, newX, newY - 20);
      ctx.restore();

      // --- FLOATING TEXTS ---
      texts.current.forEach(t => {
        ctx.fillStyle = t.color;
        ctx.font = 'bold 14px Arial';
        ctx.fillText(t.text, t.x, t.y);
        t.y += t.vy;
        t.life--;
      });
      texts.current = texts.current.filter(t => t.life > 0);

      // Restore Context (End Camera)
      ctx.restore();

      // --- HUD (Screen Space) ---
      // Draw directions if buildings are far?
      // Simple text in corner
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(10, 10, 160, 70);
      ctx.fillStyle = 'white';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Pos: ${Math.round(newX)}, ${Math.round(newY)}`, 20, 30);
      ctx.fillText(`Run Zone: Top Left`, 20, 50);
      ctx.fillText(`Shop: Right`, 20, 70);


      animationFrameId.current = requestAnimationFrame(update);
    };

    animationFrameId.current = requestAnimationFrame(update);
    
    return () => {
       cancelAnimationFrame(animationFrameId.current);
    }
  }, [onUpdatePlayer, onEnterPortal, onOpenShop]);

  return (
    <div className="relative border-4 border-gray-700 rounded-lg shadow-2xl overflow-hidden bg-gray-900 mx-auto w-full max-w-full">
       <canvas 
        ref={canvasRef} 
        width={CANVAS_WIDTH} 
        height={CANVAS_HEIGHT}
        className="block w-full h-auto object-contain"
        style={{ aspectRatio: `${CANVAS_WIDTH}/${CANVAS_HEIGHT}`, maxHeight: '80vh' }}
      />
      <div className="absolute bottom-4 left-4 bg-black/60 p-4 rounded-lg backdrop-blur-sm text-sm text-gray-200 pointer-events-none border border-gray-600">
        <p className="font-bold text-yellow-400 mb-1">CONTROLS</p>
        <ul className="list-disc list-inside space-y-1">
          <li><span className="text-white font-bold">WASD</span> to Move</li>
          <li><span className="text-white font-bold">E</span> to Interact</li>
        </ul>
      </div>
    </div>
  );
};