# Museum of Us

A cinematic, no-scroll, no-menu museum you walk through automatically —
built to feel like revisiting the memories of a relationship as they
slowly fade, synced to "Glimpse of Us" by Joji.

**No audio is included.** Add your own copy of the song — see
`public/audio/README.md`.

## Quick start

```bash
npm install
npm run dev
```

Open the local URL Vite prints (usually `http://localhost:5173`).

```bash
npm run build     # production build, output in dist/
npm run preview   # serve the production build locally
```

## The experience, phase by phase

The whole visit is one linear state machine (see `src/App.jsx` and
`src/context/ExperienceContext.jsx`):

```
prompt → title → welcome → doors → museum → end
```

| Phase     | What happens                                                        | File |
|-----------|----------------------------------------------------------------------|------|
| `prompt`  | Black screen, one quiet "tap to begin" (needed so the browser allows audio to play) | `components/UI/IntroSequence.jsx` |
| `title`   | "Every memory deserves a place." fades in and out                   | same |
| `welcome` | "Welcome to the Museum of Us." fades in and out                     | same |
| `doors`   | The museum doors slide open (GSAP)                                  | `components/UI/MuseumDoors.jsx` |
| `museum`  | The 3D museum mounts, music starts, camera walks the hallway         | `components/Scene/*` |
| `end`     | Screen fades to black, "Thank you for visiting."                     | `components/UI/EndingCard.jsx` |

## How the camera + music sync works

Everything downstream of the song is driven by one number: **progress**,
a float from `0` to `1` representing how far through the track we are
(`src/context/ExperienceContext.jsx`, read every frame via
`progressRef`).

- `src/hooks/useAudioSync.js` computes progress from the real
  `<audio>` element once you've added the song — or from a fallback
  timer if you haven't, so the film always runs end-to-end.
- `src/data/timeline.js` is the single source of truth mapping that
  progress to:
  - **memory placement** (`MEMORIES`) — auto-generated from whatever
    photos are in `src/assets/memories/`: evenly spaced, alternating
    walls, in natural filename order
  - **camera waypoints** (`CAMERA_WAYPOINTS`) — auto-generated to match:
    an arrival shot facing each frame plus a transition shot drifting to
    the next, bookended by a fixed intro (doors) and outro (final hall)
  - **music sections** (`MUSIC_SECTIONS`) — a rough "quiet / build / peak
    / fade" emotional map, used to modulate camera sway, spotlight
    warmth, and dust particle density
- `src/components/Scene/CameraRig.jsx` reads progress every frame and
  eases the camera between the nearest two waypoints.

Add or remove photos and the hallway length, frame spacing, spotlight
placement, and camera path all regenerate automatically — nothing to
hand-tune unless you want to.

**Once you add the real song**, listen through it once and nudge the
`t` fractions in `timeline.js` so the quiet/build/peak/fade sections
land on the track's actual verses, choruses, and outro. Full
instructions are in the comment block at the top of that file.

## Adding your own photos

Just drop image files into `src/assets/memories/` — **any filename, any
mix of formats** (`.jpg`, `.jpeg`, `.jfif`, `.png`, `.webp`, `.gif`).
They're auto-discovered, sorted, spaced evenly along the hallway, and
alternated across the two walls — no code editing needed to add, remove,
or reorder photos. The one format to avoid is `.heic`/`.heif` (iPhone's
default) since most browsers can't decode it — convert those to `.jpg`
first.

Want custom captions instead of the auto-cycled defaults? Add entries to
`CAPTION_OVERRIDES` in `src/data/timeline.js`, keyed by filename. Full
details in `src/assets/memories/README.md`.

## Project structure

```
src/
  main.jsx                    Vite/React entry point
  App.jsx                     Phase state machine, mounts everything
  index.css                   Global styles, fonts, intro/outro screens

  context/
    ExperienceContext.jsx     Global phase + progress + audio ref

  hooks/
    useAudioSync.js           Drives progress from audio (or fallback timer)

  data/
    timeline.js                The single source of truth: auto-discovers
                               photos, generates memory placement, camera
                               waypoints, and music sections

  assets/
    memories/                  Drop your photos here — any name, any format

  components/
    UI/
      IntroSequence.jsx        Black screen + two opening sentences
      MuseumDoors.jsx           GSAP door-opening transition
      ProgressBar.jsx           Minimal hairline progress indicator
      EndingCard.jsx             Closing fade + "Thank you for visiting."
      FilmGrainOverlay.jsx      Whole-page grain texture
      AudioController.jsx       The <audio> element

    Scene/
      MuseumScene.jsx           R3F Canvas root + post-processing
      CameraRig.jsx              Drives the camera along the authored path
      MuseumHall.jsx             Floor/walls/ceiling/lighting/fog
      Frame.jsx                  One framed photo: Ken Burns, tilt, caption
      FrameGallery.jsx           Places all memories along the hallway
      DustParticles.jsx          Ambient floating dust
      FloatingEphemera.jsx       Occasional drifting polaroids/notes
      FinalHall.jsx               The last room: one blank frame

public/
  audio/                      Add glimpse-of-us.mp3 here (see README)
```

## Tech

React 19 · Vite · React Three Fiber / Three.js · @react-three/drei ·
@react-three/postprocessing · GSAP · Framer Motion.

No scrolling, no menus, no buttons beyond the single opening "tap to
begin" gesture. Reduced-motion is respected for the film grain and the
intro pulse animation.
