import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { MEMORIES } from '../../data/timeline.js';

const IMAGE_URLS = MEMORIES.map((m) => m.image);

// How many textures to hand to the GPU per frame while draining the
// upload queue. Higher = done sooner but a bigger one-off frame-time
// spike; lower = smoother but takes longer to finish draining.
const UPLOADS_PER_FRAME = 2;

/**
 * TexturePreloader
 * ───────────────────────────────────────────────────────────────────────
 * THE ACTUAL BOTTLENECK (see profiling notes in the audit/README):
 * `useTexture()` inside each <Frame> only guarantees the image has been
 * *decoded* on the JS side by the time Suspense lets it render — three.js
 * does NOT hand the decoded pixels to the GPU (texImage2D + mipmap chain
 * generation) at that point. The upload is deferred until the very first
 * time that mesh is actually included in a render pass, i.e. the first
 * time it enters the camera's view frustum.
 *
 * A few of the source photos in assets/memories are much larger than the
 * ~2.1x1.5-unit plane they're mapped onto (several are 1000x3000 RGBA —
 * ~12MB of raw decoded pixels each, ~16MB once three.js builds the
 * mipmap chain for it). Generating and uploading that on the main thread
 * is expensive enough to cost a visible frame. Because that cost is tied
 * to frustum entry, not mount, it doesn't show up when the museum first
 * loads — it shows up exactly when the visitor walks up to that
 * particular photo. That's the "stutter when moving past photo frames."
 * The camera was never the problem; it was just the thing that happened
 * to be moving when the hitch landed.
 *
 * FIX: once every texture has decoded, force the GPU upload immediately
 * via `gl.initTexture()` (three.js's documented API for exactly this —
 * "preloading a texture rather than waiting until first render, which
 * can cause noticeable lags due to decode and GPU upload overhead").
 * We drain a small queue of these calls across the first several frames
 * (2/frame) rather than one giant synchronous loop, so even the
 * preload itself doesn't show up as a single dropped frame. At 2/frame
 * that finishes in well under a second — long before the camera has
 * traveled far enough down the hallway to reach the first photo.
 */
export default function TexturePreloader() {
  const { gl } = useThree();
  const textures = useTexture(IMAGE_URLS);
  const queueRef = useRef(null);

  useEffect(() => {
    queueRef.current = [...textures];
  }, [textures]);

  useFrame(() => {
    const queue = queueRef.current;
    if (!queue || queue.length === 0) return;
    for (let i = 0; i < UPLOADS_PER_FRAME && queue.length > 0; i += 1) {
      gl.initTexture(queue.shift());
    }
  });

  return null;
}
