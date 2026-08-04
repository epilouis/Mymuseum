import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperience } from '../../context/ExperienceContext.jsx';
import { CAMERA_WAYPOINTS, getSectionAt } from '../../data/timeline.js';

/**
 * CameraRig
 * ───────────────────────────────────────────────────────────────────────
 * There is no scrolling and no manual navigation — the visitor is a
 * passenger. This component is the "director": every frame it reads the
 * global `progress` (0..1, driven by AudioProgressSync from either the
 * real song or the fallback timer) and places the camera along the
 * authored path from data/timeline.js.
 *
 * HOW THE PATH WORKS (spline, not waypoint-to-waypoint lerp)
 * CAMERA_WAYPOINTS is a sparse, authored list of (t, position, lookAt)
 * points. The OLD implementation found the two waypoints surrounding the
 * current progress and lerped between them, applying `smootherstep` as
 * the ease *within each individual segment*. smootherstep's derivative
 * is exactly zero at both of its edges — which means the camera's
 * velocity was driven all the way down to a dead stop at EVERY single
 * waypoint, then re-accelerated from rest into the next segment. With
 * ~2 waypoints authored per photo, that's dozens of full stop/restart
 * cycles over the course of the film — which reads exactly like what it
 * is: the camera "moving in tiny increments" rather than gliding.
 *
 * This version builds ONE continuous `CatmullRomCurve3` through all the
 * waypoint positions (and a second one through all the look-at points).
 * Catmull-Rom curves are C1-continuous through every interior knot —
 * the tangent direction and magnitude carry smoothly from one segment
 * into the next, so there's no corner and no reason for velocity to
 * hit zero at a waypoint. The curve parameter still advances *linearly*
 * with each waypoint's authored `t` (song-progress) value, so memories
 * still arrive exactly on the beat they were authored for — but instead
 * of easing to a stop at each one, the camera flows through the curve's
 * natural geometry. Waypoints that sit close together in space (like an
 * "arrival" shot right before its "transition" shot) naturally read as
 * a brief, organic dwell — the camera slows because there's less ground
 * to cover in that stretch of progress, not because we forced its
 * velocity to zero.
 *
 * The look-at target is additionally run through a frame-rate-
 * independent damp (critically-damped exponential smoothing) so the
 * camera's orientation trails position very slightly, the way a
 * Steadicam operator's aim lags a hair behind their footwork, instead
 * of snapping to match the spline point exactly every frame.
 *
 * MUSIC-REACTIVE MOTION
 * On top of the base path we add a very small handheld sway. Its
 * amplitude/speed depends on the current MUSIC_SECTIONS mood. This is
 * unchanged from before — it's driven by an accumulated clock (already
 * frame-rate independent) rather than per-frame increments.
 */

// ── module-scope scratch objects — zero allocations inside useFrame ──
const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const smoothedLook = new THREE.Vector3();

/**
 * Finds the waypoint segment index `i` such that
 * points[i].t <= progress <= points[i + 1].t.
 * `progress` only ever increases over the life of the component (it's
 * driven by playback time), so instead of scanning the whole array from
 * the start every frame we resume from the last index found — O(1)
 * amortized instead of O(n) every frame.
 */
function makeSegmentFinder(points) {
  let lastIndex = 0;
  return function findSegmentIndex(progress) {
    if (progress < points[lastIndex].t) lastIndex = 0; // safety: progress rewound
    while (
      lastIndex < points.length - 2 &&
      progress > points[lastIndex + 1].t
    ) {
      lastIndex += 1;
    }
    return lastIndex;
  };
}

const MOOD_SWAY = {
  quiet: { amp: 0.02, speed: 0.15 },
  build: { amp: 0.045, speed: 0.22 },
  peak: { amp: 0.09, speed: 0.32 },
  fade: { amp: 0.03, speed: 0.12 },
};

