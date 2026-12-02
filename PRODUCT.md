# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Badr and players at his level: intermediate pianists who already play pieces like Einaudi's "Experience" and ABBA's "The Winner Takes It All" on an 88-key digital piano. They play at a Windows PC (RTX 5060 Ti) with the piano connected over USB-MIDI, hear their sound through a VST piano routed via SteelSeries Sonar, and want to keep improving, record good-looking takes, and share them. Beginners are welcome through the learning path, but they are not the primary user.

## Product Purpose

One place to learn, practise, play and record the piano, in Arabic (Saudi dialect). Learning (lessons, repertoire, coach) and playing (studio, recording, editors) carry equal weight. Success: the player opens it every day to practise, sees exactly what to fix in their playing, and leaves with a recording they are proud to post.

## Positioning

A single Arabic-first workspace that connects to the player's own piano and sound setup: live MIDI visualisation with real-hand fingering, a coach that recognises the song from the player's library and compares the take note by note, and recording/editing (audio, MIDI, montage) without leaving the app. Most piano apps do either teaching or visualising; this does both on the player's own instrument and sound.

## Operating Context

- Desktop first: Windows PC, Chrome/Edge or the packaged Electron app ("Piano Studio"), 88-key MIDI piano, external VST audio via loopMIDI and SteelSeries Sonar, high-refresh monitor.
- Phone second: browsing lessons, checking recordings, pulling files from the cloud.
- Long sessions with hands on the keys: controls must be reachable fast, readable from the bench, and must not fight the computer keyboard used as a fallback instrument.
- Recordings are posted to social media (16:9 and 9:16 reels).

## Capabilities and Constraints

- Pages: Home, Basics, Lessons, Repertoire (42 pieces, filters by level/type/skill), Studio (falling/rising notes, 8 keyboard styles, hands, themes, backgrounds, recording mode, jam with a friend), Editor (montage, audio editor with FX rack, MIDI piano roll), Song analysis (chords, key, tempo, AI transcription), Coach (metrics, song identification with confirmation, overlaid comparison roll), Training (ear, sight-reading, metronome, routine).
- Single-file static HTML/CSS/JS with lazy libraries (bp.js transcription model, piano.js samples, peer.js). Runs as a claude.ai artifact and inside an Electron app that auto-updates from the `app-source` branch.
- Arabic, right-to-left; musical notation, note names and timelines stay left-to-right.
- All existing features and behaviours must survive a redesign.

## Brand Commitments

- Name: "بيانو" / Piano Studio.
- Voice: Saudi dialect, direct, warm, coach-like; short sentences.

## Evidence on Hand

- Salamander Grand Piano samples (CC-BY 3.0, Alexander Holm) in `web/piano.js`.
- No users, testimonials, ratings or metrics exist; none may be invented.

## Product Principles

1. The instrument comes first: anything shown while playing must be readable at a glance from the piano bench.
2. Tell the player exactly what to fix, with the note, the second and the reason.
3. Learning and playing are one loop: practise, record, review, practise again.
4. Arabic-first, never a translated afterthought.
5. Every take should be worth sharing.
