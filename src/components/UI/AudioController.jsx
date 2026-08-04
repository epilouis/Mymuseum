import { useExperience } from '../../context/ExperienceContext.jsx';

/**
 * AudioController
 * ───────────────────────────────────────────────────────────────────────
 * Renders the single <audio> element the rest of the app plays/seeks via
 * ExperienceContext's `audioRef`. Point this at your own copy of
 * "Glimpse of Us" by Joji — drop the file in /public/audio/ as
 * `glimpse-of-us.mp3` (see /public/audio/README.md). No audio file is
 * bundled with this project.
 *
 * If the file is missing, the browser simply fails to load it and
 * useAudioSync.js quietly falls back to its timer, so nothing breaks.
 */
export default function AudioController() {
  const { audioRef, setPhase } = useExperience();

  return (
    <audio
      ref={audioRef}
      src="/audio/Lord Huron - The Night We Met (Lyrics).mp3"
      preload="auto"
      onEnded={() => setPhase('end')}
    />
  );
}
