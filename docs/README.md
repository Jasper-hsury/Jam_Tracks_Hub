# Jam Tracks Hub

<div align="center">
  <p><strong>A musician-focused workspace for backing tracks, fretboard study, chord exploration, and songwriting support.</strong></p>
  <p>
    <a href="https://jamtrackshub.com">Live Site</a> ·
    <a href="https://www.youtube.com/@Weekly_Backing_Track">YouTube</a> ·
    <a href="#website-analytics">Analytics</a> ·
    <a href="#local-development">Local Development</a>
  </p>
  <p>
    <a href="https://github.com/Passerby-WB/Jam_Tracks_Hub/actions/workflows/ci.yml">
      <img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Passerby-WB/Jam_Tracks_Hub/ci.yml?label=CI" />
    </a>
    <a href="https://jamtrackshub.com">
      <img alt="Website" src="https://img.shields.io/badge/site-jamtrackshub.com-2a837c" />
    </a>
    <img alt="Vue multi-page app" src="https://img.shields.io/badge/frontend-Vue%203%20MPA-42b883" />
  </p>
</div>

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/homepage-light.jpg" alt="Jam Tracks Hub homepage hero" width="100%" />
</p>

Jam Tracks Hub combines original practice tracks with practical tools for understanding harmony, mapping guitar shapes, finding keys, and exporting custom chord progression diagrams. The goal is simple: less menu hunting, more focused practice and songwriting.

All 14 visible product pages are Vue 3 multi-page entries built with Vite. Root HTML files continue to own stable URLs, metadata, analytics loaders, early theme/locale prepaint, and explicitly retained classic-script bridges.

<p align="center">
  <img src="../assets/readme/tool-overview.svg" alt="Jam Tracks Hub tool overview" width="100%" />
</p>

<!-- UMAMI_ANALYTICS_START -->
_Analytics screenshot will appear here after `UMAMI_SHARE_URL` is configured and the workflow runs._

## Website Analytics

Daily Umami analytics snapshot for Jam Tracks Hub.

![Umami analytics dashboard](../assets/analytics/umami-dashboard.png)

Last updated: Jul 26, 2026, 10:15 AM
<!-- UMAMI_ANALYTICS_END -->

## Tool Preview

| Page                      | What it does                                                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `index.html`              | Homepage with the site introduction, quick navigation panels, and contact section.                                                  |
| `tracks.html`             | Backing track library with multi-key filtering, newest/oldest sorting, and direct slide downloads.                                  |
| `chord-dictionary.html`   | Searchable guitar chord dictionary with multiple voicings and shape filters.                                                        |
| `scale.html`              | Scale explorer for guitar fretboard diagrams and downloadable scale images.                                                         |
| `key-finder.html`         | YouTube/audio key finder powered by the local or deployed API.                                                                      |
| `chord-progressions.html` | Chord progression explorer with major/minor key selection, style tabs, playback with tempo and loop, and one shape per chord.        |
| `progression-writer.html` | Custom progression writer with chord inputs, voicing selection, save/download image output, and separated progression/shape export. |
| `fretboard-trainer.html`  | Guitar fretboard practice tool.                                                                                                     |
| `privacy-policy.html`     | Privacy policy.                                                                                                                     |

## Interface Gallery

### Backing Track

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/tracks-light.jpg" alt="Backing track library with key filter and sorting" width="100%" />
</p>

### Chord Dictionary

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/chord-dictionary-light.jpg" alt="Chord Dictionary with Cmaj7 selected" width="100%" />
</p>

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/chord-dictionary-shapes-light.jpg" alt="The five best Cmaj7 guitar shapes with inversions, filters and simpler chords" width="100%" />
</p>

### Scale Explorer

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/scale-explorer-light.jpg" alt="Scale Explorer builder with A minor pentatonic selected" width="100%" />
</p>

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/scale-explorer-fretboard-light.jpg" alt="Scale Explorer fretboard diagram for A minor pentatonic" width="100%" />
</p>

### Key Finder

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/key-finder-light.jpg" alt="Key Finder with the analyzer connected and the audio upload area" width="100%" />
</p>

### Chord Progression

C major pop progression, playing.

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/chord-progressions-c-major-light.jpg" alt="Chord Progressions in C major playing a pop progression, with the bar and the chord shape that sound highlighted" width="100%" />
</p>

### Write Your Own Progression

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/progression-writer-light.jpg" alt="Progression Writer form" width="100%" />
</p>

Image sample

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/progression-writer-download-example.png" alt="Downloaded progression image with verse and chorus chords and their shapes" width="100%" />
</p>

### Song Workspace

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/song-workspace-light.jpg" alt="Song Workspace start screen with song-type choices" width="100%" />
</p>

### Fretboard Trainer

<p align="center">
  <img src="../assets/readme/screenshots-v4-1-2/fretboard-trainer-light.jpg" alt="Fretboard Trainer question and note choices" width="100%" />
