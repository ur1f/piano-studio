---
name: بيانو (Piano Studio)
description: Arabic-first piano workspace to learn, practise, play and record; black lacquer and ivory.
colors:
  lacquer: "#0d0c0b"
  lacquer-raised: "#161412"
  lacquer-control: "#1e1b18"
  lacquer-edge: "#2a2622"
  lacquer-line: "#332e29"
  lacquer-ink: "#ece5d6"
  lacquer-mute: "#a89f92"
  gold-leaf: "#d4ad62"
  gold-deep: "#8c6420"
  gold-wash: "#f3e6c9"
  ivory-ground: "#f5f0e5"
  ivory-soft: "#ece5d6"
  ivory-card: "#fbf8f1"
  key-ivory: "#fbf7ee"
  ink: "#1c1814"
  ink-mute: "#665d52"
  ivory-line: "#ddd2bd"
  verdigris: "#1d7a66"
  verdigris-wash: "#d8ece4"
  violet: "#6146b8"
  violet-wash: "#e6e0f6"
  record-red: "#cf3b2e"
  warn: "#9a5410"
  bad: "#b3362b"
typography:
  display:
    fontFamily: "Amiri, IBM Plex Sans Arabic, serif"
    fontSize: "clamp(36px, 5.4vw, 60px)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0"
  headline:
    fontFamily: "Amiri, IBM Plex Sans Arabic, serif"
    fontSize: "clamp(28px, 3.6vw, 40px)"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontFamily: "IBM Plex Sans Arabic, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "IBM Plex Sans Arabic, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.8
    fontFeature: "tnum"
  control:
    fontFamily: "IBM Plex Sans Arabic, system-ui, sans-serif"
    fontSize: "15.5px"
    fontWeight: 500
  label:
    fontFamily: "IBM Plex Sans Arabic, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  numeral:
    fontFamily: "IBM Plex Sans Arabic, system-ui, sans-serif"
    fontSize: "clamp(30px, 5vw, 44px)"
    fontWeight: 700
    fontFeature: "tnum"
rounded:
  key: "6px"
  control: "10px"
  box: "12px"
  panel: "14px"
  pill: "999px"
spacing:
  hair: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "28px"
  band: "clamp(36px, 5.5vw, 72px)"
components:
  button:
    backgroundColor: "{colors.ivory-card}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
    height: "44px"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ivory-ground}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
    height: "44px"
  button-primary-stage:
    backgroundColor: "{colors.gold-leaf}"
    textColor: "{colors.lacquer}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
    height: "44px"
  button-stage:
    backgroundColor: "{colors.lacquer-control}"
    textColor: "{colors.lacquer-ink}"
    rounded: "{rounded.control}"
    height: "44px"
  button-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.gold-leaf}"
    rounded: "{rounded.control}"
  button-record:
    backgroundColor: "{colors.record-red}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    height: "44px"
  chip-filter:
    backgroundColor: "{colors.ivory-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
    height: "40px"
  input:
    backgroundColor: "{colors.ivory-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
    height: "44px"
  rail-item:
    backgroundColor: "{colors.lacquer}"
    textColor: "{colors.lacquer-mute}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  rail-item-current:
    backgroundColor: "{colors.lacquer-control}"
    textColor: "{colors.gold-leaf}"
    rounded: "{rounded.control}"
  panel:
    backgroundColor: "{colors.ivory-card}"
    rounded: "{rounded.panel}"
    padding: "clamp(16px, 3vw, 28px)"
  stage-box:
    backgroundColor: "{colors.lacquer-raised}"
    textColor: "{colors.lacquer-ink}"
    rounded: "{rounded.box}"
    padding: "16px 18px"
---

# Design System: بيانو (Piano Studio)

## Overview

**Creative North Star: "Black Lacquer and Ivory"**

