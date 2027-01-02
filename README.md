# Jam Tracks Hub

<div align="center">
  <p><strong>Pick a backing track. Understand the harmony. Make the song your own.</strong></p>
  <p>Original backing tracks, practical guitar tools, and a local-first song workspace—built by Jasper for focused practice, with no sign-in required.</p>
  <p>
    <a href="https://jamtrackshub.com/#home">Live Site</a> ·
    <a href="https://jamtrackshub.com/song-workspace.html">Song Workspace</a> ·
    <a href="https://www.youtube.com/@Weekly_Backing_Track">YouTube</a> ·
    <a href="#website-analytics">Analytics</a> ·
    <a href="#local-development">Local Development</a>
  </p>
  <p>
    <a href="https://github.com/Jasper-hsury/Jam_Tracks_Hub/actions/workflows/ci.yml">
      <img alt="CI on main" src="https://img.shields.io/github/actions/workflow/status/Jasper-hsury/Jam_Tracks_Hub/ci.yml?branch=main&amp;label=CI" />
    </a>
    <a href="https://jamtrackshub.com">
      <img alt="Website" src="https://img.shields.io/badge/site-jamtrackshub.com-2a837c" />
    </a>
    <img alt="Vue multi-page app" src="https://img.shields.io/badge/frontend-Vue%203%20MPA-42b883" />
  </p>
</div>

Start with an original backing track, explore its key and chord shapes, then organize your own chord-and-lyric chart. English and Traditional Chinese interfaces, light/dark themes, and responsive layouts support practice on desktop and mobile.

<!-- UMAMI_ANALYTICS_START -->
## Website Analytics

Daily Umami analytics snapshot for Jam Tracks Hub.

Last updated: Jan 2, 2027, 10:41 AM

<p align="center">
  <img src="assets/analytics/umami-dashboard.png" alt="Umami analytics dashboard" width="100%" />
</p>
<!-- UMAMI_ANALYTICS_END -->

**All Time** describes the dashboard's reporting range: the analytics available across its recorded history at capture time, not just the previous day. **Daily** describes how often the snapshot is refreshed. This is a saved image, not a live dashboard; the timestamp above identifies its last update. The automation verifies All Time before capturing and retains the last good snapshot when validation fails.

## Choose Your Practice Flow

