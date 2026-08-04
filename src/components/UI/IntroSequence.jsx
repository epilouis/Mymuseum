import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useExperience } from '../../context/ExperienceContext.jsx';

/**
 * IntroSequence
 * ───────────────────────────────────────────────────────────────────────
 * Handles the phases before the visitor is inside the 3D museum:
 *
 *   "prompt"  -> a single quiet invitation to begin. Browsers require a
 *                user gesture before audio can play, so this doubles as
 *                that gesture — styled to feel like part of the film,
 *                not a "click to enable sound" dialog.
 *   "title"   -> "Every memory deserves a place." fades in, holds, fades out.
 *   "welcome" -> "Welcome to the Museum of Us." fades in, holds, fades out.
 *
 * After "welcome" this hands off to the phase "doors" (MuseumDoors.jsx).
 * All timing here is plain setTimeout — intentionally not tied to the
 * song, since the visitor hasn't opted into audio yet at this point.
 */
export default function IntroSequence() {
  const { phase, setPhase } = useExperience();

  useEffect(() => {
    if (phase !== 'title' && phase !== 'welcome') return undefined;

    const holdMs = phase === 'title' ? 2600 : 2400;
    const timer = setTimeout(() => {
      setPhase(phase === 'title' ? 'welcome' : 'doors');
    }, holdMs);

    return () => clearTimeout(timer);
  }, [phase, setPhase]);

  if (phase !== 'prompt' && phase !== 'title' && phase !== 'welcome') return null;

  return (
    <div className="intro-screen">
      <AnimatePresence mode="wait">
        {phase === 'prompt' && (
          <motion.button
            key="prompt"
            type="button"
            className="intro-enter-button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 1.1 } }}
            transition={{ duration: 1.8, ease: 'easeOut' }}
            onClick={() => setPhase('title')}
          >
            <span className="intro-enter-label">Museum of Us</span>
            <span className="intro-enter-hint">tap to begin</span>
          </motion.button>
        )}

        {phase === 'title' && (
          <motion.p
            key="title"
            className="intro-sentence"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 2.2, ease: 'easeOut' } }}
            exit={{ opacity: 0, transition: { duration: 1.6, ease: 'easeIn' } }}
          >
            Our memories deserve a place where I can remember all the things we enjoy doing.
          </motion.p>
        )}

        {phase === 'welcome' && (
          <motion.p
            key="welcome"
            className="intro-sentence"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 2.2, ease: 'easeOut' } }}
            exit={{ opacity: 0, transition: { duration: 1.6, ease: 'easeIn' } }}
          >
            Welcome to the Museum of Us.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
