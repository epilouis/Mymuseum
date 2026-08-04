import { useExperience, useProgressValue } from '../../context/ExperienceContext.jsx';

/**
 * ProgressBar
 * ───────────────────────────────────────────────────────────────────────
 * The only piece of persistent UI in the entire experience — and even
 * this is just a hairline. No timestamps, no track name, no controls.
 * It exists purely so a visitor has a quiet sense of "how much is left",
 * without breaking the museum illusion with a conventional media player.
 */
export default function ProgressBar() {
  const { phase } = useExperience();
  const { progress } = useProgressValue();
  if (phase !== 'museum') return null;

  return (
    <div className="progress-rail" aria-hidden="true">
      <div className="progress-fill" style={{ transform: `scaleX(${progress})` }} />
    </div>
  );
}
