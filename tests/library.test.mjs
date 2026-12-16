import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import vm from 'node:vm';
import path from 'node:path';
import {readFile,stat,mkdir} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {chromium} from 'playwright';
const root=path.resolve(import.meta.dirname,'..');
const seed=JSON.parse(await readFile(path.join(root,'data/ads.json'),'utf8'));
// Synthetic eligibility fixtures exercise existing UI only; none asserts real AI provenance.
const fixtureSeed={...seed,entries:seed.entries.map(a=>({...a,publication:{...a.publication,status:a.publication.previousStatus||a.publication.status},visualReview:{status:'approved',category:'cartoon',realisticPeople:false,reviewedAt:'2026-12-14',notes:'Synthetic UI fixture; not an actual visual classification.',scope:'Synthetic UI test'}}))};
const publicEntries=fixtureSeed.entries.filter(a=>a.publication?.status==='published'&&a.contentType!=='influencer-led');
const recipes=JSON.parse(await readFile(path.join(root,'data/recipes.json'),'utf8'));
let browser,server,base=process.env.SITE_URL;
const errors=[];
before(async()=>{
 if(!base){server=http.createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname;const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));if(!file.startsWith(root+path.sep)||pathname.includes('/.git'))return res.writeHead(403).end();const info=await stat(file);const ext=path.extname(file),mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4'}[ext]||'application/octet-stream';res.setHeader('Content-Type',mime);res.setHeader('Accept-Ranges','bytes');const range=req.headers.range?.match(/bytes=(\d+)-(\d*)/);if(range){const start=Number(range[1]),end=Math.min(Number(range[2]||info.size-1),info.size-1);res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${info.size}`,'Content-Length':end-start+1});createReadStream(file,{start,end}).pipe(res);}else{res.setHeader('Content-Length',info.size);createReadStream(file).pipe(res);}}catch{res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port+'/';}
 if(!base.endsWith('/'))base+='/';browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'});
});
after(async()=>{await browser?.close();if(server)await new Promise(r=>server.close(r));});
async function page(options={}){const {actualCatalog=false,...browserOptions}=options;const context=await browser.newContext({viewport:{width:1440,height:1000},...browserOptions});await context.addInitScript(()=>{window.__copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__copied=text;}}});});const p=await context.newPage();if(!actualCatalog){await p.route('**/data/ads.json?*',route=>route.fulfill({json:fixtureSeed}));await p.route('**/data/style-blueprints.json?*',route=>route.fulfill({json:{}}));}p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));return {p,context};}
const gallery=async p=>{await p.goto(base+'formula.html');await p.locator('.gallery-card').first().waitFor();};
const slug=style=>seed.entries.find(a=>a.styleId===style).slug;

test('dated sources retain the Larine archive and add credited references with valid local media',async()=>{
 assert.ok(seed.entries.length>25);assert.ok(Object.keys(recipes).length>=12);assert.equal(new Set(seed.entries.map(a=>a.id)).size,seed.entries.length);
 const counts={};for(const a of seed.entries){if(a.brand==='Larine')counts[a.styleId]=(counts[a.styleId]||0)+1;assert.ok(a.brand&&a.page&&a.source.startsWith('https://www.facebook.com/ads/library/?id='));assert.ok(['2026-12-12','2026-12-14','2026-12-16'].includes(a.readDate));assert.ok(recipes[a.styleId]);if(a.media.src){assert.ok((await stat(path.join(root,a.media.src))).size>100);assert.ok(a.media.width&&a.media.height);}}
 assert.deepEqual(counts,{'creator-selfie':3,'3d-animation':6,'product-shot':1,'singing-cartoon':3,'meme-pov':2,stunt:2,'drama-scene':1,'offer-graphic':1,'before-after':1,'confession-story':5});
 for(const [id,r] of Object.entries(recipes)){assert.ok(r.why.length>=2&&r.formula.length>=3&&r.steps.length>=4&&r.estimate.text&&r.guardrails.length);for(const s of r.steps)assert.ok(s.tool&&s.instruction&&s.good);assert.doesNotMatch(JSON.stringify(r),/lorem ipsum|Not recorded/);if(['singing-cartoon','confession-story','3d-animation'].includes(id))assert.ok(r.steps.length>=7&&r.steps.filter(s=>s.prompt).length>=6);}
});

