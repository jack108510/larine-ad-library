# Ad Formula Library — verification report

Implementation and local verification: December 13, 2026.

Live entrypoints after publication: [Gallery](https://jack108510.github.io/larine-ad-library/) · [Formula gallery](https://jack108510.github.io/larine-ad-library/formula.html).

The product is now a style-to-build-guide experience. The old text-card homepage has been replaced by the same gallery at both existing routes. There is no generation backend, login or build step.

## Screenshots — LOCAL

All images below are **local browser captures**, not claims of live-host testing. Desktop: 1440 × 1000. Phone: 390 × 844. The customization examples use illustrative QA input (“Orbit travel mug”), not a new seed ad, a verified product promise or a tested campaign.

| View | Desktop | Phone |
| --- | --- | --- |
| Home | [Open desktop home](screenshots/desktop-home.png) | [Open phone home](screenshots/mobile-home.png) |
| Detail | [Open desktop detail](screenshots/desktop-detail.png) | [Open phone detail](screenshots/mobile-detail.png) |
| Customize | [Open desktop editor](screenshots/desktop-customize.png) | [Open phone editor](screenshots/mobile-customize.png) |

Customize captures are scrolled to the form/live-output area to show the peach substitution treatment. The phone detail begins with media and stacks the guide below it. [Additional phone gallery capture](screenshots/mobile-gallery.png) shows the wall after the intro.

### Home — desktop / local

![Desktop gallery, local](screenshots/desktop-home.png)

### Detail — desktop / local

![Two-pane style detail, local](screenshots/desktop-detail.png)

### Customize — desktop / local

![Desktop live recipe editor, local; illustrative QA input](screenshots/desktop-customize.png)

### Home — phone / local

![Phone homepage, local](screenshots/mobile-home.png)

### Detail — phone / local

![Stacked phone detail, local](screenshots/mobile-detail.png)

### Customize — phone / local

![Phone live recipe, local; illustrative QA input](screenshots/mobile-customize.png)

## Checks

`npm test` passed all seven check groups. These use the real static app in Chrome, served by a local HTTP server, rather than mocked rendering functions.

| Area | Verified behavior |
| --- | --- |
| Structured seed | 25 archived entries, 22 public; exact supplied source style counts; real source IDs and read date; 10 stored guides, nine public; existing media paths valid. |
| Recipe depth | Eight distinct steps each for Singing cartoon, Confession story and 3D animation; four each for the remaining seven styles. Paste-ready prompts, output criteria, script planning slots, shot plans, estimates and guardrails. |
| Gallery | Four masonry columns at desktop, two at tablet, one on phone. Natural media ratios, visible muted looping videos, credit rows and a submit slot. |
| Filters and history | Combined style/angle/format filters; contextual counts; disabled zero-count choices; active-pill clearing; URL persistence/reload; sort; empty state. |
| Motion | Multiple visible videos actually play simultaneously; Pause freezes them; reduced-motion contexts never autoplay the wall or detail video. A separate real JPG thumbnail remains visible if autoplay is denied or video requests fail; all 12 public video cards are checked under deliberately blocked playback. |
| Detail | Slug deep link opens the correct native dialog; custom play/pause, mute and seek controls work; focus wraps inside the dialog; Escape closes; previous/next updates the source and URL. |
| Copying | Individual prompts and complete formulas copy source credit and link. Feedback changes the pressed button in place; no toast is used. |
| Customize | Six inputs update the complete output with highlighted substitutions. Copy and text export contain those values, production steps, credit and original source link. Input resembling HTML renders as text. |
| Responsive | No horizontal page overflow at 1440, 768, 390 or 320 pixels; phone form precedes live output; modal stacks. |
| Dates | Day count derives from the current clock and source launch date. A controlled-clock test verifies “1 day,” not “1 days.” |
| Submission | Opens from header or gallery slot; clear demo notice; no request or persistence is performed. |

## Publication policy

Influencer endorsements and creator-led UGC are excluded. Entries need an explicit published status and content classification to appear. App walkthroughs, including software walkthroughs, remain eligible. Source creator credits are retained; having a credited artist does not make an ad an influencer endorsement. All three hidden-entry slugs are tested against gallery and customization deep links.

## Honest boundaries

- The public collection has **12 playable videos, 7 image ads and 3 unavailable video previews**. The three influencer-led Creator entries are unpublished from gallery/detail/customization; the original 25-entry archive is retained. Unavailable entries keep the source link and complete guide; no substitute or invented ad is shown.
- “Popular” means observed duplicate-copy count, then age. It does **not** mean verified sales, spend, conversion rate or ROAS. Evidence is labelled with its December 12, 2026 read date; days are “since start,” not a claim of continuous delivery.
- Source cartoon ads remain labelled **Comic / cartoon**. The Singing cartoon recipe is visibly labelled a proposed musical adaptation because sung audio in the source is unverified. Customized output is always **Untested**.
- Cost lines are component estimates with exclusions, not a total quote. Hedra Character-3’s current availability and rate are not verified; its workflow says to check the current model selector and does not invent a price.
- Copies and exports carry attribution; recipes instruct users to make their own characters, audio, scripts, claims and assets. No source production prompt is presented as something handed over by the advertiser.

## References checked

- [Prompt Motion](https://prompt-motion.com/): visual and interaction reference only; no branding, media or recipe content copied.
- [Suno pricing](https://suno.com/pricing), [commercial terms](https://suno.com/terms): paid generation and a permitted Suno download for commercial use.
- [Kling 3 Standard on fal](https://fal.ai/models/fal-ai/kling-video/v3/standard/image-to-video): silent video rate used for the labelled component calculation.
- [Hedra model selector](https://www.hedra.com/develop/models): availability/rate check required for the named audio-avatar workflow.
- [DaVinci Resolve](https://www.blackmagicdesign.com/products/davinciresolve): free-editor option for the owned-assets starting-budget examples.