The app is the instrument itself. The shell, page headers, studio and editors are the piano's black lacquer case; learning pages are the ivory of a method book read on the music desk. Gold leaf, the maker's inlay, is the only ornament, and it marks where you are and what is selected. Everything else that carries colour carries meaning: hands, harmony, recording.

Two densities live side by side. Reading pages are generous (17px body at 1.8, 68ch measure, wide bands). The stage is a dense console (14 to 15.5px controls, 8px rhythm, compact boxes). The layout is Arabic right-to-left; keyboards, note names, timelines and numerals are always left-to-right.

**Key Characteristics:**
- Lacquer shell, ivory reading ground, gold as the single accent.
- Every learning page opens on the fallboard header with the live keyboard set below the title.
- Amiri for titles and the brand mark; IBM Plex Sans Arabic for everything operated, with tabular numerals.
- Standard web controls, drawn line icons, no decoration that is not part of a piano.

## Colors

A warm near-black and a warm paper, held together by one metallic accent and three semantic hues.

### Primary
- **Gold Leaf**: current page in the rail, selected tab underline, focus ring, slider fill, progress, primary action on lacquer, values readouts on the stage.
- **Gold Deep**: the same accent on ivory, where Gold Leaf lacks contrast: list markers, link underlines, path numerals, range and checkbox accent. **Gold Wash** backs tips, the active routine step and confirmation prompts.

### Secondary (semantic only)
- **Verdigris** (and its wash): major, right hand, correct, level 1, lit keys.
- **Violet** (and its wash): minor, left hand.
- **Record Red**: recording and only recording.

### Neutral
- **Lacquer** ramp (Lacquer, Raised, Control, Edge, Line): shell, stage background, stage boxes, stage controls, borders. **Lacquer Ink / Mute** are text on lacquer.
- **Ivory Ground / Soft / Card**: page, alternate band, cards and controls. **Key Ivory** is the white key and the staff card. **Ink / Ink Mute / Ivory Line** are text and hairlines on ivory.
- A dark theme (`data-theme=dark`) remaps the ivory roles onto lacquer and lifts verdigris, violet and gold-deep for contrast.

### Named Rules
**The Single Leaf Rule.** Gold is the only accent. It means "here" or "chosen", never decoration.
**The Meaning Rule.** Verdigris, violet and red always mean right hand/major, left hand/minor and recording. Never use them for emphasis or variety.

## Typography

**Display Font:** Amiri (with IBM Plex Sans Arabic, serif)
**Body Font:** IBM Plex Sans Arabic (with system-ui)

**Character:** Amiri is the concert programme: Naskh titles with a printed, ceremonial voice. Plex is the panel lettering: clear, even, numeric.

### Hierarchy
- **Display**: page titles on the fallboard, ivory on lacquer.
- **Headline**: section titles in reading bands; piece titles in the repertoire (23px Amiri).
- **Title** (Plex 600, 20px): card and box headings; stage box headings drop to 16.5px.
- **Body** (Plex 400, 17px/1.8, max 68ch): lessons and explanations; 16.5px under 600px.
- **Control / Label** (Plex 500 15.5px / 400 14px): buttons, fields, filter labels, notes.
- **Numeral** (Plex 700): chords, BPM (60px), timers, stats; always tabular, LTR.

### Named Rules
**The Programme and Panel Rule.** Amiri only for titles and the brand mark; anything a player operates or reads as a number is Plex.

## Layout

From 1100px the body is a two-column grid: a 236px lacquer rail on the inline-start (right) edge, content beside it. Below 1100px the rail becomes a sticky 58px lacquer bar that scrolls horizontally with a fade mask. Reading content sits in bands (block padding `band`, inline clamp(18px, 4.5vw, 56px)) inside a 1120px wrap, alternating Ivory Ground and Ivory Soft. Grids are auto-fit (cards min 250 to 320px, gaps 18 to 28px). The stage is full-bleed: a sticky control bar, the canvas (min(68vh, 660px)), a tab strip, then auto-fit setting boxes on an 8px rhythm. Sticky in-page tables of contents sit under the bar.

