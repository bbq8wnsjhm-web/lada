const {chromium}=require('../tmp/browser-check/node_modules/playwright');
const fs=require('fs');const path=require('path');const assert=require('assert');
(async()=>{
 const cache=path.join(require('os').homedir(),'AppData','Local','ms-playwright');
 const dir=fs.readdirSync(cache).find(x=>x.startsWith('chromium-'));
 const executablePath=path.join(cache,dir,'chrome-win64','chrome.exe');
 const browser=await chromium.launch({executablePath,headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 const page=await context.newPage();const errors=[];const failures=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url());});
 const url='http://127.0.0.1:8767/prototype/site-december/';
 await page.goto(url);await page.waitForFunction(()=>window.KRUZHEVO_PRODUCTS?.length===7);
 await page.locator('[data-collection-open="kruzhevo"]').click();
 assert.equal(await page.locator('.catalog-card').count(),7);
 await page.waitForFunction(()=>[...document.querySelectorAll('.catalog-image img')].every(i=>i.complete&&i.naturalWidth>0));
 await page.screenshot({path:'output/photo-matching/site-catalog-desktop.png'});
 for(const p of await page.evaluate(()=>window.KRUZHEVO_PRODUCTS)){
   await page.locator(`[data-item="${p.id}"]`).click();
   assert.equal(await page.locator('.product-dialog h1').textContent(),p.label);
   assert((await page.locator('.item-info').innerText()).includes('наличие и размер уточняются'));
   assert.equal(await page.locator('[data-photo]').count(),p.images.length);
   for(let i=0;i<p.images.length;i++){
     await page.locator(`[data-photo="${i}"]`).click();
     await page.waitForFunction(()=>{const i=document.querySelector('.item-gallery>img');return i.complete&&i.naturalWidth>0;});
   }
   await page.locator('#item-size').fill(p.ring?'17.5':'m');
   await page.locator('.product-dialog form .primary').click();
   assert((await page.locator('.cart-rows').innerText()).includes(p.label));
   await page.locator('.cart-dialog [data-close]').click();
 }
 assert.equal(await page.locator('[data-count]').innerText(),'7');
 await page.reload();await page.locator('[data-cart-open]').click();
 assert.equal(await page.locator('.cart-row').count(),7);
 assert.equal(await page.locator('.cart-total').textContent(),'итого: 147 000 ₽');
 await page.evaluate(()=>{window.copiedRequest='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copiedRequest=text;}},configurable:true});});
 await page.locator('[data-copy]').click();
 const request=await page.evaluate(()=>window.copiedRequest);
 assert(request.includes('kruzhevo-ring-01')&&request.includes('желаемый размер: 17.5')&&request.includes('желаемый размер: m')&&request.includes('наличие и размер уточняются'));
 fs.writeFileSync('output/photo-matching/test-request.txt',request);
 await page.screenshot({path:'output/photo-matching/site-cart-desktop.png'});
 await page.locator('.cart-dialog [data-close]').click();
 for(const [key,count] of [['ginger',5],['jewelry',5],['nurofen',2],['kruzhevo',7]]){
   await page.locator('[data-catalog-open]').click();await page.locator(`[data-filter="${key}"]`).click();assert.equal(await page.locator('.catalog-card').count(),count);
   if(key==='kruzhevo'){await page.locator('.filters select').selectOption({label:'браслет'});assert.equal(await page.locator('.catalog-card').count(),2);}
   await page.locator('.catalog-dialog [data-close]').click();
 }
 await page.goto(url+'?collection=kruzhevo');assert.equal(await page.locator('.catalog-card').count(),7);
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:'output/photo-matching/site-catalog-mobile.png'});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.locator('[data-item="kruzhevo-bracelet-02"]').click();
 await page.screenshot({path:'output/photo-matching/site-product-mobile.png'});
 assert(await page.locator('.product-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth));
 await page.locator('#item-size').fill('');await page.locator('.product-dialog form .primary').click();
 assert.equal(await page.locator('.cart-row input').last().inputValue(),'уточнить');
 await page.screenshot({path:'output/photo-matching/site-cart-mobile.png'});
 assert.equal(errors.length,0,errors.join('\n'));assert.equal(failures.length,0,failures.join('\n'));
 await page.goto(url);await page.evaluate(()=>{localStorage.setItem('december-cart',JSON.stringify([{id:'0',size:'18'},{id:'10',size:'уточнить'}]));});await page.reload();await page.locator('.menu-toggle').click();await page.locator('[data-cart-open]').click();assert.equal(await page.locator('.cart-row').count(),2);
 fs.writeFileSync('output/photo-matching/site-check.json',JSON.stringify({passed:true,products:7,total_rub:147000,checks:['all galleries','sizes in cart and request','saved cart reload','legacy cart ids','collection and type filters','direct collection link','mobile no horizontal overflow'],pageErrors:errors,failedResponses:failures},null,2));
 await browser.close();console.log('ok: desktop/mobile; 7 cards; galleries; filters; saved cart; request; legacy ids');
})().catch(e=>{console.error(e);process.exit(1)});
