# Ad library requirements

## Primary product rule — style and vibe

- The transferable product is the ad’s visual style and vibe. The user’s content will always be different. This supersedes earlier strategy-first or business-content-adaptation guidance.
- Describe composition, framing, colour, lighting, rendering/illustration treatment, typography, texture, mood and visual hierarchy; add camera movement, transitions, rhythm and pacing for video.
- Prompts and steps must reproduce those characteristics with the user’s own subject, product, message, copy, claims and assets. Do not depend on the reference brand, topic, audience, script or offer to preserve the style. Do not copy its characters or assets.
- Validate style instructions on unrelated subject matter. Success means a recognizable visual language and mood with completely original content; source-content similarity is not a success criterion.
- Strategy notes are optional supporting context. They must not displace the style recipe as the product. Every public entry requires a complete per-reference guide in `data/style-blueprints.json`: title, mood, composition, palette, rendering, lighting, typography, texture, original-content prompt, build steps and style checks.

## Reference eligibility and implementation

- Select cartoons, animation, product/app demos, motion graphics and designed ad graphics by visual inspection. The owner clarified that formal proof of AI generation is not required.
- Exclude anything with realistic-looking people, including AI-generated realistic people, portraits in graphics, human close-ups and mixed videos. Cartoon people are eligible. Do not approve an entire video from its opening thumbnail.
- Ordinary photographic scene ads and influencer-led endorsements remain outside the collection. An ad for an AI product does not qualify solely because of its subject matter.
- Record visual-review category, realisticPeople, scope, date and notes in `visualReview`. Unclear references stay excluded until reviewed. Preserve the shared gate across gallery, detail and customization.
- Keep production provenance separate: do not call visually selected examples confirmed AI-generated or invent the tools used. Existing `aiProvenance` may remain unverified without blocking a visually eligible reference.
- Preserve the static, inexpensive instructions-and-prompts product. No visual ad builder.
- Brand fame, running-ad activity and copy counts do not establish virality, profitability or sales. Record only sourced metrics.
- Synthetic test eligibility is for intercepted UI fixtures only; never present it as real visual review or production evidence.