test('reference wall opens first without filters, shows every published ad and retains pause controls',async()=>{
 const {p,context}=await page();try{
  await gallery(p);
  assert.equal(await p.locator('.gallery-card').count(),publicEntries.length);
  assert.equal(await p.locator('.submit-tile').count(),1);
  assert.equal(await p.locator('.wall-column').count(),4);
  assert.equal(await p.locator('.intro,.guide-shelf,.discovery,[data-filter],#sort,#start-customize').count(),0);
  assert.equal(await p.locator('main > :first-child').getAttribute('class'),'wall-heading');
  assert.ok((await p.locator('.gallery').boundingBox()).y<300,'wall begins near the top');
  assert.equal(await p.getByRole('heading',{level:1}).innerText(),'Cartoons, animation & demos.');
  await p.waitForFunction(()=>{const vs=[...document.querySelectorAll('.gallery video')].filter(v=>{const r=v.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;});return vs.length>=1&&vs.every(v=>!v.paused&&v.muted&&v.loop&&!v.controls);});
  await p.locator('#pause-previews').click();
  assert.equal(await p.locator('#pause-previews').getAttribute('aria-pressed'),'true');
  assert.equal(await p.locator('.gallery video').evaluateAll(vs=>vs.every(v=>v.paused)),true);
  await p.reload();await p.locator('.gallery-card').first().waitFor();
  assert.equal(await p.locator('#pause-previews').getAttribute('aria-pressed'),'true');
  await p.goto(base+'formula.html?style=confession-story&format=Video&angle=obsolete&sort=newest');
  await p.locator('.gallery-card').first().waitFor();
  assert.equal(await p.locator('.gallery-card').count(),publicEntries.length,'old filter links cannot silently hide ads');
  assert.equal(await p.locator('.gallery-card').first().getAttribute('data-ad'),publicEntries.filter(a=>a.brand===publicEntries[0].brand).sort((a,b)=>(b.copies??0)-(a.copies??0)||a.start.localeCompare(b.start))[0].slug);
 }finally{await context.close();}
});

test('detail deep links, playback controls, focus trap, recipes, credit copies and prev/next work',async()=>{
 const {p,context}=await page();try{await p.addInitScript(()=>{Date.now=()=>Date.parse('2026-12-10T12:00:00Z');});await p.goto(base+'formula.html?ad='+slug('singing-cartoon'));const dialog=p.locator('#detail');await p.locator('.style-heading').waitFor();assert.equal(await dialog.evaluate(d=>d.open),true);assert.equal(await p.locator('.recipe-step').count(),8);assert.ok(await p.locator('.source-note').count());assert.ok((await p.locator('.evidence-strip').innerText()).includes('1 day since start'));assert.ok(!(await p.locator('.evidence-strip').innerText()).includes('1 days'));
 for(let i=0;i<25;i++){await p.keyboard.press('Tab');assert.equal(await dialog.evaluate(d=>d.contains(document.activeElement)),true);}
 const v=p.locator('#detail-video');await p.waitForFunction(()=>document.querySelector('#detail-video').currentTime>0);await p.getByRole('button',{name:'Pause ad',exact:true}).click();assert.equal(await v.evaluate(v=>v.paused),true);await p.getByRole('button',{name:'Unmute ad',exact:true}).click();assert.equal(await v.evaluate(v=>v.muted),false);await p.locator('#detail-seek').fill('2');assert.ok(await v.evaluate(v=>Math.abs(v.currentTime-2)<.5));
 const prompt=p.locator('[data-copy-prompt]').first();await prompt.click();await prompt.filter({hasText:'Copied'}).waitFor();let text=await p.evaluate(()=>window.__copied);assert.match(text,/Credit: Larine/);assert.match(text,/Original ad: https:\/\/www.facebook.com/);assert.match(text,/Persona|ORIGINAL/);
 await p.locator('[data-copy-recipe]').click();text=await p.evaluate(()=>window.__copied);assert.match(text,/BUILD YOURS/);assert.match(text,/Suno/);assert.match(text,/Hedra/);assert.match(text,/Kling/);assert.match(text,/GUARDRAILS/);
 const before=p.url();await p.getByRole('button',{name:'Next ad style',exact:true}).click();assert.notEqual(p.url(),before);await p.getByRole('button',{name:'Previous ad style',exact:true}).click();assert.equal(p.url(),before);await p.keyboard.press('Escape');assert.equal(await dialog.evaluate(d=>d.open),false);assert.ok(!new URL(p.url()).searchParams.has('ad'));
 await p.goto(base+'formula.html?ad='+slug('confession-story'));await p.locator('.style-heading').waitFor();assert.match(await p.locator('.detail-sidebar').innerText(),/Confession story/);assert.match(await p.locator('.detail-sidebar').innerText(),/consent|real|honest/);await p.keyboard.press('Escape');
 await p.goto(base+'formula.html?ad='+slug('3d-animation'));await p.locator('.style-heading').waitFor();assert.equal(await p.locator('.recipe-step').count(),8);
 await p.keyboard.press('Escape');await p.locator('[data-submit]').first().click();assert.match(await p.locator('#submit-dialog').innerText(),/Demo: nothing is sent or stored yet/);await p.keyboard.press('Escape');
 }finally{await context.close();}
});

