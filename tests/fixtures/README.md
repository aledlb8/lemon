# Browser video samples

These two silent clips show the same solid orange frame for two seconds. Each is
128 × 72 pixels at 12 frames per second. The tests use H.264 in WebKit and VP8 in
Chromium and Firefox to exercise native video playback, byte ranges and lazy loading.

To regenerate the samples, run these commands from this directory with FFmpeg.

```sh
ffmpeg -f lavfi -i color=c=orange:size=128x72:r=12:d=2 -c:v libx264 -movflags +faststart -threads 1 -an clip.mp4
ffmpeg -f lavfi -i color=c=orange:size=128x72:r=12:d=2 -c:v libvpx -deadline realtime -threads 1 -an clip.webm
```

Running the tests only requires the committed clips.
