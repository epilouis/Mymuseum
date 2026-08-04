import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useExperience } from '../../context/ExperienceContext.jsx';

/**
 * MuseumDoors
 * ───────────────────────────────────────────────────────────────────────
 * A pair of tall doors covering the screen. On mount, GSAP slides them
 * apart (with a warm light "bloom" growing in the gap between them),
 * revealing the museum hallway underneath. When the animation finishes
 * we hand off to phase "museum", which mounts the 3D scene's camera
 * path and starts the music.
 *
 * This is deliberately plain DOM + GSAP rather than a 3D door mesh —
 * it is faster to load, animates more crisply, and the payoff (the
 * reveal of the real 3D hallway) reads more dramatically against a
 * flat black doorway than a rendered one would.
 */
export default function MuseumDoors() {
  const { phase, setPhase } = useExperience();
  const leftRef = useRef(null);
  const rightRef = useRef(null);
  const glowRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (phase !== 'doors') return undefined;

    const tl = gsap.timeline({
      delay: 0.4,
      onComplete: () => setPhase('museum'),
    });

    tl.to(glowRef.current, {
      opacity: 1,
      duration: 1.4,
      ease: 'sine.inOut',
    })
      .to(
        leftRef.current,
        { xPercent: -100, duration: 3.2, ease: 'power2.inOut' },
        '<0.2',
      )
      .to(
        rightRef.current,
        { xPercent: 100, duration: 3.2, ease: 'power2.inOut' },
        '<',
      )
      .to(containerRef.current, { opacity: 0, duration: 0.8, ease: 'sine.in' }, '-=0.4');

    return () => tl.kill();
  }, [phase, setPhase]);

  if (phase !== 'doors') return null;

  return (
    <div className="doors-container" ref={containerRef}>
      <div className="doors-glow" ref={glowRef} />
      <div className="door door-left" ref={leftRef} />
      <div className="door door-right" ref={rightRef} />
    </div>
  );
}