test('customization highlights safe live substitutions; every copy and export carries source credit',async()=>{
 const {p,context}=await page();try{await p.goto(base+'customize.html?ad='+slug('singing-cartoon'));await p.locator('#field-product').waitFor();const values={product:'Orbit travel mug',buyer:'Commuters',problem:'Coffee gets cold on the train',tried:'Disposable paper cups',promise:'A warm drink for the journey',cta:'Choose your mug'};for(const [k,v] of Object.entries(values))await p.locator('#field-'+k).fill(v);assert.ok(await p.locator('#recipe-output mark').count()>20);const output=await p.locator('#recipe-output').innerText();for(const v of Object.values(values))assert.ok(output.includes(v));assert.match(output,/Suno/);assert.match(output,/Hedra/);assert.match(output,/Kling/);assert.match(output,/Ran by/);
 await p.locator('#copy-custom').click();await p.locator('#copy-custom').filter({hasText:'Copied'}).waitFor();const text=await p.evaluate(()=>window.__copied);assert.match(text,/Orbit travel mug/);assert.match(text,/Original ad:/);assert.match(text,/Credit: Larine/);assert.ok(!text.includes('{{product}}'));
 const downloadPromise=p.waitForEvent('download');await p.locator('#export-recipe').click();const download=await downloadPromise;const content=await readFile(await download.path(),'utf8');assert.match(content,/Credit: Larine/);assert.match(content,/Orbit travel mug/);assert.match(download.suggestedFilename(),/singing-cartoon/);
 await p.locator('#field-product').fill('<img src=x onerror="alert(1)">');assert.equal(await p.locator('#recipe-output img').count(),0);assert.ok((await p.locator('#recipe-output').innerText()).includes('<img src=x'));assert.match(await p.locator('#recipe-output').innerText(),/Untested/);
 }finally{await context.close();}
});

test('responsive layouts fit phones and tablets; reduced motion never auto-plays gallery or detail',async()=>{
 const {p,context}=await page({reducedMotion:'reduce',viewport:{width:390,height:844}});try{await gallery(p);assert.equal(await p.locator('.wall-column').count(),1);assert.equal(await p.locator('.gallery video').evaluateAll(vs=>vs.every(v=>v.paused)),true);assert.equal(await p.locator('#pause-previews').getAttribute('aria-pressed'),'true');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await p.locator('.gallery-card').first().click();await p.locator('.style-heading').waitFor();assert.equal(await p.locator('#detail-video').evaluate(v=>v.paused),true);assert.equal(await p.locator('#detail').evaluate(d=>d.scrollWidth>d.clientWidth),false);await p.keyboard.press('Escape');
 await p.setViewportSize({width:768,height:1024});await p.waitForFunction(()=>document.querySelectorAll('.wall-column').length===2);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await p.setViewportSize({width:320,height:800});await p.waitForFunction(()=>document.querySelectorAll('.wall-column').length===1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await p.goto(base+'customize.html?ad='+slug('singing-cartoon'));await p.locator('#field-product').waitFor();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);const form=await p.locator('#custom-form').boundingBox(),output=await p.locator('.custom-output').boundingBox();assert.ok(output.y>form.y+form.height);
 assert.deepEqual(errors,[]);
 }finally{await context.close();}
});

