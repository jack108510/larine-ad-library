'use strict';
(async()=>{
 const status=document.getElementById('case-copy-status');
 try{
  const response=await fetch('reports/style-pilot-01/prompts.json');
  if(!response.ok)throw Error('Prompt data unavailable');
  const prompts=await response.json();
  document.querySelectorAll('[data-prompt]').forEach(node=>{node.textContent=prompts[node.dataset.prompt];});
  document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
   const text=prompts[button.dataset.copy]+'\n\n--- REFERENCE CREDIT (not part of the generation prompt) ---\nLarine · Ran by Oral Health Tip\nOriginal ad: https://www.facebook.com/ads/library/?id=1869918490809740\nWildrose Ad Library · Still-image style reproduction pilot. Exact image model/version not exposed. Not a full-ad production test.';
   try{await navigator.clipboard.writeText(text);button.textContent='✓ Copied';status.textContent='Prompt copied with reference credit.';setTimeout(()=>{button.textContent='Copy prompt + credit';},1800);}
   catch{button.textContent='Select prompt below';status.textContent='Clipboard unavailable. Select the visible prompt to copy it manually.';}
  }));
 }catch{
  document.querySelectorAll('[data-prompt]').forEach(node=>{node.textContent='The prompt could not load. Use the Prompts as text download below.';});
  document.querySelectorAll('[data-copy]').forEach(button=>{button.disabled=true;});
 }
})();
