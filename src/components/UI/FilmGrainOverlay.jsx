/**
 * FilmGrainOverlay
 * ───────────────────────────────────────────────────────────────────────
 * A very light, animated grain layer sitting above everything (including
 * the intro/outro black screens, which the 3D scene's own post-processing
 * noise can't reach since it's not mounted yet at that point). Kept at a
 * low, constant opacity — texture, not a visual effect you consciously
 * notice.
 */
export default function FilmGrainOverlay() {
  return <div className="film-grain" aria-hidden="true" />;
}
