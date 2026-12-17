'use strict';

// ── State ──────────────────────────────────────────────────────────────────
let DATA = { entries: [], brands: [], blueprints: {}, recipes: {} };
let STATE = { profile: null, matchedBrands: [], winningStyles: [], selectedStyle: null };

// ── Category keyword map ───────────────────────────────────────────────────
const CATEGORY_KEYWORDS = {
  'Oral care': ['teeth', 'dental', 'oral', 'gum', 'breath', 'whitening', 'toothpaste', 'mouthwash', 'enamel', 'cavity', 'floss', 'dentist', 'reminerali'],
  'Health & wellness': ['health', 'wellness', 'supplement', 'vitamin', 'fitness', 'weight', 'diet', 'nutrition', 'gut', 'sleep', 'stress', 'anxiety', 'immune', 'detox', 'recovery', 'energy', 'protein', 'probiotic', 'keto', 'mindfulness', 'remedy', 'cure', 'relief', 'pain'],
  'Personal care': ['grooming', 'soap', 'deodorant', 'shampoo', 'hair', 'body wash', 'fragrance', 'cologne', 'perfume', 'beard', 'skincare', 'moisturizer', 'serum', 'lotion', 'cream', 'acne', 'wrinkle'],
  'Food & snacks': ['food', 'snack', 'cereal', 'bar', 'meal', 'nutrition bar', 'low sugar', 'keto snack', 'cookie', 'granola', 'breakfast', 'flavour', 'flavor', 'eat', 'delicious'],
  'Beverages': ['drink', 'water', 'juice', 'soda', 'coffee', 'tea', 'energy drink', 'sparkling', 'hydration', 'beverage', 'alcohol', 'beer', 'wine', 'sparkling water'],
  'SaaS / Software': ['software', 'app', 'saas', 'platform', 'dashboard', 'automation', 'ai tool', 'workflow', 'api', 'integration', 'analytics', 'data tool', 'productivity', 'enterprise', 'b2b', 'tool for'],
  'Work management': ['project management', 'task', 'team collaboration', 'work management', 'planning', 'organize', 'tracking', 'agile', 'kanban', 'sprint', 'deadline', 'standup', 'meeting'],
  'Design / Creative': ['design', 'creative', 'graphic', 'visual', 'brand', 'logo', 'template', 'canvas', 'illustration', 'video editing', 'photo editing', 'presentation'],
  'Marketing': ['marketing', 'advertising', 'campaign', 'email marketing', 'social media', 'conversion', 'leads', 'seo', 'content marketing', 'crm', 'funnel'],
  'Finance': ['banking', 'finance', 'fintech', 'payment', 'payroll', 'spend', 'invoice', 'accounting', 'insurance', 'credit', 'savings', 'investing', 'crypto', 'neobank', 'expense', 'money management'],
  'E-commerce / Retail': ['ecommerce', 'online store', 'retail', 'dtc', 'direct to consumer', 'marketplace', 'shopify', 'dropshipping', 'product', 'shop'],
  'Travel': ['travel', 'hotel', 'airbnb', 'booking', 'stay', 'vacation', 'accommodation', 'rental', 'flight', 'trip', 'destination'],
  'Education': ['learn', 'course', 'education', 'training', 'skill', 'study', 'language', 'coding bootcamp', 'online course', 'certificate'],
  'Home & furniture': ['home', 'furniture', 'decor', 'kitchen', 'bedroom', 'living room', 'storage', 'organization', 'interior design', 'mattress'],
};

