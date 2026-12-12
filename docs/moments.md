# Kurdish Moments: the template format (issue #20)

A Kurdish Moment is a ready-made look for an occasion: a frame, a frame text and layers (flag stickers, texts and suns; see #18). Applying one keeps the user's photo or video and replaces the frame, the frame text and the layers, as one undo step. Everything it sets can be changed afterwards: the frame in Frame, the text in Text, and the layers in Layers.

The templates live in `src/moments.js` (`MOMENTS`). Their words are in the language files, so each language gets its own.

## Format

```js
{
  id: 'newroz',            // lowercase letters, unique. Its name is the text m_<id>, e.g. m_newroz
  on: [3, 21],             // the day it is for, [month, day]: it is shown first around that day. null: any day
  frame: 'newroz',         // a frame style from STYLES in src/constants.js
  text: 'mt_newroz',       // the text that holds the frame text
  layers: [                // bottom first, at most 10
    { kind: 'sun', x: 0.24, y: 0.24, s: 0.28, r: 0 },
    { kind: 'text', x: 0.5, y: 0.22, s: 0.4, r: 0, color: 'gold', slot: 'ml_year' },
  ],
}
```

Each layer is a layer as the editor stores it (`src/sticker.js`):

| Field | Meaning | Allowed |
| --- | --- | --- |
| `kind` | what it shows | `flag`, `text` or `sun` |
| `x`, `y` | its centre, as a fraction of the picture | 0 to 1 |
| `s` | its size: a flag's or sun's width as a fraction of the picture; a text's font size is `s` × 0.25 of the picture | 0.08 to 1.2 |
| `r` | its rotation, in radians | −π to π |
| `a` | its strength, in % (100 when left out) | 15 to 100 |
| `slot` | a text only: the text that holds its words | a key in every language file |
| `color` | a text only: its colour (white when left out) | `white`, `gold`, `red` or `green` |

In the frame text and in a layer's words, `{year}` becomes the current year and `{kyear}` the Kurdish year that begins at the next Newroz (21 March; until a week after Newroz, that Newroz's year). For example, "Newroz {kyear}" reads "Newroz 2727" from late March 2026 until a week after Newroz 2027.

## Adding a template

1. Add it to `MOMENTS` in `src/moments.js`.
2. Add its texts to all five files in `i18n/`: the name `m_<id>`, the frame text, and each text layer's words. Kurdish and Arabic wording goes to the native-speaker review (#14).
3. Run the tests. `tests/moments.spec.js` checks every template with `checkMoments()`, which lists each problem (an unknown frame, a missing text, a value out of range, an id used twice, and so on). Add the new id to the golden-image test and create its images with `npx playwright test tests/moments.spec.js --update-snapshots`. Look at the new images before committing them.

Keep the frame text short, about 20 letters or fewer, so it fits every frame. Don't repeat the frame's own words: the Newroz frame already says "Happy Newroz" and the Flag Day frame "Kurdistan Flag Day". Avoid digits in curved text in Sorani, Badini and Arabic: the curved text puts them at the wrong end. Pills and text layers are fine.

## Order

`orderMoments()` puts the next occasion first, then the later ones by date, then the templates for any day. An occasion up to a week past still counts as now. The order is worked out when the app opens.

## Templates

| id | Day | Frame | Frame text (English) | Layers |
| --- | --- | --- | --- | --- |
| `newroz` | 21 March | Newroz | Newroz {kyear} | two suns |
| `flagday` | 17 December | Flag Day | Long live Kurdistan's flag | two flags, crossed |
| `language` | 15 May | Ring | Kurdish Language Day | the gold words "کوردی · Kurdî" |
| `clothes` | 10 March | Arc | Kurdish Clothes Day | a flag and a sun |
| `congrats` | any day | Sun | Congratulations! | the year, in gold |
