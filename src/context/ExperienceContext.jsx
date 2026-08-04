import { createContext, useContext, useMemo, useRef, useState } from 'react';

/**
 * ExperienceContext
 * ───────────────────────────────────────────────────────────────────────
 * Tiny global store (no external state library needed) that tracks where
 * the visitor is in the film:
 *
 *   phase     — the coarse stage of the experience:
 *               "prompt" -> "title" -> "welcome" -> "doors" -> "museum" -> "end"
 *   progress  — 0..1 float, how far through the song/timeline we are.
 *   audioRef  — ref to the <audio> element so any component can play/seek it.
 *
 * TWO CONTEXTS ON PURPOSE.
 * `progress` used to live in the same provider/value object as `phase`,
 * `progressRef` and `audioRef`. Every animation-driving component
 * (CameraRig, MuseumHall, DustParticles, FloatingEphemera) only ever
 * reads `progressRef.current` inside useFrame — none of them destructure
 * reactive `progress` — but because they all call useContext() on the
 * *same* context, React re-rendered every single one of them any time
 * `progress` changed, i.e. every animation frame. That's a full React
 * tree re-render competing with three.js's own render call for main
 * -thread time, 60 times a second — a major source of the camera stutter.
 *
 * Splitting them means:
 *  - ExperienceContext (phase, setPhase, progressRef, audioRef) only
 *    changes a handful of times over the whole experience (phase
 *    transitions), so its consumers essentially never re-render.
 *  - ProgressContext (progress, setProgress) changes often but is read
 *    by exactly one component (ProgressBar), and even then only at a
 *    throttled ~10Hz — see AudioProgressSync.jsx.
 */

const ExperienceContext = createContext(null);
const ProgressContext = createContext(null);

export function ExperienceProvider({ children }) {
  const [phase, setPhase] = useState('prompt');
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const audioRef = useRef(null);

  const experienceValue = useMemo(
    () => ({ phase, setPhase, progressRef, audioRef }),
    [phase],
  );

  const progressValue = useMemo(
    () => ({ progress, setProgress }),
    [progress],
  );

  return (
    <ExperienceContext.Provider value={experienceValue}>
      <ProgressContext.Provider value={progressValue}>
        {children}
      </ProgressContext.Provider>
    </ExperienceContext.Provider>
  );
}

/** Rarely-changing: phase, refs. Safe for animation code to read freely. */
export function useExperience() {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error('useExperience must be used within an ExperienceProvider');
  }
  return ctx;
}

/** Frequently-changing (throttled) reactive progress, for UI only. */
export function useProgressValue() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgressValue must be used within an ExperienceProvider');
  }
  return ctx;
}
