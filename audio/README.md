# Audio MP3 Slots (Final Stage)

Keep files empty until UI and question methods are finalized.
When ready, place MP3 files using lowercase hyphenated word slugs:
- audio/en-US/male/{slug}.mp3
- audio/en-US/female/{slug}.mp3
- audio/en-GB/male/{slug}.mp3
- audio/en-GB/female/{slug}.mp3

Then set `"enabled": true` in `audio/manifest.json` and list slugs (or enable lookup).
If a file is missing, the site automatically falls back to browser speechSynthesis (pitch 1.0).