test('gallery keeps real thumbnails visible when video loading and autoplay are blocked',async()=>{
 const {p,context}=await page();try{
  await p.addInitScript(()=>{HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('Autoplay blocked','NotAllowedError'));};});
  await p.route('**/videos/*.mp4',route=>route.abort());
  await gallery(p);
  const tiles=p.locator('.tile-video');assert.equal(await tiles.count(),publicEntries.filter(a=>a.format==='Video'&&a.media.src).length);
  for(let i=0;i<await tiles.count();i++){
   const tile=tiles.nth(i);await tile.scrollIntoViewIfNeeded();
   const image=tile.locator('.tile-poster');await image.evaluate(img=>img.complete&&img.naturalWidth>0?Promise.resolve():new Promise((resolve,reject)=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true});}));
   assert.equal(await image.evaluate(img=>img.complete&&img.naturalWidth>0),true);
   assert.equal(await tile.locator('video').evaluate(v=>getComputedStyle(v).opacity),'0');
   assert.ok((await tile.boundingBox()).height>100);
  }
  assert.equal(await p.locator('#detail').evaluate(d=>d.open),false);
 }finally{await context.close();}
});


test('publication excludes influencer-led entries from gallery and direct customization links while permitting app walkthroughs',async()=>{
 const source=await readFile(path.join(root,'assets/app.js'),'utf8');
 const fn=source.match(/function isPublicEntry\(ad\)\{[^\n]+\}/)[0];
 const allowed=vm.runInNewContext(fn+';isPublicEntry');
 const review=fixtureSeed.entries[0].visualReview;
 const ad={publication:{status:'published'},contentType:'app-walkthrough',aiProvenance:{status:'unverified',sources:[]}};
 assert.equal(allowed(ad),false);assert.equal(allowed({...ad,visualReview:{...review,category:'product-demo'}}),true);
 assert.equal(allowed({...ad,visualReview:{...review,category:'cartoon'}}),true);
 for(const change of [{realisticPeople:true},{realisticPeople:null},{status:'pending'},{category:'photographic-scene'},{notes:''}])assert.equal(allowed({...ad,visualReview:{...review,...change}}),false);
 assert.equal(allowed({...ad,aiProvenance:{status:'verified',sources:[]},visualReview:{...review,realisticPeople:true}}),false);
 assert.equal(allowed({...ad,contentType:'influencer-led',visualReview:review}),false);
 assert.equal(allowed({publication:{status:'published'},contentType:'influencer-led'}),false);
 assert.equal(allowed({publication:{status:'draft'},contentType:'app-walkthrough'}),false);
 assert.equal(allowed({contentType:'app-walkthrough'}),false);
 assert.equal(publicEntries.filter(a=>a.brand==='Larine').length,22);assert.ok(publicEntries.length>22);
 const hidden=seed.entries.filter(a=>a.contentType==='influencer-led');assert.equal(hidden.length,3);
 const {p,context}=await page();try{
  await gallery(p);assert.equal(await p.locator('.gallery-card').count(),publicEntries.length);assert.equal(await p.locator('#intro-stats').count(),0);
  assert.equal(await p.locator('[data-filter="style"][data-value="creator-selfie"]').count(),0);
  for(const a of hidden){
   assert.equal(await p.locator('[data-ad="'+a.slug+'"]').count(),0);
   await p.goto(base+'formula.html?ad='+a.slug);await p.locator('.gallery-card').first().waitFor();assert.equal(await p.locator('#detail').evaluate(d=>d.open),false);
   await p.goto(base+'customize.html?ad='+a.slug);await p.getByRole('heading',{name:'This guide isn’t in the collection.'}).waitFor();assert.equal(await p.locator('#custom-form').count(),0);
  }
 }finally{await context.close();}
});


