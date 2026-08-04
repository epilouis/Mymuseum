import { Suspense } from 'react';
import Frame from './Frame.jsx';
import { HALL_LENGTH, MEMORIES, memoryToZ } from '../../data/timeline.js';

/**
 * FrameGallery
 * ───────────────────────────────────────────────────────────────────────
 * Converts the abstract `t` (0..1 timeline position) of each memory into
 * an actual Z position along the hallway, and hangs it on the correct
 * wall. Placement math (memoryToZ) lives in data/timeline.js as the
 * single source of truth, shared with MuseumHall's spotlights and the
 * generated camera path, so everything always agrees on where each
 * photo actually sits.
 */
export default function FrameGallery() {
  return (
    <Suspense fallback={null}>
      {MEMORIES.map((memory) => {
        const z = memoryToZ(memory.t, HALL_LENGTH);
        const isLeft = memory.side === 'left';
        return (
          <Frame
            key={memory.id}
            image={memory.image}
            caption={memory.caption}
            tilt={memory.tilt}
            position={[isLeft ? -4.85 : 4.85, 1.7, z]}
            rotationY={isLeft ? Math.PI / 2 : -Math.PI / 2}
          />
        );
      })}
    </Suspense>
  );
}
