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
const publicEntries=seed.entries.filter(a=>a.publication?.status==='published'&&a.contentType!=='influencer-led');
const recipes=JSON.parse(await readFile(path.join(root,'data/recipes.json'),'utf8'));
let browser,server,base=process.env.SITE_URL;
const errors=[];
before(async()=>{
 if(!base){server=http.createServer(async(req,res)=>{try{const pathname=new URL(req.url,'http://localhost').pathname;const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));if(!file.startsWith(root+path.sep)||pathname.includes('/.git'))return res.writeHead(403).end();const info=await stat(file);const ext=path.extname(file),mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4'}[ext]||'application/octet-stream';res.setHeader('Content-Type',mime);res.setHeader('Accept-Ranges','bytes');const range=req.headers.range?.match(/bytes=(\d+)-(\d*)/);if(range){const start=Number(range[1]),end=Math.min(Number(range[2]||info.size-1),info.size-1);res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${info.size}`,'Content-Length':end-start+1});createReadStream(file,{start,end}).pipe(res);}else{res.setHeader('Content-Length',info.size);createReadStream(file).pipe(res);}}catch{res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port+'/';}
 if(!base.endsWith('/'))base+='/';browser=await chromium.launch({headless:true,channel:process.env.PLAYWRIGHT_CHANNEL||'chrome'});
});
after(async()=>{await browser?.close();if(server)await new Promise(r=>server.close(r));});
async function page(options={}){const context=await browser.newContext({viewport:{width:1440,height:1000},...options});await context.addInitScript(()=>{window.__copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__copied=text;}}});});const p=await context.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));return {p,context};}
const gallery=async p=>{await p.goto(base+'formula.html');await p.locator('.gallery-card').first().waitFor();};
const slug=style=>seed.entries.find(a=>a.styleId===style).slug;

test('all 25 dated sources have real style guides, known credits and valid local media',async()=>{
 assert.equal(seed.entries.length,25);assert.equal(Object.keys(recipes).length,10);
 const counts={};for(const a of seed.entries){counts[a.styleId]=(counts[a.styleId]||0)+1;assert.ok(a.brand&&a.page&&a.source.startsWith('https://www.facebook.com/ads/library/?id='));assert.equal(a.readDate,'2026-12-12');assert.ok(recipes[a.styleId]);if(a.media.src){assert.ok((await stat(path.join(root,a.media.src))).size>100);assert.ok(a.media.width&&a.media.height);}}
 assert.deepEqual(counts,{'creator-selfie':3,'3d-animation':6,'product-shot':1,'singing-cartoon':3,'meme-pov':2,stunt:2,'drama-scene':1,'offer-graphic':1,'before-after':1,'confession-story':5});
 for(const [id,r] of Object.entries(recipes)){assert.ok(r.why.length>=2&&r.formula.length>=3&&r.steps.length>=4&&r.estimate.text&&r.guardrails.length);for(const s of r.steps)assert.ok(s.tool&&s.instruction&&s.good);assert.doesNotMatch(JSON.stringify(r),/lorem ipsum|Not recorded/);if(['singing-cartoon','confession-story','3d-animation'].includes(id))assert.ok(r.steps.length>=7&&r.steps.filter(s=>s.prompt).length>=6);}
});

