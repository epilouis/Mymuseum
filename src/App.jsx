import { ExperienceProvider, useExperience } from './context/ExperienceContext.jsx';
import { useAudioSync } from './hooks/useAudioSync.js';
import IntroSequence from './components/UI/IntroSequence.jsx';
import MuseumDoors from './components/UI/MuseumDoors.jsx';
import MuseumScene from './components/Scene/MuseumScene.jsx';
import ProgressBar from './components/UI/ProgressBar.jsx';
import EndingCard from './components/UI/EndingCard.jsx';
import FilmGrainOverlay from './components/UI/FilmGrainOverlay.jsx';
import AudioController from './components/UI/AudioController.jsx';

/**
 * App / Experience
 * ───────────────────────────────────────────────────────────────────────
 * The whole visit is a single linear state machine, held in
 * ExperienceContext as `phase`:
 *
 *   prompt -> title -> welcome -> doors -> museum -> end
 *
 * Each phase mounts exactly the UI it needs (see the individual
 * components) — there is no navigation, no routes, nothing the visitor
 * can get "lost" in. This file just lays every phase's component on top
 * of each other; each one internally decides whether to render null.
 *
 * The 3D <MuseumScene> is mounted from "museum" onward (and kept mounted
 * into "end" so the closing black fade happens over the last shot rather
 * than a jarring unmount).
 */
function Experience() {
  useAudioSync();
  const { phase } = useExperience();
  const showScene = phase === 'museum' || phase === 'end';

  return (
    <div className="app-root">
      {showScene && <MuseumScene />}
      <IntroSequence />
      <MuseumDoors />
      <ProgressBar />
      <EndingCard />
      <FilmGrainOverlay />
      <AudioController />
    </div>
  );
}

export default function App() {
  return (
    <ExperienceProvider>
      <Experience />
    </ExperienceProvider>
  );
}
