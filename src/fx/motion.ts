import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
