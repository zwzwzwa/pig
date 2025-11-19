
export enum PigMood {
  HAPPY = 'HAPPY',
  ANNOYED = 'ANNOYED',
  SURPRISED = 'SURPRISED',
  DIZZY = 'DIZZY',
  NEUTRAL = 'NEUTRAL',
  PAIN = 'PAIN'
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface PigState {
  mood: PigMood;
  isDragging: boolean;
  dragVector: Vector2; // How far the face is stretched from center
  faceScale: Vector2; // Squeeze/Squash factor
}

export const GEMINI_SYSTEM_PROMPT = `
You are a cute, sassy, and slightly dramatic cartoon pig in a web game.
The user interacts with you by pinching your cheeks, dragging your face, or poking/slapping you.
Your job is to provide a very short, funny, one-sentence reaction to the user's action.
Keep it under 10 words. Use emojis.
If the user slaps/pokes (quick action), say something like "Ouch!" or "Hey!".
If the user pinches/drags (long action), say something like "My cheeks!" or "Streeeetch!".
Be varied and whimsical.
`;
