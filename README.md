# Nostalgia Music Site

A single-page Next.js App Router nostalgia music player using the YouTube IFrame Player API.

## Setup

```bash
npm install
npm run dev
```

Drop your separately composed portrait artwork at:

- `public/bg/scene-wide.png`
- `public/bg/scene-tall.png`

## Add music

Edit `lib/playlists.ts`. Add one track object to any playlist array. Only use music you have the right to use, or a rights-holder upload with embedding enabled.

The player is intentionally not populated with third-party songs.

## YouTube implementation note

The YouTube IFrame API requires an embedded player viewport of at least 200×200. Because the site must keep the YouTube player visible rather than hiding it or separating audio from video, the artwork slot is therefore 200×200 instead of the originally requested 80px-only slot. The visible player remains the source of playback and controls.

The API drives PLAYING/PAUSED/ENDED state, advances on ENDED, supports pointer dragging for seeking, and sends a Vercel Analytics event on YouTube errors with the error code and video ID.
