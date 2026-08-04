import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useExperience } from '../../context/ExperienceContext.jsx';
import { getSectionAt, HALL_LENGTH } from '../../data/timeline.js';

/**
 * FloatingEphemera
 * ───────────────────────────────────────────────────────────────────────
 * Small, rare, elegant details: a polaroid or a paper note drifting
 * through the hall. These should read as an occasional grace note, not
 * a constant effect — each item has its own slow sine-wave "envelope"
 * so it fades in, drifts, and fades out again, with long gaps of
 * complete absence in between. Density is nudged up only during "peak"
 * music sections, per the brief.
 */
const ITEMS = Array.from({ length: 7 }).map((_, i) => ({
  id: i,
  x: (i % 2 === 0 ? -1 : 1) * (1.6 + Math.random() * 1.4),
  z: -Math.random() * (HALL_LENGTH - 20) - 8,
  baseY: 1.2 + Math.random() * 1.6,
  cycle: 14 + Math.random() * 10,
  offset: Math.random() * 40,
  kind: i % 3 === 0 ? 'note' : 'polaroid',
  rot: (Math.random() - 0.5) * 0.6,
}));

function EphemeraItem({ item }) {
  const ref = useRef();
  const { progressRef } = useExperience();

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const phase = ((t + item.offset) % item.cycle) / item.cycle; // 0..1
    // Envelope: mostly invisible, briefly visible mid-cycle.
    const visibleWindow = 0.22;
    const center = 0.5;
    const dist = Math.abs(phase - center);
    let envelope = dist < visibleWindow ? 1 - dist / visibleWindow : 0;
    envelope = Math.pow(envelope, 1.5);

    const mood = getSectionAt(progressRef.current).mood;
    const moodBoost = { quiet: 0.4, build: 0.7, peak: 1, fade: 0.3 }[mood];

    ref.current.visible = envelope * moodBoost > 0.02;
    if (ref.current.material) {
      ref.current.material.opacity = envelope * moodBoost * 0.85;
    }
    ref.current.position.y = item.baseY + phase * 1.6;
    ref.current.rotation.z = item.rot + Math.sin(t * 0.3 + item.offset) * 0.05;
    ref.current.rotation.x = Math.sin(t * 0.2 + item.offset) * 0.08;
  });

  const size = item.kind === 'polaroid' ? [0.5, 0.6] : [0.28, 0.36];
  const color = item.kind === 'polaroid' ? '#f7f2e6' : '#efe6cf';

  return (
    <mesh ref={ref} position={[item.x, item.baseY, item.z]}>
      <planeGeometry args={size} />
      <meshStandardMaterial
        color={color}
        transparent
        opacity={0}
        roughness={0.85}
        side={2}
      />
    </mesh>
  );
}

export default function FloatingEphemera() {
  const items = useMemo(() => ITEMS, []);
  return (
    <group>
      {items.map((item) => (
        <EphemeraItem key={item.id} item={item} />
      ))}
    </group>
  );
}
