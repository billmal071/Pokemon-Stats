import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Only the profile page scrolls a story, so the plugin lives here and ships with that page's chunk.
gsap.registerPlugin(ScrollTrigger);

export { ScrollTrigger };