test('gallery combines filters and contextual counts, persists URL, pauses motion and sorts observed evidence',async()=>{
 const {p,context}=await page();try{await gallery(p);assert.equal(await p.locator('.gallery-card').count(),22);assert.equal(await p.locator('.submit-tile').count(),1);assert.equal(await p.locator('.wall-column').count(),4);
 await p.locator('.gallery-card').first().scrollIntoViewIfNeeded();
 await p.waitForFunction(()=>{const vs=[...document.querySelectorAll('.gallery video')].filter(v=>{const r=v.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;});return vs.length>=2&&vs.every(v=>!v.paused&&v.muted&&v.loop&&!v.controls);});
 await p.locator('#pause-previews').click();assert.equal(await p.locator('#pause-previews').getAttribute('aria-pressed'),'true');assert.equal(await p.locator('.gallery video').evaluateAll(vs=>vs.every(v=>v.paused)),true);
 await p.locator('[data-filter="format"][data-value="Image"]').click();assert.equal(await p.locator('.gallery-card').count(),7);assert.equal(await p.locator('[data-filter="style"][data-value="creator-selfie"]').count(),0);assert.equal(await p.locator('[data-filter="style"][data-value="stunt"]').isDisabled(),true);assert.match(p.url(),/format=Image/);
 await p.locator('[data-filter="style"][data-value="confession-story"]').click();assert.equal(await p.locator('.gallery-card').count(),5);assert.equal(await p.locator('[data-filter="angle"][data-value="Dental insider"] small').innerText(),'3');
 await p.locator('[data-filter="angle"][data-value="Dental insider"]').click();assert.equal(await p.locator('.gallery-card').count(),3);await p.reload();await p.locator('.gallery-card').first().waitFor();assert.equal(await p.locator('.gallery-card').count(),3);assert.equal(await p.locator('[data-filter="angle"][data-value="Dental insider"]').getAttribute('aria-pressed'),'true');
 await p.locator('[data-filter="angle"][data-value="Dental insider"]').click();assert.equal(await p.locator('.gallery-card').count(),5);
 await p.goto(base+'formula.html?style=confession-story&format=Video');await p.getByText('No ads match these filters.',{exact:true}).waitFor();
 await p.goto(base+'formula.html?sort=newest');await p.locator('.gallery-card').first().waitFor();assert.equal(await p.locator('.gallery-card').first().getAttribute('data-ad'),[...publicEntries].sort((a,b)=>b.start.localeCompare(a.start)||b.copies-a.copies)[0].slug);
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
  const tiles=p.locator('.tile-video');assert.equal(await tiles.count(),12);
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


test('publication excludes influencer-led entries from gallery, filters and direct customization links while permitting app walkthroughs',async()=>{
 const source=await readFile(path.join(root,'assets/app.js'),'utf8');
 const fn=source.match(/function isPublicEntry\(ad\)\{[^\n]+\}/)[0];
 const allowed=vm.runInNewContext(fn+';isPublicEntry');
 assert.equal(allowed({publication:{status:'published'},contentType:'app-walkthrough',productCategory:'micro-saas',creator:'AI artist'}),true);
 assert.equal(allowed({publication:{status:'published'},contentType:'influencer-led'}),false);
 assert.equal(allowed({publication:{status:'draft'},contentType:'app-walkthrough'}),false);
 assert.equal(allowed({contentType:'app-walkthrough'}),false);
 assert.equal(publicEntries.length,22);
 const hidden=seed.entries.filter(a=>a.contentType==='influencer-led');assert.equal(hidden.length,3);
 const {p,context}=await page();try{
  await gallery(p);assert.equal(await p.locator('.gallery-card').count(),22);assert.match(await p.locator('#intro-stats').innerText(),/9 build guides/);
  assert.equal(await p.locator('[data-filter="style"][data-value="creator-selfie"]').count(),0);
  for(const a of hidden){
   assert.equal(await p.locator('[data-ad="'+a.slug+'"]').count(),0);
   await p.goto(base+'formula.html?ad='+a.slug);await p.locator('.gallery-card').first().waitFor();assert.equal(await p.locator('#detail').evaluate(d=>d.open),false);
   await p.goto(base+'customize.html?ad='+a.slug);await p.getByRole('heading',{name:'This guide isn’t in the collection.'}).waitFor();assert.equal(await p.locator('#custom-form').count(),0);
  }
 }finally{await context.close();}
});


test('guide-first navigation exposes real handoffs and keeps untested recipes honest',async()=>{
 const {p,context}=await page({reducedMotion:'reduce'});try{
 await gallery(p);assert.equal(await p.locator('.lead-guide').count(),3);
 assert.match(await p.locator('#start-customize').innerText(),/Read a build guide/);
 assert.ok(!(await p.locator('#start-customize').getAttribute('href')).includes('customize.html'));
 assert.equal(await p.locator('.gallery video').evaluateAll(vs=>vs.every(v=>!v.getAttribute('src'))),true);
 await p.locator('.guide-link').first().click();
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
 await gallery(p);await p.locator('.home-evidence summary').click();assert.match(await p.locator('#evidence-legend').innerText(),/Documented/);assert.match(await p.locator('#evidence-legend').innerText(),/Tested by us/);assert.match(await p.locator('#evidence-legend').innerText(),/Production-tested/);
 await p.locator('.guide-link').first().click();await p.locator('#guide-tool-evidence summary').first().click();
 assert.ok(await p.locator('#guide-tool-evidence [data-evidence-level="documented"]').count());assert.equal(await p.locator('#detail [data-evidence-level="tested"]').count(),0);
 const hedra=p.locator('#guide-tool-evidence .tool-evidence-card').filter({has:p.getByRole('heading',{name:'Hedra Character-3',exact:true})});assert.match(await hedra.innerText(),/Suggested · verify first/);assert.match(await hedra.innerText(),/availability remain unverified/);
 await p.locator('[data-copy-recipe]').click();let text=await p.evaluate(()=>window.__copied);assert.match(text,/TOOL SELECTION & EVIDENCE/);assert.match(text,/No style-specific output test recorded/);assert.match(text,/https:\/\/suno.com\/tools\/song-maker/);assert.match(text,/Credit: Larine/);
 await p.locator('[data-copy-prompt]').first().click();text=await p.evaluate(()=>window.__copied);assert.match(text,/not part of the generation prompt/);assert.match(text,/Documentation reviewed:/);assert.match(text,/Credit: Larine/);
 await p.setViewportSize({width:320,height:800});assert.equal(await p.locator('#detail').evaluate(n=>n.scrollWidth>n.clientWidth),false);
 }finally{await context.close();}
});

test('style case study shows the original and all three real samples with credited prompts and downloads',async()=>{
 const {p,context}=await page({viewport:{width:1440,height:1000}});try{
 await p.goto(base+'case-study.html');await p.locator('[data-prompt="baseline"]').filter({hasText:'Create an ORIGINAL'}).waitFor({state:'attached'});
 assert.equal(await p.locator('.case-result').count(),3);assert.ok((await p.locator('#original').boundingBox()).y<(await p.locator('#generic').boundingBox()).y);
 for(const image of await p.locator('.original-frame,.case-result img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(img=>img.complete&&img.naturalWidth>0?Promise.resolve():new Promise((resolve,reject)=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true});}));assert.ok(await image.evaluate(img=>img.naturalWidth>0));}
 for(const key of ['baseline','styleLocked','styleDescriptionOnly']){const detail=p.locator('.case-prompt').filter({has:p.locator('[data-prompt="'+key+'"]')});await detail.locator('summary').click();await detail.locator('button').click();const copied=await p.evaluate(()=>window.__copied);assert.match(copied,/REFERENCE CREDIT/);assert.match(copied,/Larine/);assert.match(copied,/Original ad:/);assert.ok(copied.length>600);}
 assert.match(await p.locator('#findings').innerText(),/Not a proven ad workflow/);assert.equal(await p.locator('.source-video video').evaluate(v=>v.autoplay),false);
 assert.ok((await p.locator('.case-download a[download]').first().getAttribute('href')).endsWith('.zip'));
 for(const width of [390,320]){await p.setViewportSize({width,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 }finally{await context.close();}
});