</p>

## Highlights

- Practice with original weekly backing tracks.
- Explore chords, scales, keys, and fretboard positions in one place.
- Build your own chord progressions and export printable diagrams.
- Keep analytics snapshots to understand which tools musicians use most.
- Designed around calm, focused, guitar-friendly workflows.
- All resources are free for people who genuinely want to learn guitar and music theory.

## Project Structure

```text
Jasper-music-main/
  *.html
  styles/
  scripts/
  data/
  assets/
    analytics/
    images/
    readme/
    samples/
    vendor/
  slides/
  downloads/
  src/
  api-server/
  docs/
  tools/
  .github/workflows/
```

Key files:

| File                            | Purpose                                                   |
| ------------------------------- | --------------------------------------------------------- |
| `styles/base.css`               | Layout foundations, navigation, global utilities.         |
| `styles/components.css`         | Reusable UI components.                                   |
| `styles/pages.css`              | Page-specific sections and tool layouts.                  |
| `styles/themes.css`             | Light/dark theme variables and theme overrides.           |
| `styles/chord-dictionary.css`   | Chord diagram and chord dictionary-specific styling.      |
| `scripts/theme-init.js`         | Early theme loading before page paint.                    |
| `scripts/i18n-init.js`          | Early locale selection and no-flash preload.              |
| `src/components/site/SiteShell.vue` | Shared Vue site-shell composition.                    |
| `src/views/TracksView.vue`      | Vue-owned Track filtering, sorting, and download UI.      |
| `src/music/chordProgressions.mjs` | Deterministic chord progression and guitar-voicing logic. |
| `src/views/ChordProgressionsView.vue` | Vue-owned Chord Progressions UI and interactions.      |
| `src/composables/useProgressionPlayback.js` | Playback state: bar, tempo and loop.             |
| `src/services/progressionAudio.mjs` | Plays a progression bar by bar on the audio clock.   |
| `src/views/ProgressionWriterView.vue` | Vue-owned custom progression writer UI.              |
| `src/services/progressionWriterExport.mjs` | Progression and shape export logic.               |
| `data/tracks.json`              | Backing track data source.                                |

## Local Development

Use Node 22 as specified by `.nvmrc`, install the locked dependencies, and run the Vite multi-page development server:

```bash
npm ci
npm run dev
```

Key Finder analysis additionally needs the FastAPI backend.

On macOS:

```bash
tools/mac/start_render_local_mac.sh
```

On Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File ".\tools\windows\start_render_local.ps1"
```

Then open:

```text
http://127.0.0.1:8000/index.html
```

API health check:

```text
http://127.0.0.1:8000/api/health
```

## Checks

Run the tests, JavaScript checks, and build verification before committing:

```bash
npm test
npm run check
npm run build:cloudflare
npm run verify:cloudflare
```

`npm run build:cloudflare` compiles all 14 visible Vue multi-page entries plus the build-only foundation smoke entry, copies retained static paths into `dist/`, skips oversized source slide PDFs, and verifies Cloudflare output parity.

## Key Finder API

The frontend calls:

```text
/api/health
/api/analyze
```

The API implementation lives in:

```text
api-server/app.py
api-server/detect_key.py
api-server/requirements_api.txt
```

## Tracks Data

Track cards are generated from:

```text
data/tracks.json
```

Example track object:

```json
{
  "id": "W16",
  "title": "New Backing Track in A",
  "key": "A major",
  "style": "Ballad",
  "bpm": "85",
  "youtubeUrl": "https://youtu.be/...",
  "slidesUrl": "slides/w16.html",
  "downloadUrl": "slides/W16_New_Backing_Track_in_A.pdf"
}
```

## Automation

| Workflow                                        | Purpose                                                              |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| `.github/workflows/ci.yml`                      | Runs JavaScript syntax checks and Cloudflare static build checks.    |
| `.github/workflows/umami-analytics.yml`         | Creates analytics issue reports when Umami API access is configured. |
| `.github/workflows/umami-readme-screenshot.yml` | Captures the public Umami dashboard and updates this README daily.   |

Analytics screenshots:

```text
assets/analytics/umami-dashboard.png
assets/analytics/history/YYYY-MM-DD.png
```

More details:

```text
docs/UMAMI_ANALYTICS_ACTION.md
docs/GITHUB_WORKFLOW.md
docs/SUBSCRIBE_SETUP.md
```

## Roadmap

- Progression Writer save upgrade: load saved progressions, duplicate, clear all, and export JSON.
- SEO and sharing previews for each tool page, especially Progression Writer.
- Full light/dark consistency sweep for forms, modals, hover states, disabled states, downloads, and selections.

## License And Ownership

Jam Tracks Hub is maintained by Jasper Hsu. Original tracks, images, and exported practice assets belong to Jam Tracks Hub unless otherwise noted.
