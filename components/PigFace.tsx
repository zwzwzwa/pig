
import React, { useRef, useEffect, useState } from 'react';
import { PigMood, Vector2 } from '../types';

interface PigFaceProps {
  mood: PigMood;
  isShaking: boolean;
  activeTool: 'slap' | 'punch' | null;
  onInteractStart: () => void;
  onInteractEnd: (dragDistance: number, duration: number) => void;
  onInteractMove: (vector: Vector2) => void;
  onToolUse: () => void;
}

const PigFace: React.FC<PigFaceProps> = ({ 
  mood, 
  isShaking,
  activeTool,
  onInteractStart, 
  onInteractEnd, 
  onInteractMove,
  onToolUse
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Physics state (using Refs for performance to avoid React render loop overhead on mousemove)
  const dragStartPos = useRef<Vector2 | null>(null);
  const currentDrag = useRef<Vector2>({ x: 0, y: 0 });
  const startTime = useRef<number>(0);
  
  // Visual state for React rendering
  const [visualDrag, setVisualDrag] = useState<Vector2>({ x: 0, y: 0 });
  const [eyeBlink, setEyeBlink] = useState(false);

  // Blinking logic
  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        setEyeBlink(true);
        setTimeout(() => setEyeBlink(false), 150);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault(); // Prevent scrolling/selection
    
    // If a tool is active, we don't drag, we just "use" the tool
    if (activeTool) {
        onToolUse();
        return;
    }

    svgRef.current?.setPointerCapture(e.pointerId);
    
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    startTime.current = Date.now();
    onInteractStart();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (activeTool) return; // No dragging in tool mode
    if (!dragStartPos.current) return;

    const dx = e.clientX - dragStartPos.current.x;
    const dy = e.clientY - dragStartPos.current.y;
    
    // Limit the drag distance to keep the pig on screen
    const maxDrag = 100;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const scale = distance > maxDrag ? maxDrag / distance : 1;
    
    currentDrag.current = { x: dx * scale, y: dy * scale };
    setVisualDrag({ ...currentDrag.current }); // Trigger re-render for smooth SVG update
    onInteractMove(currentDrag.current);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (activeTool) return;
    if (!dragStartPos.current) return;
    
    svgRef.current?.releasePointerCapture(e.pointerId);
    
    const duration = Date.now() - startTime.current;
    const distance = Math.sqrt(currentDrag.current.x ** 2 + currentDrag.current.y ** 2);
    
    onInteractEnd(distance, duration);
    
    // Spring back animation
    const springBack = () => {
        const friction = 0.8;
        
        // Simple decay animation
        const animate = () => {
            if (!dragStartPos.current) { // Only animate if we aren't dragging again
                 currentDrag.current.x *= friction;
                 currentDrag.current.y *= friction;
                 
                 // Snap to zero if close enough
                 if (Math.abs(currentDrag.current.x) < 0.5 && Math.abs(currentDrag.current.y) < 0.5) {
                     currentDrag.current = { x: 0, y: 0 };
                     setVisualDrag({ x: 0, y: 0 });
                     return; 
                 }
                 
                 setVisualDrag({ ...currentDrag.current });
                 requestAnimationFrame(animate);
            }
        };
        requestAnimationFrame(animate);
    };
    
    dragStartPos.current = null;
    springBack();
  };

  // Dynamic SVG Path generation for the head
  // This creates the "elastic" effect
  const getHeadPath = () => {
    const baseX = 200;
    const baseY = 200;
    const rX = 120; // Base Radius X
    const rY = 110; // Base Radius Y
    
    // Deform based on drag
    const dragX = visualDrag.x * 0.6; // Dampen the movement for the skin
    const dragY = visualDrag.y * 0.6;

    // 4 Control Points for a rough circle (Bezier approximation)
    // We shift these points based on the drag vector
    
    // Top Point
    const tX = baseX + dragX * 0.8; 
    const tY = baseY - rY + dragY * 0.2;
    
    // Right Point
    const rPX = baseX + rX + dragX * 0.2;
    const rPY = baseY + dragY * 0.8;
    
    // Bottom Point
    const bX = baseX + dragX * 0.5;
    const bY = baseY + rY + dragY * 0.5;
    
    // Left Point
    const lPX = baseX - rX + dragX * 0.2;
    const lPY = baseY + dragY * 0.8;

    // Kappa for bezier circle
    const k = 0.552284749831;
    const kRx = rX * k;
    const kRy = rY * k;

    return `
      M ${tX} ${tY} 
      C ${tX + kRx} ${tY}, ${rPX} ${rPY - kRy}, ${rPX} ${rPY} 
      C ${rPX} ${rPY + kRy}, ${bX + kRx} ${bY}, ${bX} ${bY} 
      C ${bX - kRx} ${bY}, ${lPX} ${lPY + kRy}, ${lPX} ${lPY} 
      C ${lPX} ${lPY - kRy}, ${tX - kRx} ${tY}, ${tX} ${tY} 
      Z
    `;
  };

  // Eyes position moves with drag but lags slightly
  const eyeOffsetX = visualDrag.x * 0.8;
  const eyeOffsetY = visualDrag.y * 0.8;
  
  // Nose moves the most
  const noseOffsetX = visualDrag.x * 1.0;
  const noseOffsetY = visualDrag.y * 1.0;

  // Determine cursor style class for the specific SVG element
  const cursorClass = activeTool ? '' : 'cursor-grab active:cursor-grabbing';

  return (
    <div className={`w-[400px] h-[400px] select-none ${isShaking ? 'shake-anim' : ''}`}>
      <svg 
        ref={svgRef}
        viewBox="0 0 400 400" 
        className={`w-full h-full touch-none pig-skin-shadow ${cursorClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {/* Defs for gradients */}
        <defs>
          <radialGradient id="skinGradient" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fbcfe8" /> {/* pink-200 */}
            <stop offset="100%" stopColor="#f472b6" /> {/* pink-400 */}
          </radialGradient>
          <radialGradient id="blushGradient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(236, 72, 153, 0.4)" />
            <stop offset="100%" stopColor="rgba(236, 72, 153, 0)" />
          </radialGradient>
        </defs>

        {/* Ears (Behind head) */}
        <g transform={`translate(${visualDrag.x * 0.3}, ${visualDrag.y * 0.3})`}>
            {/* Left Ear */}
            <path d="M 110 130 L 80 60 L 160 100 Z" fill="#f9a8d4" stroke="#db2777" strokeWidth="4" strokeLinejoin="round" />
            {/* Right Ear */}
            <path d="M 290 130 L 320 60 L 240 100 Z" fill="#f9a8d4" stroke="#db2777" strokeWidth="4" strokeLinejoin="round" />
        </g>

        {/* Dynamic Head Shape */}
        <path 
          d={getHeadPath()} 
          fill="url(#skinGradient)" 
          stroke="#db2777" 
          strokeWidth="5" 
        />

        {/* Face Features Container */}
        <g>
            {/* Cheeks / Blush */}
            <circle cx={140 + eyeOffsetX * 0.5} cy={230 + eyeOffsetY * 0.5} r="25" fill="url(#blushGradient)" />
            <circle cx={260 + eyeOffsetX * 0.5} cy={230 + eyeOffsetY * 0.5} r="25" fill="url(#blushGradient)" />

            {/* Slap Mark (Only in PAIN mood) */}
            {mood === PigMood.PAIN && (
                 <g transform={`translate(${visualDrag.x * 0.6}, ${visualDrag.y * 0.6})`}>
                     <circle cx="140" cy="220" r="40" fill="rgba(220, 38, 38, 0.3)" filter="blur(5px)" />
                 </g>
            )}

            {/* Eyes */}
            <g transform={`translate(${eyeOffsetX}, ${eyeOffsetY})`}>
                {mood === PigMood.PAIN ? (
                     /* Pain Eyes > < */
                     <>
                       <path d="M 135 165 L 155 175 L 135 185" stroke="#333" strokeWidth="6" strokeLinecap="round" fill="none" />
                       <path d="M 165 165 L 145 175 L 165 185" stroke="#333" strokeWidth="6" strokeLinecap="round" fill="none" />
                       
                       <path d="M 255 165 L 235 175 L 255 185" stroke="#333" strokeWidth="6" strokeLinecap="round" fill="none" />
                       <path d="M 225 165 L 245 175 L 225 185" stroke="#333" strokeWidth="6" strokeLinecap="round" fill="none" />
                     </>
                ) : eyeBlink || mood === PigMood.DIZZY ? (
                     /* Closed or Dizzy Eyes */
                     <>
                        <path d="M 140 170 Q 160 170 180 170" stroke="#000" strokeWidth="5" fill="none" />
                        <path d="M 220 170 Q 240 170 260 170" stroke="#000" strokeWidth="5" fill="none" />
                     </>
                ) : (
                    /* Normal Eyes */
                    <>
                        <circle cx="160" cy="170" r="15" fill="#000" />
                        <circle cx="240" cy="170" r="15" fill="#000" />
                    </>
                )}
                
                {/* Eyebrows based on mood */}
                {(mood === PigMood.ANNOYED || mood === PigMood.PAIN) && (
                    <>
                      <path d="M 135 150 L 175 165" stroke="#000" strokeWidth="3" strokeLinecap="round" />
                      <path d="M 265 150 L 225 165" stroke="#000" strokeWidth="3" strokeLinecap="round" />
                    </>
                )}
                {mood === PigMood.SURPRISED && (
                    <>
                      <path d="M 140 145 Q 160 135 180 145" stroke="#000" strokeWidth="3" strokeLinecap="round" />
                      <path d="M 220 145 Q 240 135 260 145" stroke="#000" strokeWidth="3" strokeLinecap="round" />
                    </>
                )}
                
                {/* Tears for PAIN */}
                {mood === PigMood.PAIN && (
                     <circle cx="270" cy="190" r="5" fill="#60a5fa" className="animate-pulse" />
                )}
            </g>

            {/* Nose (Snout) */}
            <g transform={`translate(${noseOffsetX}, ${noseOffsetY})`}>
                <ellipse cx="200" cy="220" rx="50" ry="35" fill="#fbcfe8" stroke="#db2777" strokeWidth="4" />
                {/* Nostrils */}
                <ellipse cx="185" cy="220" rx="8" ry="12" fill="#db2777" />
                <ellipse cx="215" cy="220" rx="8" ry="12" fill="#db2777" />
            </g>

            {/* Mouth */}
            <g transform={`translate(${noseOffsetX * 0.9}, ${noseOffsetY * 0.9})`}>
               {mood === PigMood.PAIN ? (
                   /* Grimace Mouth */
                   <path d="M 185 280 Q 200 265 215 280 Q 200 295 185 280" fill="#9f1239" stroke="#db2777" strokeWidth="3" />
               ) : mood === PigMood.HAPPY || mood === PigMood.NEUTRAL ? (
                   <path d="M 180 270 Q 200 285 220 270" fill="none" stroke="#db2777" strokeWidth="4" strokeLinecap="round" />
               ) : mood === PigMood.SURPRISED ? (
                   <circle cx="200" cy="275" r="10" fill="#db2777" />
               ) : (
                   /* Annoyed/Other line mouth */
                   <path d="M 180 280 Q 200 270 220 280" fill="none" stroke="#db2777" strokeWidth="4" strokeLinecap="round" />
               )}
            </g>
        </g>
      </svg>
    </div>
  );
};

export default PigFace;
