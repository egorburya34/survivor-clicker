import React, { useState, useEffect, useCallback } from 'react';
import { Camp } from './components/Camp';
import { Combat } from './components/Combat';
import { PlayerState, Scene, Weapon } from './types';
import { WEAPONS, getXpForLevel, LEVEL_1_XP_REQ } from './constants';
import { Coins, Zap, ShoppingCart, Heart, Shield, ArrowUp, X, Crosshair } from 'lucide-react';

const INITIAL_PLAYER: PlayerState = {
  level: 1,
  currentXp: 0,
  xpToNextLevel: LEVEL_1_XP_REQ,
  gold: 0,
  inventory: [WEAPONS.glock],
  equippedWeaponId: 'glock',
  maxSlots: 2, // Start with 2 slots for better UX
  hp: 100,
  maxHp: 100
};

export default function App() {
  const [scene, setScene] = useState<Scene>('CAMP');
  const [player, setPlayer] = useState<PlayerState>(INITIAL_PLAYER);
  const [showShop, setShowShop] = useState(false);
  const [combatResult, setCombatResult] = useState<{gold: number} | null>(null);

  // Level Up Logic
  useEffect(() => {
    if (player.currentXp >= player.xpToNextLevel) {
      const nextLevel = player.level + 1;
      const nextXpReq = getXpForLevel(nextLevel);
      const leftoverXp = player.currentXp - player.xpToNextLevel;

      setPlayer(prev => ({
        ...prev,
        level: nextLevel,
        currentXp: leftoverXp,
        xpToNextLevel: nextXpReq,
        gold: prev.gold + 10,
        maxSlots: prev.maxSlots + 1,
        maxHp: prev.maxHp + 20,
        hp: prev.maxHp + 20
      }));
    }
  }, [player.currentXp, player.xpToNextLevel, player.level]);

  const handleUpdatePlayer = useCallback((newState: Partial<PlayerState>) => {
    setPlayer(prev => ({ ...prev, ...newState }));
  }, []);

  const handleEnterPortal = () => {
    setScene('COMBAT');
    setCombatResult(null);
  };

  const handleDie = (goldEarned: number) => {
    setPlayer(prev => ({ ...prev, gold: prev.gold + goldEarned, hp: prev.maxHp }));
    setCombatResult({ gold: goldEarned });
    setScene('CAMP');
  };

  const buyWeapon = (weapon: Weapon) => {
    if (player.gold >= weapon.price) {
      if (player.inventory.find(w => w.id === weapon.id)) return;
      if (player.inventory.length >= player.maxSlots) return;

      setPlayer(prev => ({
        ...prev,
        gold: prev.gold - weapon.price,
        inventory: [...prev.inventory, weapon]
      }));
    }
  };

  const equipWeapon = (id: string) => {
    setPlayer(prev => ({ ...prev, equippedWeaponId: id }));
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans flex flex-col items-center justify-center p-4 relative overflow-y-auto">
      
      {/* Background decoration */}
      <div className="fixed top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/20 via-gray-950 to-gray-950 -z-10"></div>

      {/* Main UI Container */}
      <div className="w-full max-w-6xl flex flex-col gap-4">

        {/* HUD Bar */}
        <div className="bg-gray-900/60 backdrop-blur-md border border-gray-700/50 p-4 rounded-2xl shadow-2xl flex flex-wrap gap-6 justify-between items-center transition-all hover:border-gray-600/50">
          
          {/* Level & XP */}
          <div className="flex items-center gap-4 min-w-[200px]">
            <div className="flex flex-col items-center justify-center bg-blue-600/20 border border-blue-500/30 rounded-lg h-12 w-12 shrink-0">
              <span className="text-[10px] text-blue-300 font-bold uppercase">Lvl</span>
              <span className="text-xl font-bold text-blue-400 leading-none">{player.level}</span>
            </div>
            <div className="flex flex-col flex-1 min-w-[150px]">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Experience</span>
                <span>{Math.floor(player.currentXp)} / {Math.floor(player.xpToNextLevel)}</span>
              </div>
              <div className="w-full h-2.5 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
                 <div 
                    className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-300 shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                    style={{ width: `${(player.currentXp / player.xpToNextLevel) * 100}%` }}
                 />
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 md:gap-8 bg-black/20 px-6 py-2 rounded-xl border border-white/5 flex-wrap justify-center">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-yellow-500/10 rounded-full text-yellow-400"><Coins size={18} /></div>
              <span className="font-mono text-xl font-bold text-yellow-100">{player.gold}</span>
            </div>
            <div className="hidden md:block h-8 w-px bg-gray-700"></div>
            <div className="flex items-center gap-2">
               <div className="p-1.5 bg-red-500/10 rounded-full text-red-400"><Heart size={18} /></div>
               <span className="font-mono text-xl font-bold text-red-100">{player.hp}/{player.maxHp}</span>
            </div>
            <div className="hidden md:block h-8 w-px bg-gray-700"></div>
            <div className="flex items-center gap-2">
               <div className="p-1.5 bg-purple-500/10 rounded-full text-purple-400"><Shield size={18} /></div>
               <span className="font-mono text-xl font-bold text-purple-100">{player.inventory.length}/{player.maxSlots}</span>
            </div>
          </div>

          {/* Loadout */}
          <div className="flex gap-2 flex-wrap justify-center">
            {player.inventory.map(w => (
              <button
                key={w.id}
                onClick={() => equipWeapon(w.id)}
                className={`group relative w-12 h-12 rounded-xl border-2 flex items-center justify-center transition-all duration-200 ${
                  player.equippedWeaponId === w.id 
                    ? 'border-blue-500 bg-blue-500/20 text-blue-200 shadow-[0_0_15px_rgba(59,130,246,0.4)] scale-105' 
                    : 'border-gray-700 bg-gray-800 text-gray-500 hover:border-gray-500 hover:bg-gray-700'
                }`}
                title={w.name}
              >
                <Crosshair size={20} />
                {player.equippedWeaponId === w.id && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-black"></div>
                )}
                {/* Tooltip */}
                <span className="absolute -bottom-8 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-20">
                  {w.name}
                </span>
              </button>
            ))}
            {Array.from({ length: Math.max(0, player.maxSlots - player.inventory.length) }).map((_, i) => (
               <div key={i} className="w-12 h-12 rounded-xl border-2 border-dashed border-gray-800 bg-gray-900/50 flex items-center justify-center text-gray-700">
                 <span className="text-xl">+</span>
               </div>
            ))}
          </div>
        </div>

        {/* Main Canvas Area */}
        <div className="relative shadow-2xl rounded-lg overflow-hidden border border-gray-800 w-full bg-black">
          {scene === 'CAMP' && (
            <>
              <Camp 
                playerState={player} 
                onUpdatePlayer={handleUpdatePlayer} 
                onEnterPortal={handleEnterPortal}
                onOpenShop={() => setShowShop(true)}
              />
              {combatResult && (
                 <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-20 animate-in fade-in zoom-in duration-300">
                   <div className="bg-gray-900 p-8 rounded-2xl border-2 border-red-500/50 text-center shadow-[0_0_50px_rgba(239,68,68,0.2)] max-w-sm w-full mx-4">
                     <div className="mb-4 inline-flex p-4 bg-red-500/10 rounded-full text-red-500">
                        <Heart size={48} />
                     </div>
                     <h2 className="text-3xl font-bold text-white mb-2 tracking-widest uppercase">Wasted</h2>
                     <div className="my-4 h-px bg-gray-800 w-full"></div>
                     <p className="text-gray-400 mb-1">Loot Secured</p>
                     <p className="text-3xl font-mono text-yellow-400 font-bold mb-6">+{combatResult.gold} Gold</p>
                     <button 
                        onClick={() => setCombatResult(null)}
                        className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg transition-colors"
                     >
                        Respawn
                     </button>
                   </div>
                 </div>
              )}
            </>
          )}
          
          {scene === 'COMBAT' && (
            <Combat playerState={player} onDie={handleDie} />
          )}

          {/* Shop Modal */}
          {showShop && scene === 'CAMP' && (
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200 p-4">
              <div className="bg-gray-900 border border-yellow-600/30 rounded-2xl w-full max-w-4xl h-[90%] md:h-[600px] shadow-2xl relative flex flex-col overflow-hidden">
                
                {/* Header */}
                <div className="p-6 border-b border-gray-800 bg-gray-900 flex justify-between items-center shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-yellow-500/20 rounded-lg text-yellow-500">
                      <ShoppingCart size={24} />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-white">Armory</h2>
                      <p className="text-gray-400 text-sm">Upgrade your arsenal</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowShop(false)}
                    className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-gray-950/50">
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {Object.values(WEAPONS).filter(w => w.id !== 'glock').map(weapon => {
                        const owned = player.inventory.some(w => w.id === weapon.id);
                        const canAfford = player.gold >= weapon.price;
                        const hasSlots = player.inventory.length < player.maxSlots;
                        
                        return (
                          <div key={weapon.id} className={`relative group p-4 rounded-xl border transition-all duration-200 ${owned ? 'bg-gray-800/50 border-gray-700 opacity-70' : 'bg-gray-900 border-gray-700 hover:border-gray-500'}`}>
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h3 className="font-bold text-lg text-white" style={{ color: weapon.color }}>{weapon.name}</h3>
                                <p className="text-xs text-gray-500 uppercase tracking-wider">{weapon.projectileCount && weapon.projectileCount > 1 ? 'Shotgun / Multi' : 'Single Fire'}</p>
                              </div>
                              <div className="px-2 py-1 bg-gray-800 rounded text-xs text-gray-400 font-mono">
                                {weapon.range}m
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-2 text-sm text-gray-400 mb-4">
                              <div className="flex items-center gap-2">
                                <Zap size={14} className="text-yellow-500"/>
                                <span>Dmg: <span className="text-gray-200">{weapon.damage}</span></span>
                              </div>
                              <div className="flex items-center gap-2">
                                <ArrowUp size={14} className="text-blue-500"/>
                                <span>Rate: <span className="text-gray-200">{Math.round(1000/weapon.fireRate)}/s</span></span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between mt-auto">
                               {owned ? (
                                 <span className="w-full py-2 text-center text-sm font-bold text-green-500 bg-green-500/10 rounded-lg border border-green-500/20">OWNED</span>
                               ) : (
                                  <button
                                    onClick={() => buyWeapon(weapon)}
                                    disabled={!canAfford || !hasSlots}
                                    className={`w-full py-2 px-4 rounded-lg font-bold flex items-center justify-center gap-2 transition-all ${
                                      canAfford && hasSlots
                                        ? 'bg-yellow-600 hover:bg-yellow-500 text-white shadow-lg shadow-yellow-600/20' 
                                        : 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700'
                                    }`}
                                  >
                                    {!hasSlots ? (
                                      'INVENTORY FULL'
                                    ) : (
                                      <>
                                        <Coins size={16} /> {weapon.price}
                                      </>
                                    )}
                                  </button>
                               )}
                            </div>
                          </div>
                        );
                      })}
                   </div>
                </div>
                
                {/* Footer */}
                <div className="p-4 bg-gray-900 border-t border-gray-800 flex justify-between items-center text-sm shrink-0">
                   <div className="flex flex-col sm:flex-row gap-2 sm:gap-6">
                      <span className="text-gray-400">Your Balance: <span className="text-yellow-400 font-bold font-mono text-lg ml-1">{player.gold}</span></span>
                      <span className="text-gray-400">Slots: <span className={`${player.inventory.length >= player.maxSlots ? 'text-red-400' : 'text-green-400'} font-bold font-mono text-lg ml-1`}>{player.inventory.length}/{player.maxSlots}</span></span>
                   </div>
                   <div className="text-gray-600 text-xs hidden sm:block">
                      Restock every level up (Slots +1)
                   </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
    </div>
  );
}