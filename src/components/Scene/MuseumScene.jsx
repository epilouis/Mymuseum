import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer, Bloom, Vignette, Noise, DepthOfField } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import CameraRig from './CameraRig.jsx';
import MuseumHall from './MuseumHall.jsx';
import FrameGallery from './FrameGallery.jsx';
import DustParticles from './DustParticles.jsx';
import FloatingEphemera from './FloatingEphemera.jsx';
import FinalHall from './FinalHall.jsx';
import AudioProgressSync from './AudioProgressSync.jsx';
import TexturePreloader from './TexturePreloader.jsx';

/**
 * MuseumScene
 * ───────────────────────────────────────────────────────────────────────
 * The full 3D world, mounted once the doors have opened. Post-processing
 * is what turns "a lit hallway" into "cinematic": a soft bloom on the
 * warm spotlights, a gentle vignette to keep the eye centered on the
 * current frame, a very light film-grain (Noise, kept subtle per the
 * brief's "never overdo") and a shallow depth of field so whatever the
 * camera is looking at stays sharp while the rest of the hall softens —
 * the museum-photography look.
 *
 * TONE MAPPING: `toneMapping: ACESFilmicToneMapping` on the renderer is
 * what keeps bright spotlight hotspots from blowing photos out to solid
 * white (and dark corners from crushing to solid black) as the camera
 * moves through pools of light — without it, physically-based lighting
 * intensities easily exceed the displayable range and colors clip.
 */
export default function MuseumScene() {
  return (
    <Canvas
      shadows
      camera={{ position: [0, 1.6, 6], fov: 45, near: 0.1, far: 120 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      dpr={[1, 1.75]}
    >
      <color attach="background" args={['#07060a']} />
      <Suspense fallback={null}>
        <AudioProgressSync />
        <CameraRig />
        <MuseumHall />
        {/* Forces every photo's GPU upload to happen now, drained over
            the first few frames, instead of lazily the first time each
            frame's mesh enters the camera frustum mid-walk. See
            TexturePreloader.jsx for the full explanation — this is the
            fix for the "stutter when moving past photo frames." */}
        <TexturePreloader />
        <FrameGallery />
        <FinalHall />
        <DustParticles />
        <FloatingEphemera />

        <EffectComposer multisampling={0}>
          <DepthOfField focusDistance={0.02} focalLength={0.05} bokehScale={1.8} height={480} />
          <Bloom intensity={0.4} luminanceThreshold={0.55} luminanceSmoothing={0.3} mipmapBlur />
          <Noise blendFunction={BlendFunction.OVERLAY} premultiply opacity={0.02} />
          <Vignette eskil={false} offset={0.25} darkness={0.75} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