## Elevation & Depth

Flat by default: depth comes from the lacquer/ivory split and from the lacquer ramp (each raised surface one step lighter), with 1px hairlines. Shadow is reserved for the instrument: the keyboard case on the fallboard.

### Shadow Vocabulary
- **Case lift** (`inset 0 1px 0 #ffffff0d, 0 18px 40px -18px #000`): the keyboard case under a fallboard title.
- **Key drop** (`drop-shadow(0 6px 8px #0008)`): the keyboard inside that case.

### Named Rules
**The Flat Lacquer Rule.** Panels, cards, boxes and buttons carry no shadow. If something needs to rise, it steps up the lacquer ramp.

## Shapes

Gently rounded and consistent: 10px on every control, 12px on stage boxes and recording rows, 14px on panels, cards and the keyboard case, full pills for filter chips, tags and levels, 6px on key caps and bar cells. Lists of pieces, steps and routines are open rules (1px top rule in Ink, 1px hairline between items), not boxed cards.

## Components

### Buttons
- **Shape:** 10px corners, 44px minimum height (38 to 40px in dense stage rows).
- **Default:** Ivory Card with an Ivory Line border; hover turns the border Gold Deep; active nudges down 1px.
- **Primary:** Ink fill on ivory; Gold Leaf fill with lacquer text on the stage and fallboard.
- **Selected:** Ink fill with gold text on ivory; Lacquer Ink fill with dark text on the stage.
- **Record:** Record Red fill, white text, everywhere.
- **Focus:** 2px Gold Leaf outline, 2px offset.

### Chips
- Filter chips are pills (40px), selected state matches Selected button. Tags and level badges are small pills on washes (level 1 verdigris, 2 gold, 3 red).

### Cards / Containers
- **Panel / Card:** Ivory Card, 1px Ivory Line, 14px, no shadow. **Stage box:** Lacquer Raised, 1px Lacquer Line, 12px. **Tip:** Gold Wash block, 10px, no border.

### Inputs / Fields
- Same skin as buttons. Ranges, checkboxes and radios use the native control tinted Gold Deep (Gold Leaf on lacquer). Toggles are a 38x22 track that fills gold. Field readouts are gold, LTR.

### Navigation
- **Rail:** lacquer, Amiri brand mark in gold over a hairline and a faint gold inlay, drawn 1.7px line icons beside 15.5px labels. Current page: gold text and icon on Lacquer Control. MIDI status pill sits at the rail foot with a verdigris dot when connected.
- **Tabs (stage):** transparent, muted; selected tab turns gold with a 2px gold underline.

### The Fallboard (signature)
Every reading page header: a lacquer band, the title in ivory Amiri, the live keyboard in its case below like the opened lid, and a 9px gold double inlay (Gold Leaf over Gold Deep) closing the lower edge. CTAs on it are Gold Leaf primary and lacquer-outlined ghost.

### Keyboard
Always LTR. Ivory keys with dark hairline, near-black sharps. Lit keys: verdigris (right hand), violet (left hand), gold (target or hit).

## Do's and Don'ts

### Do:
- **Do** open reading pages with the fallboard and its gold double inlay.
- **Do** keep gold for location, selection, focus and progress only.
- **Do** keep notation, keyboards, timelines and numerals LTR inside the RTL page.
- **Do** draw icons as inline SVG line icons (1.7px stroke, 20px).
- **Do** use the lacquer ground for studio and editors, ivory for learning pages.

### Don't:
- **Don't** use verdigris, violet or red for anything but hands/harmony and recording.
- **Don't** put Amiri on controls, labels or numbers.
- **Don't** add shadows to panels, cards or buttons.
- **Don't** use gradient text, kickers above headings, side-stripe boxes, emoji as icons, or glass effects.