| Goal | Start here | What you can do |
| --- | --- | --- |
| Play | [Backing Tracks](https://jamtrackshub.com/tracks.html) · [Song Workspace](https://jamtrackshub.com/song-workspace.html) | Filter tracks by relative-key groups, sort newest/oldest, follow available YouTube links and download practice slides; arrange chord-and-lyric charts, transpose, choose capo positions, and use Read or Performance Mode. |
| Chords | [Chord Dictionary](https://jamtrackshub.com/chord-dictionary.html) · [Chord Lab](https://jamtrackshub.com/chord-lab.html) · [Chord Progressions](https://jamtrackshub.com/chord-progressions.html) · [Progression Writer](https://jamtrackshub.com/progression-writer.html) | Compare guitar chord voicings, work out shapes for any chord symbol, explore common progressions, write your own, save/load and duplicate them locally, and export JSON or chord diagrams. |
| Fretboard & key | [Scale Explorer](https://jamtrackshub.com/scale.html) · [Fretboard Trainer](https://jamtrackshub.com/fretboard-trainer.html) · [Key Finder](https://jamtrackshub.com/key-finder.html) | Map scales on a fretboard, learn note positions, and estimate a song's tonal center. |

## Product Showcase

### Homepage

[Open Homepage](https://jamtrackshub.com/#home) — A starting point connecting original backing tracks, music-theory tools, and Song Workspace through practical workflows.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/homepage-light.jpg" alt="Jam Tracks Hub homepage hero with the Jazz Stage navigation and the latest track's record sleeve" width="100%" />
</p>

### Tracks

[Browse Tracks](https://jamtrackshub.com/tracks.html) — Filter backing tracks by key, sort newest or oldest first, and open the available listening links and downloadable practice resources.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/tracks-light.jpg" alt="Backing track library with the key filter, newest-first sorting, and the latest track rows" width="100%" />
</p>

### Chord Dictionary

[Open Chord Dictionary](https://jamtrackshub.com/chord-dictionary.html) — Choose a root and chord type to compare its formula, notes, and guitar shapes, with filters for fret position and string sets. The preview shows C major.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/chord-dictionary-light.jpg" alt="Chord Dictionary with root and chord-type controls and the selected C major formula and notes" width="100%" />
</p>

### Chord Lab

[Open Chord Lab](https://jamtrackshub.com/chord-lab.html) — Type any chord symbol, such as Gmaj7add13, D/F#, E7b9b13 or G7alt, and get the five best guitar shapes with near-fret and root filters, every other playable shape, playback and a PNG download. Rootless funk and jazz grips are included and marked, and "Too hard to play?" suggests the same chord with fewer notes, a close relative, or an easier chord with a different color.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/chord-lab-light.jpg" alt="Chord Lab results for Gmaj7add13 with near-fret and root filters and the five best guitar shapes, including a rootless funk and jazz grip" width="100%" />
</p>

### Key Finder

[Open Key Finder](https://jamtrackshub.com/key-finder.html) — Upload audio to estimate its likely key or tonal center, or try a YouTube link when the analysis service can access the video. Results are listening aids, not guarantees; audio upload or the optional local helper offers an alternative when YouTube access fails.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/key-finder-light.jpg" alt="Key Finder with the analyzer connected, Quick and Detailed modes, and the audio upload area" width="100%" />
</p>

### Song Workspace

[Open Song Workspace](https://jamtrackshub.com/song-workspace.html) — A local-first songbook for your own chord-and-lyric charts, with no account required.

- **Create and arrange:** start with Chords + Lyrics, Lyrics Only, or Chords Only; organize sections, align chords with lyrics, and choose chord shapes.
- **Adapt the chart:** transpose, set Capo, and compare Smart Capo suggestions; Shape Key is what you play and Target Key is what sounds. Choose Original, Easy: Balanced, Easy: Beginner, Roman, or Nashville display.
- **Practice and perform:** use Read Mode or Performance Mode with adjustable auto-scroll and chart zoom.
- **Import and back up:** exchange ChordPro or JTH JSON songs and use Backup All / Restore Backup for the library. JTH JSON preserves the complete song project; ChordPro is not an identical backup.

Songs stay in this browser's IndexedDB, with display preferences in local storage; there is no remote song storage or cloud sync, and Song Workspace song/document content is not uploaded to Jam Tracks Hub. Clearing browser data can remove the library, and another browser/device does not share it—keep exported backups. Other features, including analytics and Key Finder, may use network services. Only import or share material you have rights to use; see [Legal & Usage Policy](https://jamtrackshub.com/legal.html) and [Privacy Policy](https://jamtrackshub.com/privacy-policy.html).

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/song-workspace-light.jpg" alt="Song Workspace start screen with song-type choices and the local browser storage notice" width="100%" />
</p>

The screenshot shows the creation/start screen, not an active editor or Performance Mode.

### Progression Writer

[Open Progression Writer](https://jamtrackshub.com/progression-writer.html) — Build progressions with or without verse/chorus sections, compare chord shapes, save/load or duplicate them locally, and export JSON or chord diagrams. This is separate from Song Workspace's chord-and-lyric songbook.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/progression-writer-light.jpg" alt="Progression Writer with format, song name, key, mode and BPM fields above the chord list" width="100%" />
</p>

## Full Product Gallery

### Music Tools

#### Scale Explorer

[Open Scale Explorer](https://jamtrackshub.com/scale.html) — Explore scale notes and intervals, map them on a guitar fretboard, and download a labeled PNG.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/scale-explorer-light.jpg" alt="Scale Explorer with A minor pentatonic selected and the current-scale panel" width="100%" />
</p>

#### Chord Progressions

[Open Chord Progressions](https://jamtrackshub.com/chord-progressions.html) — Select a key and compare common progressions using triads or seventh chords with guitar shapes.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/chord-progressions-light.jpg" alt="Chord Progressions explorer with the major and minor tonic picker" width="100%" />
</p>

#### Fretboard Trainer

[Open Fretboard Trainer](https://jamtrackshub.com/fretboard-trainer.html) — Practice note names by answering string-and-fret questions in standard tuning.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/fretboard-trainer-light.jpg" alt="Fretboard Trainer asking for the note on string 3, fret 7, with the twelve note choices" width="100%" />
</p>

### Feedback / Service

#### Feedback

[Open Feedback](https://jamtrackshub.com/feedback.html) — Share suggestions about practice tools, backing tracks, or the site experience.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/feedback-light.jpg" alt="Empty Feedback form with topic and improvement-suggestion fields" width="100%" />
</p>

#### Service Waking

[Open Service Waking](https://jamtrackshub.com/service-waking.html) — Check the analyzer's readiness during startup and return to Key Finder when it is ready.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/service-waking-light.jpg" alt="Service Waking page checking whether the analyzer is ready" width="100%" />
</p>

### Policy / Error Pages

#### Legal

[Open Legal](https://jamtrackshub.com/legal.html) — Usage, copyright, and local-content responsibilities.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/legal-light.jpg" alt="Legal and Usage Policy with its section index and opening sections" width="100%" />
</p>

#### Privacy

[Open Privacy](https://jamtrackshub.com/privacy-policy.html) — Data processing and user-content boundaries.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/privacy-light.jpg" alt="Privacy and User Content policy with its section index and opening sections" width="100%" />
</p>

#### 404

[View 404 Page](https://jamtrackshub.com/404.html) — A missing-page message with links back to the site.

<p align="center">
  <img src="assets/readme/screenshots-v4-1-2/404-light.jpg" alt="Jam Tracks Hub 404 page with Back to Home and Open Key Finder links" width="100%" />
</p>

## Releases and Development

- [v2.0.6 — Reliable All-Time Analytics Snapshots](https://github.com/Jasper-hsury/Jam_Tracks_Hub/releases/tag/v2.0.6): the published maintenance release for All Time selection, screenshot validation, and analytics automation reliability.
- [Development Log](https://github.com/Jasper-hsury/Jam_Tracks_Hub_Development_Log): public development history, release notes, and product evolution in the separate log repository.
- [GitHub Workflow](docs/GITHUB_WORKFLOW.md): contribution and review process.

The latest published release is [`v4.1.2`](https://github.com/Jasper-hsury/Jam_Tracks_Hub/releases/tag/v4.1.2), tools grouped by task: the header links read play, chords, then fretboard and key, and the homepage tracklist follows the same order, now including Chord Lab. Before it came [`v4.1.1`](https://github.com/Jasper-hsury/Jam_Tracks_Hub/releases/tag/v4.1.1), which stopped Key Finder from probing the optional local YouTube Helper on public page load, and [`v4.1.0`](https://github.com/Jasper-hsury/Jam_Tracks_Hub/releases/tag/v4.1.0), which added Chord Lab. `package.json` declares `4.1.2`.

## Local Development

Use Node **22.23.2** from [.nvmrc](.nvmrc). From the repository root:

```bash
npm ci
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://127.0.0.1:5173/`). Keep the frontend on Vite for Vue module compilation; `8000` is the local Key Finder API port, not the Vite development server.

### Optional Key Finder backend

The frontend and browser-local tools can be developed without running analysis. To test Key Finder analysis locally, start its FastAPI backend in a separate terminal with Python 3.10 or newer.

On macOS:

```bash
bash tools/mac/start_render_local_mac.sh
```

On Windows PowerShell, using the same Python interpreter for installation and startup:

```powershell
python -m pip install -r api-server/requirements_api.txt
python -m uvicorn app:app --host 127.0.0.1 --port 8000 --app-dir api-server
```

The macOS helper creates a virtual environment and installs the API requirements before startup. The API health endpoint is `http://127.0.0.1:8000/api/health`; continue browsing the frontend at the Vite URL. Analysis requires network/service access where applicable; normal UI inspection does not require uploading a file or starting a job.

## Checks

Run the full local test suite, JavaScript syntax checks, and production-output verification:

```bash
npm test
npm run check
npm run build:cloudflare
npm run verify:cloudflare
git diff --check
```

`build:cloudflare` builds the Vue entries, prepares retained static assets in `dist/`, and runs output verification. It does not deploy. `verify:cloudflare` can also be run separately. There are no dedicated lint or type-check scripts; `check` is JavaScript syntax validation.

## Architecture and Data

The frontend is a Vue 3 multi-page application built with Vite: 14 visible HTML entries, including utility/policy pages, plus a build-only foundation entry. Root HTML files retain stable URLs, metadata, analytics loading, and early theme/locale setup. See the [Vue migration record](docs/VUE_MIGRATION.md) for the retained classic-script bridges.

| Path | Responsibility |
| --- | --- |
| `src/entries/`, `src/views/`, `src/components/site/` | Page entry points, Vue interfaces, and shared navigation/footer. |
| `src/composables/`, `src/music/`, `src/services/` | Reactive page behavior, music-domain logic, storage/export and API adapters. |
| `scripts/song-workspace-core.js`, `scripts/song-workspace-storage.js`, `scripts/song-workspace-import.js` | Retained Song Workspace domain, browser storage, and import modules. |
| `locales/`, `styles/` | English/Traditional Chinese text and shared/page styling. |
| `data/tracks.json` | Canonical track identities, music metadata, covers, YouTube and download links. |
| `tools/scripts/cover-thumbnails.mjs`, `chinese-pages.js` | Build steps: cover thumbnails for every track, and the `/zh-TW/` pages with their Chinese titles and descriptions. |
| `slides/`, `downloads/`, `assets/` | Practice resources, artwork, and README/analytics images. |
| `api-server/` | FastAPI key-analysis service and Python dependencies. |
| `worker.js`, `functions/api/` | Site Worker and API handlers, including feedback/subscription services. |
| `tests/`, `tools/`, `docs/` | Regression coverage, maintenance/build helpers, and project documentation. |

Track `key`, `style`, `mood`, and `bpm` are distinct data fields. Some BPM values are empty; do not invent values or infer metadata from song titles. Consult the actual [track data](data/tracks.json) rather than a fabricated sample record.

### Key Finder API

The current frontend uses asynchronous analysis jobs and polls their status:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Service readiness |
| POST | `/api/analyze-file/jobs` | Create an audio-upload analysis job |
| GET | `/api/analyze-file/jobs/{jobId}` | Poll the audio job |
| POST | `/api/analyze/jobs` | Create a YouTube-link analysis job |
| GET | `/api/analyze/jobs/{jobId}` | Poll the YouTube job |

See [the frontend API adapter](src/services/keyFinderApi.mjs) and [FastAPI implementation](api-server/app.py). Local development defaults to `http://127.0.0.1:8000`; production analysis uses `https://api.jamtrackshub.com`.

## Automation

| Workflow | Purpose |
| --- | --- |
| [CI](.github/workflows/ci.yml) | Runs tests, JavaScript syntax checks, and Cloudflare build/output verification. |
| [Umami analytics report](.github/workflows/umami-analytics.yml) | Creates analytics issue reports when Umami API access is configured. |
| [Umami README snapshot](.github/workflows/umami-readme-screenshot.yml) | Captures a validated All Time dashboard snapshot for the daily README update. |

The current analytics image remains at `assets/analytics/umami-dashboard.png`; dated copies use `assets/analytics/history/YYYY-MM-DD.png`. The snapshot updater owns only the marked analytics block in this README. Explanatory text outside those markers is maintained separately.

For operational details, see [Umami analytics](docs/UMAMI_ANALYTICS_ACTION.md) and [subscription setup](docs/SUBSCRIBE_SETUP.md). Do not put share credentials, tokens, or subscriber data in documentation.

## License

Jam Tracks Hub uses a split licensing model. Original source code and software components are available under the [MIT License](LICENSE), except where otherwise noted. Repository-level MIT license detection applies only to that covered software and does not extend to the excluded content below.

| Material | License / Rights |
| --- | --- |
| Source code and software components | [MIT License](LICENSE), except where otherwise noted |
| Audio files and backing tracks | All rights reserved unless separately licensed |
| Downloadable ZIP/PDF music resources | All rights reserved unless separately licensed |
| Images and artwork | All rights reserved unless separately licensed |
| Jam Tracks Hub logos, wordmarks, and other brand assets | All rights reserved; no trademark or brand-use rights granted |
| Third-party materials | Their respective licenses and copyright terms |

See [Content and Brand Rights](LICENSE-CONTENT.md) for the complete scope and exclusions.