// Brand name → category map (from brands.json)
const BRAND_CATEGORY_OVERRIDES = {
  'Larine': 'Oral care',
  'Magic Spoon': 'Food & snacks',
  'Liquid Death': 'Beverages',
  'Dr. Squatch': 'Personal care',
  'Old Spice': 'Personal care',
  'IKEA': 'Home & furniture',
  'Airbnb': 'Travel',
  'GEICO': 'Finance',
  'Uber': 'Travel',
  'Lemonade': 'Finance',
  'Chime': 'Finance',
  'Mercury': 'Finance',
  'Ramp': 'Finance',
  'Rippling': 'Finance',
  'Klarna': 'Finance',
  'Shopify': 'E-commerce / Retail',
  'Squarespace': 'SaaS / Software',
  'Slack': 'SaaS / Software',
  'Notion': 'SaaS / Software',
  'Canva': 'Design / Creative',
  'Mailchimp': 'Marketing',
  'monday.com': 'Work management',
  'HubSpot': 'Marketing',
  'Dropbox': 'SaaS / Software',
  'Grammarly': 'SaaS / Software',
  'Adobe': 'Design / Creative',
  'Wistia': 'Marketing',
  'ClickUp': 'Work management',
  'Airtable': 'Work management',
  'Figma': 'Design / Creative',
  'Duolingo': 'Education',
  'Headspace': 'Health & wellness',
  'Mimo': 'Education',
  'Asana': 'Work management',
  'Webflow': 'SaaS / Software',
  'Finch': 'Health & wellness',
  'Imprint: Learn Visually': 'Education',
};

// ── Data loading ───────────────────────────────────────────────────────────
async function loadData() {
  const [adsRes, brandsRes, blueprintsRes, recipesRes] = await Promise.all([
    fetch('data/ads.json'),
    fetch('data/brands.json'),
    fetch('data/style-blueprints.json'),
    fetch('data/recipes.json'),
  ]);
  const [adsData, brandsData, blueprints, recipes] = await Promise.all([
    adsRes.json(), brandsRes.json(), blueprintsRes.json(), recipesRes.json(),
  ]);

  DATA.entries = adsData.entries || [];
  const rawBrands = brandsData.brands || brandsData;
  DATA.brands = Array.isArray(rawBrands) ? rawBrands : Object.values(rawBrands);
  DATA.blueprints = blueprints || {};
  DATA.recipes = recipes || {};
}

// ── Matching engine ────────────────────────────────────────────────────────
function inferBrandProfile(brandInput, sellsInput) {
  const text = (brandInput + ' ' + sellsInput).toLowerCase();

  const catScores = {};
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    catScores[cat] = keywords.filter(k => text.includes(k)).length;
  }
  const rankedCats = Object.entries(catScores)
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);

  const primaryCategory = rankedCats[0] || guessCategory(text);

  return {
    brand: brandInput,
    sells: sellsInput,
    primaryCategory,
    allCategories: rankedCats,
    audience: inferAudience(text, primaryCategory),
    tone: inferTone(primaryCategory),
  };
}

function guessCategory(text) {
  if (/\.(com|io|app|co|net)/.test(text)) return 'SaaS / Software';
  if (/product|sell|shop|buy/.test(text)) return 'E-commerce / Retail';
  return 'Consumer products';
}

function inferAudience(text, category) {
  const audienceMap = {
    'Oral care': 'Adults who care about their dental health',
    'Health & wellness': 'Adults looking to improve their wellbeing',
    'Personal care': 'People who want to level up their grooming routine',
    'Food & snacks': 'Health-conscious snackers and foodies',
    'Beverages': 'People looking for a better drink',
    'SaaS / Software': 'Business teams and founders',
    'Work management': 'Teams who need to stay organized',
    'Design / Creative': 'Designers, marketers, and creators',
    'Marketing': 'Marketers and growth teams',
    'Finance': 'Business owners and finance teams',
    'E-commerce / Retail': 'Online shoppers looking for the best deal',
    'Travel': 'Travellers seeking a better stay',
    'Education': 'Learners who want to build new skills',
    'Home & furniture': 'People furnishing or upgrading their home',
  };
  return audienceMap[category] || 'People who need a better solution';
}