// How quickly the look-at target catches up to the spline's target
// point. Higher = snappier/less lag, lower = floatier/more Steadicam
// drift. Frame-rate independent via THREE.MathUtils.damp.
const LOOK_DAMP_LAMBDA = 5;
const FOV_DAMP_LAMBDA = 3;
const FOV_EPSILON = 0.002; // skip updateProjectionMatrix for negligible change

export default function CameraRig() {
  const { camera } = useThree();
  const { progressRef, phase } = useExperience();
  const clock = useRef(0);
  const smoothedLookInit = useRef(false);

  // Built once from the authored waypoints — CAMERA_WAYPOINTS is a
  // module-level constant, so this genuinely runs a single time.
  const { positionCurve, lookCurve, findSegmentIndex, waypoints } = useMemo(() => {
    const points = CAMERA_WAYPOINTS;
    const positions = points.map((p) => new THREE.Vector3(...p.position));
    const lookAts = points.map((p) => new THREE.Vector3(...p.lookAt));
    return {
      positionCurve: new THREE.CatmullRomCurve3(positions, false, 'catmullrom', 0.4),
      lookCurve: new THREE.CatmullRomCurve3(lookAts, false, 'catmullrom', 0.4),
      findSegmentIndex: makeSegmentFinder(points),
      waypoints: points,
    };
  }, []);

  useFrame((_, delta) => {
    if (phase !== 'museum') return;
    clock.current += delta;

    const progress = progressRef.current;
    const lastPointIdx = waypoints.length - 1;
    const i = findSegmentIndex(progress);
    const from = waypoints[i];
    const to = waypoints[i + 1];

    // Linear (un-eased) interpolation of the CURVE PARAMETER within this
    // segment — the smoothing comes from the spline's own geometry, not
    // from re-zeroing velocity at each knot.
    const localT = to.t === from.t ? 1 : (progress - from.t) / (to.t - from.t);
    const curveParam = (i + Math.min(1, Math.max(0, localT))) / lastPointIdx;

    positionCurve.getPoint(curveParam, tmpPos);
    lookCurve.getPoint(curveParam, tmpLook);

    if (!smoothedLookInit.current) {
      smoothedLook.copy(tmpLook);
      smoothedLookInit.current = true;
    } else {
      smoothedLook.x = THREE.MathUtils.damp(smoothedLook.x, tmpLook.x, LOOK_DAMP_LAMBDA, delta);
      smoothedLook.y = THREE.MathUtils.damp(smoothedLook.y, tmpLook.y, LOOK_DAMP_LAMBDA, delta);
      smoothedLook.z = THREE.MathUtils.damp(smoothedLook.z, tmpLook.z, LOOK_DAMP_LAMBDA, delta);
    }

    // Music-reactive handheld sway, layered on top of the authored path.
    // clock.current accumulates real elapsed seconds (delta-summed), so
    // this sine wave runs at the same real-world speed regardless of FPS.
    const mood = getSectionAt(progress).mood;
    const sway = MOOD_SWAY[mood] || MOOD_SWAY.quiet;
    const swayX = Math.sin(clock.current * sway.speed) * sway.amp;
    const swayY = Math.sin(clock.current * sway.speed * 0.7 + 1.3) * sway.amp * 0.6;

    camera.position.set(tmpPos.x + swayX, tmpPos.y + swayY, tmpPos.z);
    camera.lookAt(
      smoothedLook.x + swayX * 0.4,
      smoothedLook.y + swayY * 0.4,
      smoothedLook.z,
    );

    // Subtle dolly-zoom breathing during emotional peaks — frame-rate
    // independent damp instead of a fixed-fraction-per-frame lerp, and
    // skipped entirely once the difference is imperceptible so we're not
    // recomputing the projection matrix every single frame for no
    // visible change.
    const targetFov = mood === 'peak' ? 52 : mood === 'fade' ? 42 : 45;
    const nextFov = THREE.MathUtils.damp(camera.fov, targetFov, FOV_DAMP_LAMBDA, delta);
    if (Math.abs(nextFov - camera.fov) > FOV_EPSILON) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
