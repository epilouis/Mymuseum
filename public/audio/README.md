# Add the music here

This project does not include any audio — you'll need to add your own
copy of **"Glimpse of Us" by Joji**.

1. Add the file to this folder, named exactly:

   ```
   glimpse-of-us.mp3
   ```

2. That's it — `src/components/UI/AudioController.jsx` already points at
   `/audio/glimpse-of-us.mp3`, and playback/volume fade-in is handled
   automatically once the museum doors open.

## If you use a different filename or format

Update the `src` in `AudioController.jsx`:

```jsx
<audio ref={audioRef} src="/audio/your-file-name.mp3" ... />
```

MP3 is recommended for the widest browser support, but any format the
browser's `<audio>` element supports (e.g. `.m4a`, `.ogg`) will work.

## Re-timing the visuals to the real song

The camera path, lighting, and particle density are all synced to
**fractions of the track's total duration** (0.0 → 1.0), not fixed
seconds — see the big comment at the top of `src/data/timeline.js`.
Once you've added the real file, listen through it once and nudge the
`t` values in `MEMORIES`, `CAMERA_WAYPOINTS`, and `MUSIC_SECTIONS` so the
quiet/build/peak/fade moods land on the song's actual quiet verses,
choruses, and outro.

## No file yet?

The experience still runs end-to-end without this file — a fallback
timer (`FALLBACK_DURATION` in `timeline.js`, ~3:15) drives the whole
film instead, so you can preview and build without the track present.