function inferTone(category) {
  const toneMap = {
    'Oral care': 'Educational, trust-building',
    'Health & wellness': 'Empathetic, benefit-led',
    'Personal care': 'Playful, identity-driven',
    'Food & snacks': 'Fun, lifestyle-oriented',
    'Beverages': 'Bold, attitude-driven',
    'SaaS / Software': 'Professional, outcome-focused',
    'Work management': 'Practical, efficiency-focused',
    'Design / Creative': 'Creative, aspirational',
    'Marketing': 'Data-driven, conversion-focused',
    'Finance': 'Trust-first, savings-led',
    'E-commerce / Retail': 'Deal-driven, social-proof heavy',
    'Travel': 'Wanderlust, comfort-led',
    'Education': 'Motivational, achievement-focused',
    'Home & furniture': 'Inspirational, comfort-led',
  };
  return toneMap[category] || 'Benefit-focused';
}

function matchCompetitors(profile) {
  // Build brand lookup with ad stats
  const brandAdMap = {};
  for (const entry of DATA.entries) {
    const b = entry.brand;
    if (!brandAdMap[b]) brandAdMap[b] = { ads: [], copies: 0 };
    brandAdMap[b].ads.push(entry);
    brandAdMap[b].copies += (entry.copies || 1);
  }

  // Score brands
  const inputText = (profile.brand + ' ' + profile.sells).toLowerCase();

  const scored = Object.entries(brandAdMap).map(([brandName, stats]) => {
    const override = BRAND_CATEGORY_OVERRIDES[brandName];
    let score = 0;

    // Category match
    if (override) {
      if (override === profile.primaryCategory) score += 5;
      else if (profile.allCategories.includes(override)) score += 3;
    }

    // Keyword overlap with brand name
    const brandWords = brandName.toLowerCase().split(/\s+/);
    score += brandWords.filter(w => w.length > 3 && inputText.includes(w)).length;

    // Audience similarity based on ad angles
    const angles = stats.ads.map(a => (a.angle || '').toLowerCase()).join(' ');
    const inputWords = inputText.split(/\s+/).filter(w => w.length > 4);
    score += inputWords.filter(w => angles.includes(w)).length * 0.5;

    // Proof boost: more copies = more validated
    const proofBoost = Math.min(stats.copies / 20, 1.5);

    return {
      name: brandName,
      category: override || 'Unknown',
      adCount: stats.ads.length,
      copies: stats.copies,
      score: score + proofBoost,
      ads: stats.ads,
    };
  });

  // Sort: direct category matches first, then by score, then by copies
  const direct = scored.filter(b => BRAND_CATEGORY_OVERRIDES[b.name] === profile.primaryCategory)
    .sort((a, b) => b.copies - a.copies);
  const related = scored.filter(b => BRAND_CATEGORY_OVERRIDES[b.name] !== profile.primaryCategory && b.score > 0.5)
    .sort((a, b) => b.score - a.score);
  const fallback = scored.filter(b => b.score <= 0.5)
    .sort((a, b) => b.copies - a.copies);

  // If no direct matches, use all sorted by copies
  if (direct.length === 0 && related.length === 0) {
    return scored.sort((a, b) => b.copies - a.copies).slice(0, 8);
  }

  return [...direct, ...related, ...fallback].slice(0, 8);
}

function findWinningStyles(matchedBrands) {
  const allAds = matchedBrands.flatMap(b => b.ads);

  // Group by styleId
  const styleMap = {};
  for (const ad of allAds) {
    if (!ad.styleId) continue;
    if (!styleMap[ad.styleId]) {
      styleMap[ad.styleId] = {
        styleId: ad.styleId,
        observedStyle: ad.observedStyle || ad.styleId,
        ads: [],
        totalCopies: 0,
        blueprint: null,
        blueprintAdId: null,
        poster: null,
        brands: new Set(),
      };
    }
    const st = styleMap[ad.styleId];
    st.ads.push(ad);
    st.totalCopies += (ad.copies || 1);
    st.brands.add(ad.brand);

    if (!st.blueprint && DATA.blueprints[ad.id]) {
      st.blueprint = DATA.blueprints[ad.id];
      st.blueprintAdId = ad.id;
    }
    if (!st.poster && ad.media && ad.media.poster) {
      st.poster = ad.media.poster;
      st.posterAdId = ad.id;
    }
  }

  // Sort: blueprint-first, then by copies
  return Object.values(styleMap)
    .sort((a, b) => {
      const bpDiff = (b.blueprint ? 1 : 0) - (a.blueprint ? 1 : 0);
      if (bpDiff !== 0) return bpDiff;
      return b.totalCopies - a.totalCopies;
    })
    .slice(0, 12);
}

