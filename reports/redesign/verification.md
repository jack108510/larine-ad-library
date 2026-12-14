# Guide-first redesign verification

December 13, 2026. Screenshots below are **local**, captured from `http://127.0.0.1:8097/` using Chrome at 1440 × 1000 and 390 × 844. Reduced motion was enabled to keep reference frames stable in screenshots. They are not photographs from physical devices.

## Delivered

- Three prominent lead guides and a credited reference wall, retaining the white/black/orange identity.
- Primary actions open instructions. No visual builder or paid generation backend was added. The pre-existing text-substitution page remains accessible by direct URL, with corrected wording.
- Guide preparation lists, production checklists, specific inputs, expected outputs and tool handoffs, plus troubleshooting and attributed copies.
- Separate short-style plans for offer graphics, memes, before/after, stunts, drama and product shots.
- Honest written/not-production-tested labels; musical cartoon recipe described as an optional editorial adaptation with unverified source singing audio.
- Wider desktop instructions and instruction-first mobile layout with working reference/back jump links.
- Readability improvements and gallery videos loaded only near the viewport when playback is allowed.

## Checks

All **8 automated test groups passed** locally. Coverage includes filters/counts/URL state; sort; visible autoplay/pause; blocked autoplay/video poster fallback; reduced motion; native modal focus containment, Escape, deep links and next/previous; playback controls; source credit on prompt/full-guide copies and text export; safe substitution; publication rules; 1440/768/390/320 layouts; guide actions, required handoff fields and reference jump links. Clipboard writes are stubbed in automated tests. Paid providers are not exercised.

Axe-core 4.14.1 reported **zero violations for the selected WCAG A/AA rules** in the scanned desktop/phone home and open guide states. Scans are bounded checks, not accessibility certification or a substitute for assistive-technology user testing. No horizontal overflow was observed on desktop or phone. Other browsers and physical-device behavior remain unverified.

Local screenshots show the first production step within the initial desktop guide viewport. Mobile provides a preparation list and immediate “Read the steps” link; a separate jump exposes the source reference without changing the route.

## Screenshots — local

| View | Desktop | Phone |
| --- | --- | --- |
| Home (full page) | [Desktop home](desktop-home.png) | [Phone home](mobile-home.png) |
| Guide opening | [Desktop guide](desktop-guide.png) | [Phone guide](mobile-guide.png) |
| Production prompt | [Desktop step](desktop-step.png) | [Phone step](mobile-step.png) |
| Existing optional text substitution (full page) | [Desktop text substitution](desktop-text-substitution.png) | [Phone text substitution](mobile-text-substitution.png) |

## Remaining production work

No complete example ad was generated during the redesign. Actual output quality, paid-tool availability, time, retakes, spend and independent completion must be demonstrated before any guide is marked production-tested. Source creator relationships and AI provenance need manual review; the existing publication metadata gate does not independently establish either. Three video sources remain unavailable in the local media archive. Continued delivery and profitability are not established by the dated Meta sample.
