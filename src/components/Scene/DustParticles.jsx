import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperience } from '../../context/ExperienceContext.jsx';
import { getSectionAt, HALL_LENGTH } from '../../data/timeline.js';

/**
 * DustParticles
 * ───────────────────────────────────────────────────────────────────────
 * Slow-drifting motes of dust through the hallway, the kind you only
 * notice inside a light beam. A single instanced Points cloud spanning
 * the whole hall length, so it's cheap regardless of how long the
 * museum is.
 *
 * Visibility (opacity) breathes with the music mood — barely-there
 * during quiet sections, a little more present during emotional peaks,
 * per the brief's "more floating particles" at the emotional highs.
 * Never dense enough to read as "snow" — this is meant to be a detail
 * you feel more than notice.
 */
const COUNT = 900;

export default function DustParticles() {
  const pointsRef = useRef();
  const materialRef = useRef();
  const { progressRef } = useExperience();

  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const speeds = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 1] = Math.random() * 4.4;
      positions[i * 3 + 2] = -Math.random() * (HALL_LENGTH + 10) + 6;
      speeds[i] = 0.05 + Math.random() * 0.08;
    }
    return { positions, speeds };
  }, []);

  useFrame((state, delta) => {
    const geom = pointsRef.current?.geometry;
    if (geom) {
      // Original increments (0.006, 0.0006) were tuned assuming ~60fps,
      // i.e. really meant "per 1/60s". Multiplying by delta*60 preserves
      // that tuned speed while making actual drift-per-second identical
      // at 30fps, 60fps or 144fps instead of scaling with frame rate.
      const rate = delta * 60;
      const arr = geom.attributes.position.array;
      for (let i = 0; i < COUNT; i += 1) {
        arr[i * 3 + 1] += speeds[i] * 0.006 * rate; // drift upward, slowly
        if (arr[i * 3 + 1] > 4.5) arr[i * 3 + 1] = 0;
        arr[i * 3] += Math.sin(state.clock.elapsedTime * 0.1 + i) * 0.0006 * rate;
      }
      geom.attributes.position.needsUpdate = true;
    }

    if (materialRef.current) {
      const mood = getSectionAt(progressRef.current).mood;
      const targetOpacity = { quiet: 0.18, build: 0.28, peak: 0.45, fade: 0.12 }[mood];
      materialRef.current.opacity = THREE.MathUtils.damp(
        materialRef.current.opacity,
        targetOpacity,
        4,
        delta,
      );
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={COUNT}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        size={0.018}
        color="#ffcdf0"
        transparent
        opacity={0.18}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}
