# Cardio Atlas

An interactive cardiology atlas for medical students. It runs entirely in the browser, with no installation or server required.

Available in **English** and **Turkish**. Use the EN/TR button in the header to switch languages.

## Contents

- **Anatomy**: an atlas-style frontal section of the heart showing chambers, valves, great vessels, coronary arteries and the conduction system, plus a map of the peripheral circulation.
- **Physiology**: a Wiggers diagram synchronised with the heart model, pressure–volume loops and normal haemodynamic values.
- **Diseases**: 44 cardiovascular diseases, each shown on the model with its pathogenesis, clinical picture, diagnosis and treatment.
- **Arrhythmias**: 24 rhythms. Conduction is animated in sync with the monitor, and treatments can be simulated (cardioversion, defibrillation, adenosine, atropine, pacing and more).
- **ECG reading**: a 12-lead atlas with 35 patterns, caliper measurement, a step-by-step reading guide, axis/QTc/rate/LVH calculators and case practice.
- **Auscultation**: synthesised heart sounds and murmurs with a phonocardiogram and the effects of dynamic manoeuvres.
- **Drugs and procedures**: 57 drugs and drug classes and 27 procedures.
- **Quiz**: clinical case questions plus ECG and rhythm recognition.

## Running

Open `index.html` in a browser. To serve it locally instead:

```bash
python3 -m http.server 8000
```

then go to `http://localhost:8000`.

The language is chosen automatically from the browser settings. To force one, add `?lang=en` or `?lang=tr` to the URL.

To publish with GitHub Pages, go to the repository's **Settings → Pages** and select **Branch: main / (root)**.

## Disclaimer

For educational use only. Doses and algorithms summarise current ESC/AHA guidelines. For clinical decisions, consult the guidelines themselves.