// ── Rendering ──────────────────────────────────────────────────────────────
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderProfile(profile) {
  const fields = [
    ['Category', profile.primaryCategory],
    ['Audience', profile.audience],
    ['Tone', profile.tone],
    ['Related categories', profile.allCategories.slice(1).join(', ') || 'None detected'],
  ];
  document.getElementById('profile-output').innerHTML = fields.map(([label, value]) => `
    <div class="pl-profile-card">
      <div class="pl-profile-card-label">${esc(label)}</div>
      <div class="pl-profile-card-value">${esc(value)}</div>
    </div>
  `).join('');
}

function renderCompetitors(matched, profile) {
  const direct = matched.filter(b => BRAND_CATEGORY_OVERRIDES[b.name] === profile.primaryCategory);
  const desc = direct.length > 0
    ? `Found ${direct.length} brand${direct.length > 1 ? 's' : ''} in ${profile.primaryCategory} and ${matched.length - direct.length} related brands. Long-running ads with many copies are the proof these styles work.`
    : `No exact category match in our library yet. Showing the most structurally similar brands and their winning styles — the visual and hook mechanics transfer across categories.`;

  document.getElementById('competitors-desc').textContent = desc;
  document.getElementById('competitors-output').innerHTML = matched.map(b => `
    <div class="pl-brand-card">
      <div class="pl-brand-name">${esc(b.name)}</div>
      <div class="pl-brand-cat">${esc(b.category)}</div>
      <div class="pl-brand-stats">
        <div class="pl-brand-stat"><strong>${b.adCount}</strong> ads</div>
        <div class="pl-brand-stat"><strong>${b.copies}</strong> copies</div>
      </div>
      ${BRAND_CATEGORY_OVERRIDES[b.name] === profile.primaryCategory
        ? '<div class="pl-brand-match">✦ Category match</div>'
        : ''}
    </div>
  `).join('');
}

function renderStyles(styles) {
  if (styles.length === 0) {
    document.getElementById('styles-output').innerHTML =
      '<p class="pl-no-results">No styles found for these brands. Try a different search.</p>';
    return;
  }

  document.getElementById('styles-output').innerHTML = styles.map((st, i) => {
    const hasBlueprint = !!st.blueprint;
    const topCopies = st.totalCopies;
    const isStrong = topCopies >= 4;
    const imgHtml = st.poster
      ? `<img class="pl-style-poster" src="${esc(st.poster)}" alt="" loading="lazy">`
      : `<div class="pl-style-poster-placeholder">${esc(st.observedStyle)}</div>`;

    return `
      <div class="pl-style-card${hasBlueprint ? ' has-blueprint' : ''}" data-style-idx="${i}" role="button" tabindex="0" aria-pressed="false">
        ${imgHtml}
        <div class="pl-style-body">
          <div class="pl-style-name">${esc(st.blueprint ? st.blueprint.title : st.observedStyle)}</div>
          <div class="pl-style-observed">${esc(st.observedStyle)}</div>
          <div class="pl-style-proof">
            <span class="pl-proof-pill${isStrong ? ' strong' : ''}">${topCopies} copies</span>
            <span class="pl-proof-pill">${st.ads.length} ad${st.ads.length > 1 ? 's' : ''}</span>
            <span class="pl-proof-pill">${[...st.brands].length} brand${[...st.brands].length > 1 ? 's' : ''}</span>
          </div>
          ${hasBlueprint ? '<div class="pl-blueprint-badge">✓ Full style recipe</div>' : ''}
          <button class="pl-style-select-btn" type="button">
            ${hasBlueprint ? 'Use this style →' : 'Select →'}
          </button>
        </div>
      </div>
    `;
  }).join('');

  // Attach click handlers
  document.getElementById('styles-output').querySelectorAll('.pl-style-card').forEach(card => {
    card.addEventListener('click', () => selectStyle(parseInt(card.dataset.styleIdx)));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectStyle(parseInt(card.dataset.styleIdx)); }
    });
  });
}

