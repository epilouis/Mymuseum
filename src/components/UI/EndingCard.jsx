import { motion } from 'framer-motion';
import { useExperience } from '../../context/ExperienceContext.jsx';

/**
 * EndingCard
 * ───────────────────────────────────────────────────────────────────────
 * The film's final beat. A full black overlay fades in over the last
 * museum shot (see App.jsx phase timing), then, once fully black, a
 * single closing line appears — mirroring the restraint of the opening
 * two sentences so the experience feels bookended.
 */
export default function EndingCard() {
  const { phase } = useExperience();
  if (phase !== 'end') return null;

  return (
    <motion.div
      className="ending-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 2.4, ease: 'easeOut' } }}
    >
      <motion.p
        className="intro-sentence"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 2.4, delay: 1.6, ease: 'easeOut' } }}
      >
        Thank you for visiting.
      </motion.p>
    </motion.div>
  );
}
