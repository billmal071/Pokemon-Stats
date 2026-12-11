import { useEffect, useRef, useState } from 'react';

const BARS = 32; // fftSize (BARS * 2) must be a power of two, or the analyser throws and the bars never draw

// Plays the Pokémon's cry and draws its frequencies as it sounds.
export default function CryButton({ url, name }: { url?: string; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => { cancelAnimationFrame(raf.current); audio.current?.pause(); void ctx.current?.close(); }, []);

  if (!url) return null;

  const play = async () => {
    const el = audio.current ?? new Audio();
    if (!audio.current) {
      audio.current = el;
      el.crossOrigin = 'anonymous';
      el.src = url;
      try {
        const ac = (ctx.current = new AudioContext());
        const analyser = ac.createAnalyser();
        analyser.fftSize = BARS * 2;
        ac.createMediaElementSource(el).connect(analyser);
        analyser.connect(ac.destination);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const draw = () => {
          const c = canvas.current;
          if (c) {
            const g = c.getContext('2d')!;
            const { width: w, height: h } = c;
            g.clearRect(0, 0, w, h);
            analyser.getByteFrequencyData(data);
            g.fillStyle = getComputedStyle(c).getPropertyValue('--accent') || '#fff';
            const bw = w / BARS;
            data.forEach((v, n) => { const bh = Math.max(3, (v / 255) * h); g.fillRect(n * bw + 1, (h - bh) / 2, bw - 2, bh); });
          }
          raf.current = requestAnimationFrame(draw);
        };
        el.addEventListener('play', () => { setPlaying(true); void ac.resume(); cancelAnimationFrame(raf.current); draw(); });
      } catch {
        el.addEventListener('play', () => setPlaying(true));
      }
      el.addEventListener('ended', () => { setPlaying(false); cancelAnimationFrame(raf.current); canvas.current?.getContext('2d')?.clearRect(0, 0, 999, 999); });
    }
    el.currentTime = 0;
    await el.play().catch(() => setPlaying(false));
  };

  return (
    <div className="cry">
      <button type="button" className="btn ghost" onClick={play} aria-label={`Play ${name}'s cry`}>{playing ? 'Playing…' : 'Hear its cry'}</button>
      <canvas ref={canvas} width={BARS * 8} height={48} aria-hidden="true" />
    </div>
  );
}
