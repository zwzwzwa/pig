
import React, { useState, useCallback, useEffect, useRef } from 'react';
import PigFace from './components/PigFace';
import { PigMood, Vector2 } from './types';
import { getPigReaction } from './services/geminiService';

// Simple SVG Cursors encoded as Data URIs
const CURSOR_SLAP = `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="black" stroke="white" stroke-width="2"><path d="M10 9v-4a2 2 0 0 1 4 0v4h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h1z"/></svg>') 16 16, auto`;
const CURSOR_PUNCH = `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="black" stroke="white" stroke-width="2"><path d="M6 4h11a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zm2 2v5m4-5v5m4-5v5"/></svg>') 16 16, auto`;

const App: React.FC = () => {
  const [mood, setMood] = useState<PigMood>(PigMood.HAPPY);
  const [dialogue, setDialogue] = useState<string>("Hi! Poke me, pinch my cheeks, or pick a tool!");
  const [isShaking, setIsShaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [hitEffect, setHitEffect] = useState<{text: string, color: string} | null>(null);
  
  // 'slap' | 'punch' | null (default drag mode)
  const [activeTool, setActiveTool] = useState<'slap' | 'punch' | null>(null);
  
  // Timer reference for resetting mood
  const moodTimerRef = useRef<number | null>(null);

  const setTemporaryMood = (newMood: PigMood, duration: number = 2000) => {
    setMood(newMood);
    if (moodTimerRef.current) clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      setMood(PigMood.HAPPY);
    }, duration);
  };

  const handleInteractionStart = () => {
    if (!activeTool) {
      setMood(PigMood.SURPRISED);
    }
  };

  const handleInteractionMove = (vector: Vector2) => {
    // If stretched too far, look dizzy or annoyed
    const dist = Math.sqrt(vector.x ** 2 + vector.y ** 2);
    if (dist > 80) {
       setMood(PigMood.DIZZY);
    }
  };

  const handleInteractionEnd = useCallback(async (distance: number, duration: number) => {
    // Only process drag/pinch logic if no tool is active
    if (activeTool) return;

    // Heuristic to distinguish between a "Slap/Poke" (short time, low distance) and a "Pinch/Pull" (long distance or time)
    
    let actionDescription = "";
    let newMood = PigMood.HAPPY;

    // Quick tap/slap (Manual poke without tool)
    if (duration < 200 && distance < 30) {
        actionDescription = "The user poked the pig's nose.";
        newMood = PigMood.SURPRISED;
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
    } 
    // Long pull/pinch
    else if (distance > 50) {
        actionDescription = "The user pinched and stretched the pig's cheek really far.";
        newMood = PigMood.DIZZY;
    }
    // Gentle tug
    else {
        actionDescription = "The user gently squeezed the pig's cheek.";
        newMood = PigMood.HAPPY;
    }

    setTemporaryMood(newMood);

    // Call Gemini
    setIsThinking(true);
    try {
      const reaction = await getPigReaction(actionDescription);
      setDialogue(reaction);
    } catch (e) {
      setDialogue("Oink!");
    } finally {
      setIsThinking(false);
    }

  }, [activeTool]);

  // Logic to execute the attack when clicking the pig with a tool
  const executeToolAction = async (type: 'slap' | 'punch') => {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), type === 'punch' ? 600 : 400);

      let actionDesc = "";
      let newMood = PigMood.HAPPY;
      
      if (type === 'slap') {
          actionDesc = "The user slapped the pig's face hard! It hurts!";
          newMood = PigMood.PAIN;
          const effects = ['SMACK!', 'WHACK!', 'OUCH!', 'SLAP!'];
          setHitEffect({ 
            text: effects[Math.floor(Math.random() * effects.length)], 
            color: 'text-pink-600' 
          });
      } else {
          actionDesc = "The user punched the pig in the face with a fist!";
          newMood = PigMood.DIZZY;
          setHitEffect({ text: 'POW!', color: 'text-red-600' });
      }

      // Clear hit effect after animation
      setTimeout(() => setHitEffect(null), 800);

      setTemporaryMood(newMood, 3000);
      
      setIsThinking(true);
      try {
        const reaction = await getPigReaction(actionDesc);
        setDialogue(reaction);
      } catch (e) {
        setDialogue(type === 'slap' ? "Ouch!" : "Oof!");
      } finally {
        setIsThinking(false);
      }
  };

  const toggleTool = (tool: 'slap' | 'punch') => {
      if (activeTool === tool) {
          setActiveTool(null); // Deselect
      } else {
          setActiveTool(tool); // Select
      }
  };

  // Determine cursor style based on active tool
  const getCursorStyle = () => {
      if (activeTool === 'slap') return { cursor: CURSOR_SLAP };
      if (activeTool === 'punch') return { cursor: CURSOR_PUNCH };
      return {};
  };

  return (
    <div 
        className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-pink-50 to-pink-100 p-4 relative overflow-hidden"
        style={getCursorStyle()}
    >
      
      {/* Background decoration circles */}
      <div className="absolute top-10 left-10 w-32 h-32 bg-pink-200 rounded-full opacity-50 blur-2xl animate-pulse"></div>
      <div className="absolute bottom-20 right-10 w-48 h-48 bg-purple-200 rounded-full opacity-50 blur-3xl"></div>

      {/* Hit Effect Overlay */}
      {hitEffect && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
           <div className={`text-7xl font-black ${hitEffect.color} drop-shadow-2xl animate-bounce`} style={{ animationDuration: '0.5s' }}>
             {hitEffect.text}
           </div>
        </div>
      )}

      {/* Main Game Container */}
      <div className="z-10 flex flex-col items-center space-y-6 w-full max-w-md">
        
        {/* Speech Bubble */}
        <div className="relative bg-white px-6 py-4 rounded-2xl shadow-xl border-2 border-pink-200 max-w-[300px] text-center transition-all duration-300 transform hover:scale-105 min-h-[80px] flex items-center justify-center">
           {isThinking ? (
             <div className="flex space-x-1 justify-center items-center h-6">
               <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
               <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
               <div className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
             </div>
           ) : (
             <p className="text-pink-800 font-bold font-sans text-lg">{dialogue}</p>
           )}
           {/* Speech bubble tail */}
           <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-6 h-6 bg-white border-b-2 border-r-2 border-pink-200 rotate-45"></div>
        </div>

        {/* The Pig */}
        <div className="relative py-2">
           <PigFace 
              mood={mood} 
              isShaking={isShaking}
              activeTool={activeTool}
              onInteractStart={handleInteractionStart}
              onInteractEnd={handleInteractionEnd}
              onInteractMove={handleInteractionMove}
              onToolUse={() => activeTool && executeToolAction(activeTool)}
           />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-8 z-20">
            <button 
                onClick={() => toggleTool('slap')}
                className={`group relative flex flex-col items-center justify-center w-20 h-20 rounded-full border-4 transition-all hover:scale-105
                    ${activeTool === 'slap' 
                        ? 'bg-pink-100 border-pink-500 shadow-[inset_0_4px_6px_rgba(0,0,0,0.1)] scale-95' 
                        : 'bg-white border-pink-300 shadow-[0_8px_0_#fbcfe8] active:translate-y-2 active:shadow-none'
                    }
                `}
                title="Toggle Slap Mode"
            >
                <span className="text-3xl group-hover:-rotate-12 transition-transform">👋</span>
                <span className="text-xs font-bold text-pink-500 mt-1">SLAP</span>
                {activeTool === 'slap' && <span className="absolute -top-2 -right-2 w-4 h-4 bg-green-400 rounded-full border-2 border-white"></span>}
            </button>

            <button 
                 onClick={() => toggleTool('punch')}
                 className={`group relative flex flex-col items-center justify-center w-20 h-20 rounded-full border-4 transition-all hover:scale-105
                    ${activeTool === 'punch' 
                        ? 'bg-red-100 border-red-500 shadow-[inset_0_4px_6px_rgba(0,0,0,0.1)] scale-95' 
                        : 'bg-white border-red-400 shadow-[0_8px_0_#fca5a5] active:translate-y-2 active:shadow-none'
                    }
                 `}
                 title="Toggle Punch Mode"
            >
                <span className="text-3xl group-hover:rotate-12 transition-transform">👊</span>
                <span className="text-xs font-bold text-red-600 mt-1">PUNCH</span>
                {activeTool === 'punch' && <span className="absolute -top-2 -right-2 w-4 h-4 bg-green-400 rounded-full border-2 border-white"></span>}
            </button>
        </div>

        {/* Instructions */}
        <div className="text-center pt-4">
           <h1 className="text-3xl font-black text-pink-600 tracking-tight opacity-90">PIGGY POKE</h1>
           <p className="text-pink-400 text-sm font-medium opacity-80">
             {activeTool ? 'Tap the pig to HIT him!' : 'Drag face • Tap nose • Select tool'}
           </p>
        </div>
      </div>
      
      {/* API Key Warning if missing */}
      {!process.env.API_KEY && (
          <div className="absolute bottom-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative max-w-sm text-xs">
            <strong className="font-bold">Demo Mode: </strong>
            <span className="block sm:inline">Gemini API Key missing. AI reactions disabled.</span>
          </div>
      )}
    </div>
  );
};

export default App;
