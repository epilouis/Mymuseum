import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useExperience, useProgressValue } from '../../context/ExperienceContext.jsx';
import { FALLBACK_DURATION } from '../../data/timeline.js';

/**
 * AudioProgressSync
 * ───────────────────────────────────────────────────────────────────────
 * Renders nothing — it exists purely to compute `progress` (0..1) once
 * per r3f frame, as part of the SAME render loop that draws the scene
 * and moves the camera. This replaces the old approach of a separate
 * `requestAnimationFrame` loop living outside the Canvas (see the note
 * in useAudioSync.js): one render loop, one clock, no two animation
 * systems racing each other for the frame.
 *
 * Every frame:
 *  - `progressRef.current` is updated directly (a plain mutation, no
 *    re-render). CameraRig, MuseumHall's lighting, DustParticles and
 *    FloatingEphemera all read this every frame — cheap and instant.
 *  - The reactive `progress` state (which the on-screen progress hairline
 *    reads) is updated at a throttled ~10Hz instead of 60Hz. A progress
 *    bar doesn't need 60 updates a second to look smooth, and throttling
 *    it is what keeps React's re-render cost off the animation
 *    hot path entirely.
 */
const UI_UPDATE_INTERVAL = 1 / 10; // seconds between reactive progress updates

export default function AudioProgressSync() {
  const { phase, audioRef, progressRef, setPhase } = useExperience();
  const { setProgress } = useProgressValue();

  const fallbackStartRef = useRef(null);
  const uiAccumRef = useRef(0);
  const endedRef = useRef(false);

  useFrame((_, delta) => {
    if (phase !== 'museum') return;
    if (fallbackStartRef.current === null) {
      fallbackStartRef.current = performance.now();
    }

    const audio = audioRef.current;
    let next;

    if (audio && audio.duration && !Number.isNaN(audio.duration) && !audio.paused) {
      next = audio.currentTime / audio.duration;
    } else if (audio && audio.duration && !Number.isNaN(audio.duration) && audio.ended) {
      next = 1;
    } else {
      // Fallback timer — keeps the film moving even without a track.
      const elapsedSec = (performance.now() - fallbackStartRef.current) / 1000;
      next = elapsedSec / FALLBACK_DURATION;
    }

    next = Math.min(1, Math.max(0, next));
    progressRef.current = next;

    uiAccumRef.current += delta;
    if (uiAccumRef.current >= UI_UPDATE_INTERVAL || next >= 1) {
      uiAccumRef.current = 0;
      setProgress(next);
    }

    if (next >= 1 && !endedRef.current) {
      endedRef.current = true;
      setPhase('end');
    }
  });

  return null;
}
