import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Frame
 * ───────────────────────────────────────────────────────────────────────
 * A single museum-hung photograph.
 *
 *  - Ken Burns effect: the photo texture very slowly zooms/pans forever
 *    (a continuous, almost imperceptible drift — not a one-shot
 *    animation — because the visitor only spends a few seconds in front
 *    of any one frame, but the whole wall should feel "alive").
 *  - Slight tilt: a small static rotation (from data/timeline.js) so
 *    frames read as hand-hung rather than machine-placed.
 *  - Glass: a faint, slightly-offset translucent pane in front of the
 *    photo, catching a hint of the spotlight above — a small detail
 *    that keeps the frame feeling like an object rather than a poster.
 *  - Caption: a handwritten-style plaque rendered as an HTML overlay
 *    (real webfont via CSS, not a 3D-baked font) anchored just below
 *    the frame.
 */
function Frame({
  image,
  caption,
  position,
  rotationY = 0,
  tilt = 0,
  width = 2.1,
  height = 1.5,
}) {
  // useTexture() is backed by drei's TextureLoader cache, keyed by URL —
  // calling it again on a re-render (e.g. from a parent prop change)
  // returns the SAME THREE.Texture instance, it never re-fetches or
  // re-decodes. Textures are not being recreated per frame or per
  // render; profiling confirmed this wasn't the bottleneck. Frame is
  // still wrapped in memo() below as cheap insurance against unrelated
  // parent re-renders doing pointless work.
  const texture = useTexture(image);
  // Photos are color (sRGB) images — tell three.js so it converts them
  // correctly for display. Without this, colors can look washed out or
  // shifted. (three.js textures don't assume this for you.) Setting this
  // on an already-loaded, cached texture is just a property write, not
  // a re-upload — cheap even if it runs on every render.
  texture.colorSpace = THREE.SRGBColorSpace;
  const kenBurnsRef = useRef();
  const seed = useRef(Math.random() * 10).current;

  useFrame((state) => {
    if (!kenBurnsRef.current) return;
    const t = state.clock.elapsedTime * 0.02 + seed;
    // Slow zoom breathing: repeat shrinks slightly (zoom in) then eases,
    // offset drifts a hair so the pan never looks perfectly centered.
    const zoom = 1 + (Math.sin(t) * 0.5 + 0.5) * 0.06;
    texture.repeat.set(1 / zoom, 1 / zoom);
    texture.offset.set((1 - 1 / zoom) / 2 + Math.sin(t * 0.6) * 0.01, (1 - 1 / zoom) / 2);
  });

  return (
    <group position={position} rotation={[0, rotationY, THREE.MathUtils.degToRad(tilt)]}>
      {/* Gold frame border */}
      <mesh position={[0, 0, -0.03]}>
        <boxGeometry args={[width + 0.14, height + 0.14, 0.06]} />
        <meshStandardMaterial color="#c8a45c" roughness={0.35} metalness={0.6} />
      </mesh>

      {/* Photo — toneMapped left on (the default) so bright spotlight
          hotspots roll off gracefully instead of blowing out to solid
          white, and shadowed edges stay a real dark color instead of
          crushing to solid black. */}
      <mesh ref={kenBurnsRef}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={texture} roughness={0.6} />
      </mesh>

      {/* Glass */}
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[width, height]} />
        <meshPhysicalMaterial
          transparent
          opacity={0.08}
          roughness={0.05}
          metalness={0}
          transmission={0.9}
          color="#ffffff"
        />
      </mesh>

      {/* Handwritten caption */}
      <Html
        position={[0, -height / 2 - 0.28, 0.02]}
        center
        distanceFactor={6}
        occlude={false}
        style={{ pointerEvents: 'none' }}
      >
        <div className="frame-caption">{caption}</div>
      </Html>
    </group>
  );
}

export default memo(Frame);