function selectStyle(idx) {
  STATE.selectedStyle = STATE.winningStyles[idx];
  const st = STATE.selectedStyle;

  // Highlight selected card
  document.querySelectorAll('.pl-style-card').forEach((c, i) => {
    const sel = i === idx;
    c.classList.toggle('selected', sel);
    c.setAttribute('aria-pressed', sel ? 'true' : 'false');
    c.querySelector('.pl-style-select-btn').textContent = sel ? '✓ Selected' : (c.classList.contains('has-blueprint') ? 'Use this style →' : 'Select →');
  });

  // Render selected card
  const bp = st.blueprint;
  const imgHtml = st.poster
    ? `<img class="pl-selected-poster" src="${esc(st.poster)}" alt="">`
    : `<div class="pl-selected-poster-placeholder"><span style="color:rgba(255,255,255,0.3);font-size:13px">${esc(st.observedStyle)}</span></div>`;

  let bpHtml = '';
  if (bp) {
    const fields = ['mood', 'composition', 'rendering', 'lighting', 'typography', 'texture']
      .filter(k => bp[k])
      .map(k => `<dt>${k.charAt(0).toUpperCase() + k.slice(1)}:</dt><dd>${esc(bp[k])}</dd>`)
      .join('');
    bpHtml = `<dl class="pl-selected-blueprint">${fields}</dl>`;
  }

  const sourceAd = st.blueprintAdId
    ? DATA.entries.find(e => e.id === st.blueprintAdId)
    : st.ads[0];
  const sourceUrl = sourceAd ? sourceAd.source : '';

  document.getElementById('selected-style-card').innerHTML = `
    ${imgHtml}
    <div class="pl-selected-info">
      <p class="pl-selected-title">${esc(bp ? bp.title : st.observedStyle)}</p>
      <p class="pl-selected-meta">${esc(st.observedStyle)} · ${st.totalCopies} copies</p>
      ${bpHtml}
      ${sourceUrl ? `<a class="pl-selected-view" href="${esc(sourceUrl)}" target="_blank" rel="noopener">View original ad on Meta ↗</a>` : ''}
    </div>
  `;

  // Pre-fill adaptation form from profile
  const p = STATE.profile;
  document.getElementById('f-product').value = p.sells || '';
  document.getElementById('f-buyer').value = p.audience || '';
  document.getElementById('f-problem').value = '';
  document.getElementById('f-tried').value = '';
  document.getElementById('f-promise').value = '';
  document.getElementById('f-cta').value = 'Shop now';

  // Scroll to and reveal adapt section
  const adaptSection = document.getElementById('step-adapt');
  adaptSection.hidden = false;
  setTimeout(() => adaptSection.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
}

// ── Tool-specific prompt formatters ───────────────────────────────────────
const TOOL_NOTES = {
  midjourney: 'Asset URLs go in --sref (style) or --cref (character). Paste the prompt then append --sref [url] --sw 50.',
  flux: 'Upload logo/visuals as IP-Adapter reference images in your ComfyUI/fal.ai workflow alongside this prompt.',
  runway: 'Paste the prompt into Runway Gen-3. Upload reference images in the Reference Image slot before generating.',
  dalle: 'Upload your logo and key visuals in the same GPT-4o session before sending this prompt.',
  canva: 'Add your logo and colors to Canva Brand Kit first, then paste this prompt into Canva AI image generator.',
  generic: 'Attach your logo and key visual files as reference images in your generation tool before running.',
};

function buildAssetBlock(assets, tool) {
  if (!assets) return '';
  const lines = [];
  const urls = [assets.logo, assets.visual1, assets.visual2].filter(Boolean);
  const colors = (assets.colors || []).filter(Boolean);

  if (tool === 'midjourney') {
    if (urls.length) lines.push('ASSET REFERENCES (append to prompt):
' + urls.map(u => `--sref ${u}`).join(' ') + ' --sw 50');
    if (colors.length) lines.push('Brand palette (describe in prompt): ' + colors.join(', '));
    if (assets.font) lines.push('Typography: ' + assets.font);
  } else if (tool === 'flux') {
    if (urls.length) lines.push('IP-ADAPTER INPUTS (upload in workflow):
' + urls.map((u,i) => `Reference ${i+1}: ${u}`).join('
'));
    if (colors.length) lines.push('Brand palette: ' + colors.join(', '));
    if (assets.font) lines.push('Typography: ' + assets.font);
  } else if (tool === 'runway') {
    if (urls.length) lines.push('REFERENCE IMAGES (upload in Runway before generating):
' + urls.join('
'));
    if (colors.length) lines.push('Brand palette: ' + colors.join(', '));
  } else if (tool === 'dalle') {
    if (urls.length) lines.push('UPLOAD THESE TO GPT-4o SESSION FIRST:
' + urls.join('
'));
    if (colors.length) lines.push('Brand palette: ' + colors.join(', '));
    if (assets.font) lines.push('Typography: ' + assets.font);
  } else if (tool === 'canva') {
    if (urls.length) lines.push('ADD TO CANVA BRAND KIT FIRST:
' + urls.join('
'));
    if (colors.length) lines.push('Brand colors to add to kit: ' + colors.join(', '));
    if (assets.font) lines.push('Brand font: ' + assets.font);
  } else {
    if (urls.length) lines.push('ATTACH AS REFERENCE IMAGES:
' + urls.join('
'));
    if (colors.length) lines.push('Brand palette: ' + colors.join(', '));
    if (assets.font) lines.push('Typography: ' + assets.font);
  }
  return lines.length ? '

── BRAND ASSETS ──
' + lines.join('
') : '';
}

function colorNamesToPrompt(colors) {
  if (!colors || !colors.length) return '';
  return `Use only these brand colors: ${colors.join(', ')}.`;
}

function generatePlan(fields, assets) {
  const st = STATE.selectedStyle;
  const bp = st ? st.blueprint : null;

  const fill = (template, f) => {
    if (!template) return '';
    return template
      .replace(/\{\{product\}\}/gi, f.product || '[your product]')
      .replace(/\{\{buyer\}\}/gi, f.buyer || '[your buyer]')
      .replace(/\{\{problem\}\}/gi, f.problem || '[their problem]')
      .replace(/\{\{tried\}\}/gi, f.tried || '[what they tried]')
      .replace(/\{\{promise\}\}/gi, f.promise || '[your promise]')
      .replace(/\{\{cta\}\}/gi, f.cta || '[your CTA]');
  };

  // Build the image/video generation prompt
  let prompt = '';
  if (bp && bp.prompt) {
    prompt = fill(bp.prompt, fields);
  } else if (bp) {
    // Build prompt from blueprint fields
    const palette = Array.isArray(bp.palette) ? bp.palette.join(', ') : (bp.palette || '');
    prompt = `Create an ORIGINAL visual for ${fields.product || '[your product]'}.

Style: ${bp.title || st.observedStyle}
Mood: ${bp.mood || ''}
Composition: ${bp.composition || ''}
Palette: ${palette}
Rendering: ${bp.rendering || ''}
Lighting: ${bp.lighting || ''}
Typography: ${bp.typography || ''}
${bp.texture ? `Texture: ${bp.texture}` : ''}

Product: ${fields.product}
Buyer: ${fields.buyer}
Problem: ${fields.problem}
Promise: ${fields.promise}
CTA: ${fields.cta}

Do not copy or reference any real brand. Create entirely original characters, settings, and visual elements in this style.`;
  } else {
    prompt = `Create an ORIGINAL visual ad in the "${st.observedStyle}" style for:

Product: ${fields.product}
Buyer: ${fields.buyer}
Problem: ${fields.problem}
What they've tried: ${fields.tried}
Your promise: ${fields.promise}
Call to action: ${fields.cta}

Style reference: ${st.observedStyle}. Do not copy or reference any real brand. Create entirely original characters, settings, and visual elements.`;
  }

  // Inject brand colors into prompt body
  const tool = assets ? assets.tool : 'generic';
  const colorLine = assets && assets.colors && assets.colors.length
    ? ' ' + colorNamesToPrompt(assets.colors) : '';
  if (colorLine) {
    prompt = prompt.trimEnd() + colorLine;
  }
  // Append asset block
  prompt += buildAssetBlock(assets, tool);

  // Build the recipe / build instructions
  const recipeKey = st ? st.styleId : null;
  const recipe = recipeKey && DATA.recipes[recipeKey] ? DATA.recipes[recipeKey] : null;
  let recipeText = '';
  if (recipe && recipe.formula) {
    recipeText = recipe.formula.map((step, i) =>
      `${i + 1}. ${step.label ? step.label + ': ' : ''}${fill(step.text, fields)}`
    ).join('\n');
    if (recipe.why && recipe.why.length) {
      recipeText = 'WHY THIS WORKS\n' + recipe.why.map(w => `· ${w}`).join('\n') + '\n\nBUILD STEPS\n' + recipeText;
    }
  } else {
    recipeText = `BUILD STEPS

1. Hook (0–3s): Open on ${fields.problem || '[their problem]'} — make it visual and immediate.
2. Recognition: Show ${fields.buyer || '[your buyer]'} in a familiar situation.
3. Product entry: Introduce ${fields.product || '[your product]'} as the missing piece.
4. Promise: Deliver your claim — ${fields.promise || '[your promise]'}.
5. CTA: Close with "${fields.cta || 'Shop now'}" against the product.

STYLE NOTES
· Observed style: ${st.observedStyle}
· Total copies in library: ${st.totalCopies} (proof this mechanic works)
· Do not copy any real brand's character, script, claims, or creative.`;
  }

  // Source credit
  const sourceAd = st.blueprintAdId
    ? DATA.entries.find(e => e.id === st.blueprintAdId)
    : st.ads[0];
  const creditBrand = sourceAd ? sourceAd.brand : [...st.brands][0];
  const creditUrl = sourceAd ? sourceAd.source : '';

  return { prompt, recipe: recipeText, creditBrand, creditUrl };
}

function renderDeliver(plan) {
  const creditHtml = plan.creditBrand
    ? `Style reverse-engineered from a <a href="${esc(plan.creditUrl)}" target="_blank" rel="noopener">${esc(plan.creditBrand)} ad on Meta</a>. Never copy their character, script, claims, or creative — only the visual language and structure.`
    : '';

  document.getElementById('deliver-output').innerHTML = `
    <div class="pl-deliver-card">
      <div class="pl-deliver-card-head">
        <h3 class="pl-deliver-card-title">Image / Video Prompt</h3>
        <button class="pl-copy-btn" data-copy="prompt" type="button">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>
          Copy
        </button>
      </div>
      <div class="pl-deliver-card-body">
        <pre id="plan-prompt">${esc(plan.prompt)}</pre>
      </div>
    </div>
    <div class="pl-deliver-card">
      <div class="pl-deliver-card-head">
        <h3 class="pl-deliver-card-title">Build Recipe</h3>
        <button class="pl-copy-btn" data-copy="recipe" type="button">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>
          Copy
        </button>
      </div>
      <div class="pl-deliver-card-body">
        <pre id="plan-recipe">${esc(plan.recipe)}</pre>
      </div>
    </div>
    ${creditHtml ? `<p class="pl-credit-note">${creditHtml}</p>` : ''}
  `;

  // Copy buttons
  document.querySelectorAll('.pl-copy-btn[data-copy]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.copy === 'prompt'
        ? document.getElementById('plan-prompt')
        : document.getElementById('plan-recipe');
      navigator.clipboard.writeText(target.textContent).then(() => {
        btn.classList.add('copied');
        btn.innerHTML = btn.innerHTML.replace('Copy', 'Copied ✓');
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.innerHTML = btn.innerHTML.replace('Copied ✓', 'Copy');
        }, 2000);
      });
    });
  });
}

// ── Event handlers ─────────────────────────────────────────────────────────
function setLoading(msg) {
  document.getElementById('loading-state').hidden = false;
  document.getElementById('loading-msg').textContent = msg;
}

function hideLoading() {
  document.getElementById('loading-state').hidden = true;
}

async function handleBrandSubmit(e) {
  e.preventDefault();
  const brand = document.getElementById('brand-input').value.trim();
  const sells = document.getElementById('sells-input').value.trim();
  if (!brand || !sells) return;

  // Reset
  document.getElementById('pipeline-results').hidden = false;
  document.getElementById('step-adapt').hidden = true;
  document.getElementById('step-deliver').hidden = true;
  document.querySelectorAll('.pl-style-card').forEach(c => c.classList.remove('selected'));

  setLoading('Analysing your brand…');

  await new Promise(r => setTimeout(r, 400));

  const profile = inferBrandProfile(brand, sells);
  STATE.profile = profile;
  renderProfile(profile);

  document.getElementById('loading-msg').textContent = 'Finding similar brands…';
  await new Promise(r => setTimeout(r, 300));

  const matched = matchCompetitors(profile);
  STATE.matchedBrands = matched;
  renderCompetitors(matched, profile);

  document.getElementById('loading-msg').textContent = 'Surfacing winning styles…';
  await new Promise(r => setTimeout(r, 300));

  const styles = findWinningStyles(matched);
  STATE.winningStyles = styles;
  renderStyles(styles);

  hideLoading();

  document.getElementById('pipeline-results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleAdaptSubmit(e) {
  e.preventDefault();
  const fields = {
    product: document.getElementById('f-product').value.trim(),
    buyer: document.getElementById('f-buyer').value.trim(),
    problem: document.getElementById('f-problem').value.trim(),
    tried: document.getElementById('f-tried').value.trim(),
    promise: document.getElementById('f-promise').value.trim(),
    cta: document.getElementById('f-cta').value.trim(),
  };

  // Collect assets
  const colorHexes = [...document.querySelectorAll('.pl-color-hex')]
    .map(i => i.value.trim())
    .filter(v => v && v !== '#ffffff');
  const assets = {
    logo: document.getElementById('f-logo').value.trim(),
    visual1: document.getElementById('f-visual1').value.trim(),
    visual2: document.getElementById('f-visual2').value.trim(),
    colors: colorHexes,
    font: document.getElementById('f-font').value.trim(),
    tool: document.getElementById('f-tool').value,
  };

  const plan = generatePlan(fields, assets);
  renderDeliver(plan);

  const deliverSection = document.getElementById('step-deliver');
  deliverSection.hidden = false;
  setTimeout(() => deliverSection.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
}

function handleRestart() {
  STATE = { profile: null, matchedBrands: [], winningStyles: [], selectedStyle: null };
  document.getElementById('pipeline-results').hidden = true;
  document.getElementById('brand-form').reset();
  document.getElementById('step-input').scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.getElementById('brand-input').focus();
}

// ── Init ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  try {
    await loadData();
  } catch (err) {
    console.error('Failed to load data', err);
  }

  document.getElementById('brand-form').addEventListener('submit', handleBrandSubmit);
  document.getElementById('adapt-form').addEventListener('submit', handleAdaptSubmit);
  document.getElementById('restart-btn').addEventListener('click', handleRestart);

  // Sync color picker ↔ hex input
  document.querySelectorAll('.pl-swatch-slot').forEach(slot => {
    const picker = slot.querySelector('.pl-color-pick');
    const hex = slot.querySelector('.pl-color-hex');
    picker.addEventListener('input', () => {
      hex.value = picker.value;
      slot.classList.remove('empty');
    });
    hex.addEventListener('input', () => {
      const v = hex.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(v)) {
        picker.value = v;
        slot.classList.remove('empty');
      }
      if (!v) slot.classList.add('empty');
    });
  });

  // Tool selector note
  const toolSelect = document.getElementById('f-tool');
  const toolNote = document.getElementById('tool-note');
  function updateToolNote() {
    toolNote.textContent = TOOL_NOTES[toolSelect.value] || '';
  }
  toolSelect.addEventListener('change', updateToolNote);
  updateToolNote();
});
