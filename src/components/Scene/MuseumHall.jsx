import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperience } from '../../context/ExperienceContext.jsx';
import { getSectionAt, HALL_LENGTH, MEMORIES, memoryToZ } from '../../data/timeline.js';

/**
 * MuseumHall
 * ───────────────────────────────────────────────────────────────────────
 * The architectural shell: a long, quiet gallery corridor. Kept
 * deliberately spare — pale marble floor, warm plaster walls, a soft
 * ceiling cove — so the frames and the light beams do the emotional
 * work, the way a real gallery lets the art speak.
 *
 * Lighting warmth/intensity is modulated per music "mood" (see
 * data/timeline.js): quiet sections stay dim and intimate, peak
 * sections open the room up with brighter, wider pools of light.
 *
 * Light intensities here are kept moderate on purpose and paired with
 * ACESFilmicToneMapping on the renderer (see MuseumScene.jsx) — without
 * both of those, overlapping spotlights easily push bright areas of a
 * photo past displayable range, clipping them to solid white (and
 * unlit corners to solid black), which reads as a harsh, flickering,
 * washed-out black-and-white image as the camera moves through the
 * light pools.
 *
 * PALETTE: deep orchid-purple walls, a glossy pale lavender floor, and
 * a plush magenta carpet with gold piping running down the center of
 * the hall — gold spotlights (unchanged) sit on top of it for that
 * pink + purple + gold "glam dreamhouse" combination.
 */

const FLOOR_COLOR = new THREE.Color('#efe4f4'); // pale lavender marble
const WALL_COLOR = new THREE.Color('#6f3fa0'); // rich orchid purple
const CEILING_COLOR = new THREE.Color('#2a1240'); // deep plum
const CARPET_COLOR = new THREE.Color('#e0218a'); // plush magenta
const CARPET_TRIM_COLOR = new THREE.Color('#d9a94e'); // gold piping
const NIGHT_FOG = new THREE.Color('#241236'); // deep plum haze
const CARPET_WIDTH = 2.4;
const CARPET_TRIM_WIDTH = 0.08;

export default function MuseumHall() {
  const { progressRef } = useExperience();
  const ambientRef = useRef();
  const fillRef = useRef();
  const fogRef = useRef();
  const spotGroupRef = useRef();

  // One warm spotlight "pool" above every frame position, alternating
  // walls, plus a few extra ambient pools between them for rhythm.
  const spotPositions = useMemo(() => {
    const pts = [];
    MEMORIES.forEach((m) => {
      const x = m.side === 'left' ? -2.6 : 2.6;
      const z = memoryToZ(m.t, HALL_LENGTH);
      pts.push([x * 0.6, 4.4, z]);
    });
    return pts;
  }, []);

  useFrame((state, delta) => {
    const mood = getSectionAt(progressRef.current).mood;
    const targets = {
      quiet: { ambient: 0.16, fill: 0.35, fog: 0.028 },
      build: { ambient: 0.2, fill: 0.5, fog: 0.024 },
      peak: { ambient: 0.3, fill: 0.75, fog: 0.017 },
      fade: { ambient: 0.1, fill: 0.22, fog: 0.034 },
    }[mood];

    // THREE.MathUtils.damp instead of a fixed `* 0.02` fraction-per-frame
    // lerp — the old version's actual time-to-converge changed with FPS
    // (twice as fast at 120fps as at 60fps); damp() is delta-time based
    // so the light settles at the same real-world speed regardless.
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.damp(
        ambientRef.current.intensity, targets.ambient, 3, delta,
      );
    }
    if (fillRef.current) {
      fillRef.current.intensity = THREE.MathUtils.damp(
        fillRef.current.intensity, targets.fill, 3, delta,
      );
    }
    if (state.scene.fog) {
      state.scene.fog.density = THREE.MathUtils.damp(
        state.scene.fog.density, targets.fog, 1.5, delta,
      );
    }
  });

  return (
    <group>
      <fogExp2 ref={fogRef} attach="fog" args={[NIGHT_FOG, 0.026]} />

      {/* Ambient base — soft lavender so shadows stay purple, not gray */}
      <ambientLight ref={ambientRef} intensity={0.16} color="#c9a0e0" />
      {/* Soft directional fill drifting down the hall, warm pink glow */}
      <directionalLight
        ref={fillRef}
        position={[2, 8, 4]}
        intensity={0.35}
        color="#ff9fd6"
      />

      {/* Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -HALL_LENGTH / 2 + 8]}
        receiveShadow
      >
        <planeGeometry args={[10, HALL_LENGTH + 20]} />
        <meshStandardMaterial
          color={FLOOR_COLOR}
          roughness={0.3}
          metalness={0.15}
        />
      </mesh>

      {/* Carpet runner down the center of the hall, with a thin gold
          piping trim on either edge for a little glamour */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, -HALL_LENGTH / 2 + 8]}
      >
        <planeGeometry args={[CARPET_WIDTH, HALL_LENGTH + 20]} />
        <meshStandardMaterial color={CARPET_COLOR} roughness={0.92} metalness={0} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[
            side * (CARPET_WIDTH / 2 + CARPET_TRIM_WIDTH / 2),
            0.013,
            -HALL_LENGTH / 2 + 8,
          ]}
        >
          <planeGeometry args={[CARPET_TRIM_WIDTH, HALL_LENGTH + 20]} />
          <meshStandardMaterial
            color={CARPET_TRIM_COLOR}
            roughness={0.35}
            metalness={0.6}
          />
        </mesh>
      ))}

      {/* Ceiling */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 4.6, -HALL_LENGTH / 2 + 8]}
      >
        <planeGeometry args={[10, HALL_LENGTH + 20]} />
        <meshStandardMaterial color={CEILING_COLOR} roughness={0.85} />
      </mesh>

      {/* Left wall */}
      <mesh
        position={[-5, 2.3, -HALL_LENGTH / 2 + 8]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[HALL_LENGTH + 20, 4.6]} />
        <meshStandardMaterial color={WALL_COLOR} roughness={0.55} metalness={0.08} />
      </mesh>

      {/* Right wall */}
      <mesh
        position={[5, 2.3, -HALL_LENGTH / 2 + 8]}
        rotation={[0, -Math.PI / 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[HALL_LENGTH + 20, 4.6]} />
        <meshStandardMaterial color={WALL_COLOR} roughness={0.55} metalness={0.08} />
      </mesh>

      {/* Warm spotlight pools above each frame */}
      <group ref={spotGroupRef}>
        {spotPositions.map((pos, i) => (
          <spotLight
            key={i}
            position={pos}
            angle={0.45}
            penumbra={0.85}
            distance={9}
            intensity={2.2}
            color="#ffdca8"
            castShadow={false}
          />
        ))}
      </group>
    </group>
  );
}