test('reference cards open production guides with real handoffs and honest evidence',async()=>{
 const {p,context}=await page({reducedMotion:'reduce'});try{
 await gallery(p);assert.equal(await p.locator('.lead-guide').count(),0);
 assert.equal(await p.locator('.gallery video').evaluateAll(vs=>vs.every(v=>!v.getAttribute('src'))),true);
 await p.locator('.gallery-card[data-ad="'+slug('singing-cartoon')+'"]').click();
 assert.match(await p.locator('.guide-title-row').innerText(),/not production-tested/);
 const before=await p.locator('.preparation').boundingBox(),step=await p.locator('.recipe-step').first().boundingBox();assert.ok(before.y<step.y);
 assert.equal(await p.locator('.recipe-step .step-input').count(),8);assert.equal(await p.locator('.recipe-step .handoff').count(),8);
 await p.locator('[data-copy-recipe]').click();const copied=await p.evaluate(()=>window.__copied);assert.match(copied,/BEFORE YOU START/);assert.match(copied,/Inputs:/);assert.match(copied,/Expected output:/);assert.match(copied,/TROUBLESHOOTING/);assert.match(copied,/Credit: Larine/);
 await p.setViewportSize({width:390,height:844});await p.locator('.detail-sidebar').evaluate(n=>n.scrollTop=0);await p.locator('#detail').evaluate(n=>n.scrollTop=0);
 const route=p.url();await p.getByRole('link',{name:'View reference',exact:true}).click();await p.waitForFunction(()=>document.querySelector('#guide-reference').getBoundingClientRect().top<innerHeight);assert.equal(p.url(),route);
 assert.equal(await p.locator('#detail').evaluate(n=>n.scrollWidth>n.clientWidth),false);
 assert.equal(recipes['offer-graphic'].shotPlan.length,3);assert.match(recipes['offer-graphic'].shotPlan[2].text,/still/);
 assert.notDeepEqual(recipes['offer-graphic'].shotPlan,recipes['meme-pov'].shotPlan);
 for(const a of publicEntries)for(const s of recipes[a.styleId].steps)assert.ok(s.inputs&&s.output&&s.handoff);
 }finally{await context.close();}
});

test('recommendation evidence stays scoped to documentation until real test records exist',async()=>{
 const catalog=JSON.parse(await readFile(path.join(root,'data/tool-evidence.json'),'utf8'));
 assert.deepEqual(catalog.levels.map(x=>x.id),['documented','tested','production']);
 for(const t of Object.values(catalog.tools)){assert.ok(t.capability&&t.fit&&t.limitation&&t.documentationReviewed);assert.ok(t.sources.length);for(const source of t.sources)assert.ok(source.title&&source.url.startsWith('https://'));assert.equal(t.test,null);}
 for(const r of Object.values(recipes)){assert.equal(r.productionTest,null);assert.ok(r.stylePriorities.length);for(const s of r.steps){assert.ok(Array.isArray(s.toolRefs));for(const id of s.toolRefs)assert.ok(catalog.tools[id]);}}
 const source=await readFile(path.join(root,'assets/app.js'),'utf8');
 const fn=source.match(/function toolLevel\(t,styleId=current\?\.styleId\)\{[^\n]+\}/)[0];
 const level=vm.runInNewContext('const current={styleId:"singing-cartoon"};'+fn+';toolLevel');
 assert.equal(level(catalog.tools.suno),'documented');assert.equal(level(catalog.tools['hedra-character-3']),'suggested');
 // Synthetic records exercise the gate; these are not provider/output tests.
 const fixture={...catalog.tools.suno,test:{date:'2026-12-13',model:'fixture-model',styleId:'singing-cartoon',method:'Synthetic gate test',resultUrl:'https://example.test/result'}};
 assert.equal(level(fixture),'tested');assert.equal(level(fixture,'3d-animation'),'documented');
 assert.equal(level({...fixture,test:{date:'2026-12-13'}}),'documented');
 const productionFn=source.match(/function guideProductionTest\(r\)\{[^\n]+\}/)[0];const production=vm.runInNewContext(productionFn+';guideProductionTest');
 assert.equal(production({productionTest:null}),false);assert.equal(production({productionTest:{date:'2026-12-13',resultUrl:'https://example.test/ad'}}),false);
 assert.equal(production({productionTest:{date:'2026-12-13',resultUrl:'https://example.test/ad',tools:['fixture-model'],costUsd:1,handsOnMinutes:2,lessons:'Synthetic gate check'}}),true);
 const {p,context}=await page({reducedMotion:'reduce'});try{
 await gallery(p);assert.equal(await p.locator('.home-evidence').count(),0);
 await p.locator('.gallery-card[data-ad="'+slug('singing-cartoon')+'"]').click();await p.locator('#guide-tool-evidence summary').first().click();
 assert.ok(await p.locator('#guide-tool-evidence [data-evidence-level="documented"]').count());assert.equal(await p.locator('#detail [data-evidence-level="tested"]').count(),0);
 const hedra=p.locator('#guide-tool-evidence .tool-evidence-card').filter({has:p.getByRole('heading',{name:'Hedra Character-3',exact:true})});assert.match(await hedra.innerText(),/Suggested · verify first/);assert.match(await hedra.innerText(),/availability remain unverified/);
 await p.locator('[data-copy-recipe]').click();let text=await p.evaluate(()=>window.__copied);assert.match(text,/TOOL SELECTION & EVIDENCE/);assert.match(text,/No style-specific output test recorded/);assert.match(text,/https:\/\/suno.com\/tools\/song-maker/);assert.match(text,/Credit: Larine/);
 await p.locator('[data-copy-prompt]').first().click();text=await p.evaluate(()=>window.__copied);assert.match(text,/not part of the generation prompt/);assert.match(text,/Documentation reviewed:/);assert.match(text,/Credit: Larine/);
 await p.setViewportSize({width:320,height:800});assert.equal(await p.locator('#detail').evaluate(n=>n.scrollWidth>n.clientWidth),false);
 }finally{await context.close();}
});

