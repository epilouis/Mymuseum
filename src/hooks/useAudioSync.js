import { useEffect } from 'react';
import { useExperience } from '../context/ExperienceContext.jsx';

/**
 * useAudioSync
 * ───────────────────────────────────────────────────────────────────────
 * Starts audio playback and its volume fade-in once the museum phase
 * begins. That's all this hook does now.
 *
 * It USED TO also run its own `requestAnimationFrame` loop that computed
 * `progress` every frame and called `setProgress` on it — a second,
 * independent animation loop running alongside react-three-fiber's own
 * internal render loop (also driven by requestAnimationFrame). Two rAF
 * loops racing each other, one of them forcing a React re-render every
 * single frame, was a direct cause of the camera stutter: on any given
 * frame the browser might run this hook's tick(), then r3f's render,
 * then React's commit for the state update from tick() — all fighting
 * for the same ~16ms budget in an unpredictable order.
 *
 * That per-frame work now lives in <AudioProgressSync>, rendered inside
 * <Canvas> (see MuseumScene.jsx), so it runs as part of r3f's useFrame
 * loop — one render loop, one source of truth, no racing.
 */
export function useAudioSync() {
  const { phase, audioRef } = useExperience();

  useEffect(() => {
    if (phase !== 'museum') return undefined;

    const audio = audioRef.current;
    if (!audio) return undefined;

    // Attempt playback — browsers require a prior user gesture, which the
    // intro "prompt" screen already provided by the time we reach the
    // museum phase.
    audio.currentTime = 0;
    audio.volume = 0;
    const playPromise = audio.play();
    if (playPromise && playPromise.catch) {
      playPromise.catch(() => {
        // Autoplay blocked or file missing — AudioProgressSync's fallback
        // timer takes over automatically.
      });
    }

    // Gentle fade-in of the music, matching the visual fade-in of the
    // hall. This is its own tiny rAF loop, but it only ever touches
    // audio.volume — never React state, never the camera — so it can't
    // contend with the render loop the way the old progress tick did.
    let fadeRaf;
    const fadeStart = performance.now();
    const fadeMs = 2500;
    const fadeVolume = () => {
      const elapsed = performance.now() - fadeStart;
      const p = Math.min(1, elapsed / fadeMs);
      audio.volume = p * 0.85;
      if (p < 1) fadeRaf = requestAnimationFrame(fadeVolume);
    };
    fadeRaf = requestAnimationFrame(fadeVolume);

    return () => {
      if (fadeRaf) cancelAnimationFrame(fadeRaf);
      audio.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);
}
