# Larine ad formula library

A static library of 25 Larine Meta ads, recorded December 12, 2026. Each card credits the brand, Page and named creator, links to the original ad, and breaks down its hook, angle, script structure, offer and call to action.

- **[Formula library](https://jack108510.github.io/larine-ad-library/formula.html):** 15 playable videos and 7 image ads. Three video cards link to their originals because public media could not be retrieved.
- **[Text library](https://jack108510.github.io/larine-ad-library/):** searchable original sample, with a link to the formula library.
- The formulas are editorial interpretations. The Submit an ad form is a clearly labeled prototype and does not store or send submissions.

## Media

`media-manifest.json` records all 25 source links, asset paths and availability. Media stays credited to its original owners. Compact video renditions are used for web previews. The three unavailable video IDs are `1118753404269078`, `1180226684955046` and `29899745329711713`.

Resume public video downloads with `python3 scripts/fetch-media.py` (requires `yt-dlp`, `ffmpeg` and `ffprobe`). Existing completed files are preserved, downloads are processed individually, and the script stops starting downloads when less than 80 MB is free. Run `python3 scripts/sync-media.py` afterward to validate files, create missing posters and synchronize page availability. Image assets were retrieved from each exact ad's public Meta dialog.

Preview with `python3 -m http.server 8097`, then open `/formula.html`. GitHub Pages deploys the root of `main`; no build step is required.
