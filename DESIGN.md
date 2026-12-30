---
name: Mi progreso
description: Personal record of weight, photos and trainings that opens with a calendar
colors:
  page: '#fbfcfb'
  text: '#17201b'
  text-muted: '#56635b'
  line: '#dfe6e1'
  control-line: '#7d8a82'
  accent: '#1f6b48'
  accent-strong: '#17563a'
  on-accent: '#ffffff'
  danger: '#a3211a'
  dark-page: '#121614'
  dark-text: '#eef2ef'
  dark-text-muted: '#a3afa8'
  dark-line: '#2a322d'
  dark-control-line: '#74827a'
  dark-accent: '#6cc598'
  dark-accent-strong: '#86d3ac'
  dark-on-accent: '#0c1a13'
  dark-danger: '#ff9d96'
typography:
  display:
    {
      fontFamily: 'Albert Sans, system-ui, sans-serif',
      fontSize: '2.125rem',
      fontWeight: 700,
      lineHeight: 1.25,
      letterSpacing: '-0.02em',
    }
  headline:
    {
      fontFamily: 'Albert Sans, system-ui, sans-serif',
      fontSize: '1.375rem',
      fontWeight: 700,
      lineHeight: 1.2,
      letterSpacing: '-0.01em',
    }
  title:
    {
      fontFamily: 'Albert Sans, system-ui, sans-serif',
      fontSize: '1.125rem',
      fontWeight: 700,
      lineHeight: 1.3,
    }
  body:
    {
      fontFamily: 'Albert Sans, system-ui, sans-serif',
      fontSize: '1rem',
      fontWeight: 400,
      lineHeight: 1.45,
    }
  label:
    {
      fontFamily: 'Albert Sans, system-ui, sans-serif',
      fontSize: '0.875rem',
      fontWeight: 400,
      lineHeight: 1.45,
    }
rounded:
  control: '8px'
  day: '50%'
spacing:
  xs: '8px'
  sm: '12px'
  md: '16px'
  lg: '20px'
components:
  button-primary:
    {
      backgroundColor: '{colors.accent}',
      textColor: '{colors.on-accent}',
      rounded: '{rounded.control}',
      padding: '8px 16px',
      height: '48px',
    }
  button-primary-hover: { backgroundColor: '{colors.accent-strong}' }
  button-secondary:
    {
      backgroundColor: '{colors.page}',
      textColor: '{colors.text}',
      rounded: '{rounded.control}',
      padding: '8px 16px',
      height: '48px',
    }
  input:
    {
      backgroundColor: '{colors.page}',
      textColor: '{colors.text}',
      rounded: '{rounded.control}',
      padding: '8px 12px',
      height: '48px',
    }
  day: { textColor: '{colors.text}', rounded: '{rounded.day}', size: '34px' }
  day-trained:
    {
      backgroundColor: '{colors.accent}',
      textColor: '{colors.on-accent}',
      rounded: '{rounded.day}',
      size: '34px',
    }
---

# Design System: Mi progreso

## Overview

**Creative North Star: "The Calendar on the Wall"**

The app answers one question before any other: am I still training? It does so with an ordinary calendar whose trained days are filled in. Everything around it is smooth near-white paper, near-black at night, with green-tinted ink and thin rules.

It is sober because the user asked for less color and no extra drawings. It must not look like a gym app nor like a medical one, and writing something down never takes longer than before.

**Key Characteristics:**

- One green, used for what was done and for the action.
- Thin rules separate the content; there are no cards.
- One typeface at every size.
- Circles belong to the days of the calendar.

## Colors

Green-tinted neutrals and one green. Each token holds its light and dark value in `light-dark()` in `src/styles.scss`.

### Primary

- **Done Green** (`--accent`): trained days, achieved stage, active tab, selected option, main button and focus ring. `--accent-strong` is its hover and `--on-accent` the text over it.

### Neutral

- **Paper** (`--page`): the only background.
- **Ink** (`--text`) and **Soft Ink** (`--text-muted`): content and labels, details or days to come.
- **Rule** (`--line`): separators and the cover of a hidden photo. **Control Rule** (`--control-line`): borders of fields and secondary buttons.
- **Error Red** (`--danger`): validation and failures only.

### Named Rules

**The One Green Rule.** The only accent is green. It marks a trained day, an achieved stage, the active tab, the selected option and the main button. Red appears only in errors.

**The Filled Means Done Rule.** A filled shape is something that happened. Never fill what is still pending: today is a ring, the stage in progress is a line in the text color.

## Typography

**Font:** Albert Sans (variable, self-hosted in `public/fonts`, with `system-ui` as fallback). A plain, open sans that stays legible in small numbers.

### Hierarchy

- **Display** (700, 2.125rem): the current weight, only there.
- **Headline** (700, 1.375rem): the calendar sentence and the title of each section.
- **Title** (700, 1.125rem): months, history and form titles.
- **Body** (400, 1rem): texts. Fields use 1.0625rem.
- **Label** (400, 0.875rem): field labels, legends and errors.

## Layout

One column up to 760px, with 20px at the sides. From 720px, the calendar and the weight form sit side by side. Blocks leave 16px above and 20px below their rule. The tabs stay fixed at the top.

## Elevation & Depth

There are no shadows. The only overlay is the chart tooltip, with a 1px border.

**The No Cards Rule.** Blocks are separated by a 1px rule and space, never by a box with background, border and shadow.

## Shapes

Fields, buttons, options and photos have gently rounded corners (8px). Full circles are for days and for the button that hides a photo.

The installed app icon is a white drawing on green, in `public/icons`. When its look changes, its PNG files need a new name in every manifest: Chrome does not refresh an installed icon that keeps its address.

## Components

### Training calendar (signature)

Four weeks from Monday to Sunday, always ending in the current one. A trained day is a filled green circle with bold text, today is an ink ring, and a trained today is both. The sentence above counts up to eight weeks, or fewer for someone who has just started.

### Buttons

Solid green for the main action, a bordered one for the alternative, and underlined text for minor actions such as "Borrar". All are at least 48px high. Hover darkens the green (lightens it at night); disabled drops to 60% opacity.

### Inputs

Paper background and a 1px border that turns red with the message below when there is an error. Focus is a 2px green outline with 2px of offset.

### Navigation

Three text tabs over a rule. The active one is bold with a 2px green line. "Ajustes" is an underlined link in the header.

### Chart

The achieved stage is a 4px green line with a check at its end; the one in progress is a 2px ink line. The target is dotted and the healthy range is a pale green band, both named in the legend with their numbers.

## Do's and Don'ts

### Do:

- **Do** keep the calendar above everything else on Peso.
- **Do** give every color its second signal: fill, weight, line width, a check or a label.
- **Do** write visible texts in Spanish with their accents, in a tone that gives perspective after a bad week.
- **Do** change both values of `light-dark()` when a color changes, and measure them: 4.5:1 for text, 3:1 for control borders.

### Don't:

- **Don't** add a second accent, illustrations, streaks, rings or motivational slogans.
- **Don't** wrap content in cards or add shadows.
- **Don't** show a photo before the person taps the eye.
- **Don't** scold for a week without trainings nor hide the number.
