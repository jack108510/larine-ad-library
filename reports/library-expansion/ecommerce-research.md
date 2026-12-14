# Ecommerce / physical-product research

Checked December 14, 2026. This batch contains 20 distinct primary brand uploads: four each for IKEA, Liquid Death, Old Spice, Dr. Squatch and Who Gives A Crap. They are **candidate style references**, not verified winning ads.

`data/research/ecommerce-batch.json` keeps the exact upload title, publisher/channel URL, YouTube ID, official thumbnail, upload date and duration. All 20 publishers were checked through YouTube’s public oEmbed endpoint, with public upload metadata retrieved separately. Exact thumbnails were downloaded to temporary research storage and visually inspected together. Full videos were not watched; pacing, complete dialogue, full end cards and playback remain unverified. Thumbnail-derived hooks and style labels are marked interpretations, not observed opening seconds.

## Primary product/business sources

- IKEA: [official beds catalog](https://www.ikea.com/us/en/cat/beds-bm003/). Category matching only; not asserted as the historical UK films’ destination.
- Liquid Death: [official beverage range](https://liquiddeath.com/collections/beverages).
- Old Spice: [official body-care catalog](https://oldspice.com/shop-at-retailers/body/).
- Dr. Squatch: [official bar-soap range](https://www.drsquatch.com/collections/bar-soaps), [deodorant range](https://www.drsquatch.com/collections/deodorant), and [Raindrop’s primary campaign portfolio](https://raindrop.agency/dr-squatch/). The portfolio embeds the exact selected films and identifies the professional actor-led collaboration. These are scripted brand commercials, not independent influencer reviews.
- Who Gives A Crap: [official bamboo toilet paper product page](https://us.whogivesacrap.org/products/premium-100-bamboo-toilet-paper-double-length-rolls) and [brand-authored release retrospective](https://blog.whogivesacrap.org/home/limited-edition-toilet-paper).

## Important limits

- No Meta IDs or paid-delivery observations were captured in this initial campaign pass. Root is separately collecting Meta evidence.
- No spend, copies running, ad-live date, revenue, profitability, ROAS or view counts are included.
- YouTube upload dates are not campaign start dates. In particular, some cached search snippets date the first Old Spice upload one day differently; this file uses the retrieved upload metadata and never presents it as an ad-live date.
- Historical product variants, limited editions and description URLs may be obsolete. Current product pages support business matching, not historical offers.
- Nutrition, environmental, donation and efficacy statements are attributed brand propositions where mentioned, not independently validated outcomes.
- A published brand film does not establish commercial performance. Do not promote these records to “winning” on publication evidence alone.

No subscriptions, paid APIs, paywalls or canonical app/source changes were used. No full ad media was downloaded or republished in this research pass.

## Meta curation pass

`data/research/ecommerce-meta-selection.json` selects 14 exact-brand records from root’s captured public Meta cards: IKEA 4, Liquid Death 2, Old Spice 4 and Dr. Squatch 4. **12 are stills**; two six-second Old Spice packshot video candidates are retained with `mediaFormat: Video` and must not be published as fully inspected videos. Full videos were not watched.

Exact image/poster thumbnails were visually checked. Wrong advertiser matches were rejected. Celebrity/athlete endorsement concepts and selfie-style product recommendations were excluded conservatively. No eligible Who Gives A Crap still was found in the captured results; its one exact-brand candidate was a selfie presenter. Distinct aspect-ratio variants of the same Old Spice scent graphic were not counted as separate creative concepts.

All offers and active/start/copy observations are dated card observations, not guarantees about current stock, price, truth of product claims or profitability. Final redirect destinations were not opened. Styles, buyer problems and motivations remain editorial matching interpretations. The selection names the raw file and exact ad ID for review.
