import { Html } from '@react-three/drei';
import { HALL_LENGTH } from '../../data/timeline.js';

/**
 * FinalHall
 * ───────────────────────────────────────────────────────────────────────
 * The last room of the museum. Deliberately empty — no music-mood
 * lighting tricks, no dust, no tilt. One frame. It is blank, because the
 * story doesn't have an ending yet. A small plaque says so.
 */
const Z = -HALL_LENGTH + 12;

export default function FinalHall() {
  return (
    <group position={[0, 0, Z]}>
      {/* A single, dim, focused light on the blank frame — everything
          else in this room stays in shadow. */}
      <spotLight
        position={[0, 4, 4]}
        target-position={[0, 1.7, 0]}
        angle={0.3}
        penumbra={0.9}
        intensity={2}
        distance={10}
        color="#fff1d8"
      />

      <group position={[0, 1.7, -2]}>
        {/* Frame border */}
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[2.1, 1.5, 0.06]} />
          <meshStandardMaterial color="#c8a45c" roughness={0.4} metalness={0.55} />
        </mesh>
        {/* Blank canvas — intentionally empty */}
        <mesh>
          <planeGeometry args={[1.96, 1.36]} />
          <meshStandardMaterial color="#f4efe4" roughness={0.9} />
        </mesh>

        <Html
          position={[0, -1.05, 0.02]}
          center
          distanceFactor={6}
          occlude={false}
          style={{ pointerEvents: 'none' }}
        >
          <div className="final-plaque">Some stories are never truly finished.</div>
        </Html>
      </group>
    </group>
  );
}