test('style case study shows the original and all three real samples with credited prompts and downloads',async()=>{
 const promptData=JSON.parse(await readFile(path.join(root,'reports/style-pilot-01/prompts.json'),'utf8'));
 const {p,context}=await page({viewport:{width:1440,height:1000}});try{
 await p.goto(base+'case-study.html');await p.locator('[data-prompt="baseline"]').filter({hasText:'Create an ORIGINAL'}).waitFor({state:'attached'});
 assert.equal(await p.locator('.case-result').count(),3);assert.ok((await p.locator('#original').boundingBox()).y<(await p.locator('#generic').boundingBox()).y);
 for(const image of await p.locator('.original-frame,.case-result img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(img=>img.complete&&img.naturalWidth>0?Promise.resolve():new Promise((resolve,reject)=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true});}));assert.ok(await image.evaluate(img=>img.naturalWidth>0));}
 for(const key of ['baseline','styleLocked','styleDescriptionOnly','motionTest']){const detail=p.locator('.case-prompt').filter({has:p.locator('[data-prompt="'+key+'"]')});await detail.locator('summary').click();await detail.locator('button').click();const copied=await p.evaluate(()=>window.__copied);assert.match(copied,/REFERENCE CREDIT/);assert.match(copied,/Larine/);assert.match(copied,/Original ad:/);assert.ok(copied.startsWith(promptData[key]));}
 const motion=p.locator('#motion-video');await motion.scrollIntoViewIfNeeded();await motion.evaluate(v=>{v.load();return new Promise((resolve,reject)=>{v.addEventListener('loadedmetadata',resolve,{once:true});v.addEventListener('error',reject,{once:true});});});assert.ok(await motion.evaluate(v=>v.duration>5&&v.duration<5.2&&v.videoWidth===784&&v.videoHeight===1176&&!v.autoplay));await motion.evaluate(v=>v.play());await p.waitForFunction(()=>document.querySelector('#motion-video').currentTime>.2);await motion.evaluate(v=>v.pause());assert.match(await p.locator('#motion-test').innerText(),/30 bonus credits/);
 assert.match(await p.locator('#findings').innerText(),/Not a proven ad workflow/);assert.equal(await p.locator('.source-video video').evaluate(v=>v.autoplay),false);
 assert.ok((await p.locator('.case-download a[download]').first().getAttribute('href')).endsWith('.zip'));
 for(const width of [390,320]){await p.setViewportSize({width,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 }finally{await context.close();}
});


test('expanded references expose honest strategy notes, omit unknown copy counts and preserve copied attribution',async()=>{
 const added=publicEntries.filter(a=>a.strategy);assert.ok(added.length>=50);assert.ok(new Set(added.map(a=>a.brand)).size>=15);
 for(const a of added){assert.ok(['Image','Video'].includes(a.format));assert.ok(['2026-12-14','2026-12-16'].includes(a.readDate));assert.equal(a.evidence.winningVerified,false);assert.equal(a.evidence.performanceVerified,false);assert.ok(a.strategy.audience&&a.strategy.problem&&a.strategy.offer&&a.strategy.hook&&a.strategy.proofShown&&a.strategy.adaptation);assert.ok(a.copies===null||Number.isInteger(a.copies));assert.ok(a.start<=a.readDate);assert.ok((await stat(path.join(root,a.media.poster))).size>100);}
 const unknown=added.find(a=>a.copies===null);const {p,context}=await page({reducedMotion:'reduce'});try{
 await gallery(p);await p.locator('.gallery img').evaluateAll(imgs=>{for(const img of imgs)img.loading='eager';});await p.waitForFunction(()=>[...document.querySelectorAll('.gallery img')].every(img=>img.complete&&img.naturalWidth>0));await p.goto(base+'formula.html?ad='+unknown.slug);await p.locator('.strategy-notes').waitFor();assert.match(await p.locator('.strategy-notes').innerText(),/HOW THIS AD SELLS/);assert.match(await p.locator('.evidence-strip').innerText(),/Sales, spend and profitability are not verified/);assert.doesNotMatch(await p.locator('.metadata').innerText(),/null|undefined/);assert.equal(await p.locator('.metadata th').filter({hasText:/^Copies$/}).count(),0);
 await p.locator('[data-copy-recipe]').click();const text=await p.evaluate(()=>window.__copied);assert.match(text,/STRATEGY NOTES/);assert.ok(text.includes(unknown.strategy.hook));assert.ok(text.includes('Credit: '+unknown.brand));assert.ok(text.includes(unknown.source));
 for(const width of [1440,390]){await p.setViewportSize({width,height:900});assert.equal(await p.locator('#detail').evaluate(d=>d.scrollWidth>d.clientWidth),false);}
 }finally{await context.close();}
});


test('actual catalog restores cartoons and demos while excluding realistic people on every route',async()=>{
 assert.equal(seed.eligibilityPolicy.realisticPeopleAllowed,false);assert.equal(seed.eligibilityPolicy.productionDisclosureRequired,false);
 const actual=seed.entries.filter(a=>a.publication.status==='published');assert.equal(actual.length,116);assert.equal(actual.filter(a=>a.format==='Video').length,6);
 for(const a of actual){assert.equal(a.visualReview.status,'approved');assert.equal(a.visualReview.realisticPeople,false);assert.ok(a.visualReview.notes&&a.visualReview.scope&&a.visualReview.reviewedAt);}
 const {p,context}=await page({actualCatalog:true,reducedMotion:'reduce'});try{
 await gallery(p);assert.equal(await p.locator('.gallery-card').count(),actual.length);assert.ok(await p.locator('.gallery video').count());
 const cartoon=actual.find(a=>a.styleId==='singing-cartoon');await p.goto(base+'formula.html?ad='+cartoon.slug);await p.locator('.style-heading').waitFor();assert.match(await p.locator('.reference-credit').innerText(),/Visual selection: cartoon/);assert.equal(await p.locator('.ai-provenance').count(),0);
 for(const id of ['1081410214526765','1803771877493488','1478837617638170','29899745329711713','1102948972241397']){
 const a=seed.entries.find(a=>a.id===id);assert.notEqual(a.publication.status,'published');
 await p.goto(base+'formula.html?ad='+a.slug);await p.locator('.gallery-card').first().waitFor();assert.equal(await p.locator('#detail').evaluate(d=>d.open),false);assert.equal(await p.locator('[data-ad="'+a.slug+'"]').count(),0);
 await p.goto(base+'customize.html?ad='+a.slug);await p.getByRole('heading',{name:'This guide isn’t in the collection.'}).waitFor();assert.equal(await p.locator('#custom-form').count(),0);
 }
 await p.goto(base+'index.html');await p.locator('.gallery-card').first().waitFor();await p.locator('[data-submit]').first().click();assert.equal(await p.getByLabel('AI-generation evidence link').count(),0);assert.match(await p.locator('#submit-dialog').innerText(),/Creator or tool disclosure is optional/);
 await p.keyboard.press('Escape');await p.setViewportSize({width:390,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 }finally{await context.close();}
});


test('every public reference has its own style guide and new entries keep style ahead of messaging',async()=>{
 const blueprints=JSON.parse(await readFile(path.join(root,'data/style-blueprints.json'),'utf8'));
 const actual=seed.entries.filter(a=>a.publication.status==='published');const added=actual.filter(a=>a.collectionBatch==='style-expansion-2');
 assert.equal(added.length,31);assert.equal(new Set(added.map(a=>a.brand)).size,9);
 for(const a of actual){const b=blueprints[a.id];assert.ok(b,a.id+' has style guide');for(const k of ['title','mood','composition','rendering','lighting','typography','texture','prompt'])assert.ok(typeof b[k]==='string'&&b[k].trim(),a.id+' '+k);assert.ok(b.palette.length>=2&&b.steps.length>=4&&b.checks.length>=3);assert.ok(!b.checks.some(x=>x.includes('{{')));assert.doesNotMatch(JSON.stringify(b),/lorem ipsum|Not recorded/i);}
 const a=added.find(a=>a.brand==='Headspace');const b=blueprints[a.id];const {p,context}=await page({actualCatalog:true,reducedMotion:'reduce'});try{
 await gallery(p);assert.equal(await p.locator('.gallery-card').count(),actual.length);await p.locator('.gallery img').evaluateAll(imgs=>{for(const img of imgs)img.loading='eager';});await p.waitForFunction(()=>[...document.querySelectorAll('.gallery img')].every(img=>img.complete&&img.naturalWidth>0));
 const tile=p.locator('[data-ad="'+a.slug+'"]');assert.equal(await tile.locator('.style-badge').innerText(),b.title);await tile.click();await p.locator('.style-blueprint').waitFor();assert.equal(await p.locator('.style-heading').innerText(),b.title);assert.equal(await p.locator('.style-specs dd').count(),6);assert.equal(await p.locator('.production-toolbox').evaluate(d=>d.open),false);assert.equal(await p.locator('.style-build-steps li').count(),4);
 await p.locator('[data-copy-style]').click();let text=await p.evaluate(()=>window.__copied);assert.ok(text.startsWith(b.prompt));assert.ok(text.includes('Credit: '+a.brand)&&text.includes(a.source));assert.match(text,/not part of the generation prompt/);
 await p.locator('[data-copy-recipe]').click();text=await p.evaluate(()=>window.__copied);assert.match(text,/STYLE TO PRESERVE/);assert.match(text,/BUILD YOUR VERSION\n1\./);assert.ok(text.includes(b.composition));assert.ok(text.includes(a.source));assert.ok(!text.includes('{{product}}'));
 for(const width of [1440,390,320]){await p.setViewportSize({width,height:900});assert.equal(await p.locator('#detail').evaluate(d=>d.scrollWidth>d.clientWidth),false);}
 await p.keyboard.press('Escape');await p.goto(base+'customize.html?ad='+a.slug);await p.locator('#field-product').waitFor();const before=await p.locator('.original-formula').innerText();await p.locator('#field-product').fill('RainTrail hiking socks');await p.locator('#field-promise').fill('Comfort for your next walk');await p.locator('#field-cta').fill('Choose your pair');assert.equal(await p.locator('.original-formula').innerText(),before);assert.ok(await p.locator('#recipe-output mark').count());assert.match(await p.locator('#recipe-output').innerText(),/RainTrail hiking socks/);await p.locator('#copy-custom').click();text=await p.evaluate(()=>window.__copied);assert.match(text,/RainTrail hiking socks/);assert.ok(text.includes(b.composition)&&text.includes(a.source));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 }finally{await context.close();}
});
