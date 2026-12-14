# Style reproduction pilot 01

**Result: promising visual approximation; full ad-style reproduction remains unproven.**

This is a real three-generation still-image pilot using built-in image generation, not a simulated provider test. The incidental product and characters are fictional. The pilot did not change guide testing labels or external accounts. Its results are now presented on the standalone comparison page at `case-study.html`.

Reference credit: **Larine · Ran by Oral Health Tip**. [Original Meta ad](https://www.facebook.com/ads/library/?id=1869918490809740). Source archive read December 12, 2026. We inspected frames from the opening 40 seconds and supplied frames at 0, 8 and 24 seconds to one generation. Audio was not inspected.

## What we tested

The reference uses hand-inked 2D comic rendering, exaggerated expressions, relatively flat muted colors, warm backgrounds and humorous cutaways. We asked for original commuter/travel-mug scenes, with a different character, clothes, setting and subject matter.

| Condition | Output | Finding |
| --- | --- | --- |
| Generic cartoon wording | [Baseline](baseline.png) | Readable cartoon scenes, but overly polished shading, saturated colors and glossy character treatment. |
| Detailed style specification plus reference frames | [Reference-guided](reference-guided.png) | Closest in this review: flatter rendering, expressive eyelids and ink contours. Still too textured in places. |
| Detailed style specification without image references | [Description only](style-description-only.png) | More comic-like than baseline, but the paper texture and orange palette were overemphasized. |

All three outputs and the complete prompt set are retained. The generic baseline is a task-specific probe of generic cartoon wording, not a verbatim run of the full site's production recipe. See [prompts.json](prompts.json) and [results.json](results.json). The exact underlying image model/version and per-generation charge were not exposed by the built-in tool. No external subscription or paid API account was used.

## What this establishes

The reference-guided approach produced an original still-image sequence that is closer to the source's rendering language than this generic baseline. It suggests we should supply a precise style specification and clearly identified reference frames when the chosen tool supports them.

It does not establish repeatability, independent-shot continuity, animation quality, timing, audio or a working complete ad. There was one sample per condition, no blind review, and the reviewer wrote the prompts. Neither a tool recommendation nor a complete guide has been marked production-tested.

## Next test

Reduce paper texture, generate three shots independently from one original character reference, then test one short animation. A moving ad must preserve the look through action and cuts before we can claim the full style is reproducible.

## Comparison-page checks

The original appears before the three labelled results. Each result has a full-resolution link, an expandable exact prompt and a credit-preserving copy action. The page includes a controlled original-video player and a complete ZIP download. No media autoplays.

Chrome checks cover desktop, 390px and 320px layouts, all four primary images, prompt loading/copying, source credit and download links. Axe-core 4.14.1 reported no selected WCAG A/AA violations in the scanned desktop and phone states; this is not a full accessibility certification. Local screenshots: [desktop original](page-checks/desktop-original.png), [desktop result](page-checks/desktop-result.png), [phone original](page-checks/phone-original.png), [phone result](page-checks/phone-result.png).

## Motion follow-up

A real Kling 3.0 run is now available in [video-test](video-test/README.md). One requested five-second 720p image-to-video generation with no audio cost 30 bonus credits; 36 remained. The character and drawing style held up in this one clip, but the bus/spill action was stronger than requested and the eyebrow gesture was understated. This is a single-shot test, not a full ad or reliability result.
