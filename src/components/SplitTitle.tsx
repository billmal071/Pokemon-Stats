import { useEffect, useRef } from 'react';
import { gsap, reducedMotion } from '../fx/motion';

// Letters rise out of a mask, once, when the title mounts.
export default function SplitTitle({ text, className = 'title' }: { text: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (reducedMotion() || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.ch', { yPercent: 115, rotate: 6, duration: 0.9, ease: 'expo.out', stagger: 0.035 });
    }, ref);
    return () => ctx.revert();
  }, [text]);
  return (
    <h1 ref={ref} className={className} aria-label={text}>
      {[...text].map((c, i) => (
        <span key={i} className="mask" aria-hidden="true"><span className="ch">{c === ' ' ? ' ' : c}</span></span>
      ))}
    </h1>
  );
}
