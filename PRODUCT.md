# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The owner, who starts recreational boxing in January 2027 and also does other activities, plus a few close people (friends or family) with their own account. Someone they know explains the app to them. It is not aimed at strangers and has no public sign-up.

They open it in four situations:

- At home, right after stepping on the scale: write the weight and close.
- Right after training, tired and with one hand: log the session.
- Once a month: take the progress photo and compare it with an earlier one.
- With nothing to enter, looking for motivation: see how far they have come.

## Product Purpose

A personal record of training progress for any physical activity: weight with a target and its stages, monthly photos with a before and after comparison, and a training log.

It was worth it if, a year from now, the person did not stop training. Weight and photos support that; consistency is the measure of success.

## Positioning

It keeps weight, private photos and training of any activity in one place, for a small circle, without a feed, ads or strangers.

## Operating Context

- Installed as a PWA on Android phones and also used on the desktop web.
- One data entry takes seconds and is made standing, tired or half awake. Looking back takes longer and is done calmly.
- Photos show the body, often with little clothing, and the phone may be seen by others.

## Capabilities and Constraints

- Three sections stay: Peso, Fotos and Entrenamientos. Comparar is reached from Fotos with at least two photos. Ajustes holds the profile, height, app icon and sign-out.
- Light and dark mode stay and follow the device.
- Photos are hidden until the person taps the eye, also in the comparison and the camera.
- The target weight is custom or based on the healthy BMI range (adults only). Every weight entry shows the distance to the target. A reached stage stays marked as achieved, and a new target is proposed while the weight is above the range.
- Angular 22, Supabase free plan, Cloudflare Pages. Data cannot be loaded or saved offline.
- Visible texts are in Spanish and use correct accent marks. Code and identifiers keep no accent marks.
- Undecided: whether the name "Mi progreso" stays, and whether the five icons (glove, shoe, bike, dumbbell, heart) keep their drawings. Neither is protected in the redesign. Choosing an icon is an existing feature the owner asked for.
- The app keeps opening on Peso, the first section, and above everything else it shows how consistent training has been in the last weeks.

## Brand Commitments

- Voice: gives perspective. After a bad week it recalls what was achieved and the trend of the last months. It never scolds and never hides the number.
- It must not feel like a gym app (aggressive, motivational slogans) nor like a medical one (cold, clinical).

## Evidence on Hand

- Demo data in `npm run start:demo`, in memory.
- Icons in `public/icons`.
- No testimonials, usage figures or press. Do not invent them.

## Product Principles

1. Showing up counts more than any single number.
2. Entering data takes seconds, never longer than today; looking back can take its time.
3. One bad week is shown next to the months around it.
4. The body is private: nothing shows it without being asked.
5. Any activity is worth the same; boxing is not the default.

## Accessibility & Inclusion

No specific need was stated. The app already meets a baseline that must not regress: visible focus, keyboard use, screen reader announcements, field borders of at least 3:1, and no meaning carried by color alone.
