require('./browser.cjs')(async({page,fn,act,assert,resize,historyBack,snap,checkWidth})=>{
 const choices=['mint','blue','purple','orange'];
 const mode=async value=>{
  await page.waitForFunction(m=>document.documentElement.dataset.mode===m,value);
  assert.equal(await page.locator('meta[name=color-scheme]').getAttribute('content'),value);
 };
 const pick=value=>act('theme:'+value);
 const panel=page.getByRole('dialog',{name:'主题设置'});
 const surface=()=>page.locator('meta[name=theme-color]').getAttribute('content');
 const background=selector=>page.locator(selector).first().evaluate(el=>getComputedStyle(el).backgroundColor);
 const system=async colorScheme=>page.emulateMedia({colorScheme});
 const stored=()=>fn(()=>JSON.parse(localStorage.getItem('tingjie.appearance')));
 await system('light');
 await mode('light');
 await fn(()=>{config.delay=2.3;config.keyLabels=2;saveConfig()});
 const original=await fn(()=>localStorage.getItem(STORE));
 await act('appearance');
 assert.deepEqual(await panel.locator('.swatches button').allTextContents(),['薄荷绿','晴空蓝','鸢尾紫','杏子橙']);
 assert.equal(await panel.locator('.scheme [aria-pressed=true]').innerText(),'跟随系统');
 const surfaces=new Set();
 for(const color of choices){
  await pick(color);
  for(const value of ['dark','light']){
   await pick(value);await mode(value);
   assert.deepEqual(await stored(),{color,mode:value});
   assert.equal(await panel.locator('[aria-pressed=true]').count(),2);
   assert(await panel.isVisible());
   surfaces.add(await surface());
   const result=await fn(()=>{
    const style=getComputedStyle(document.documentElement);
    const css=k=>style.getPropertyValue('--'+k).trim();
    return [css('bg'),css('panel'),css('on-panel'),css('accent'),css('card')];
   });
   assert.equal(result[0],await surface());
   // Check labels on both the large player and ordinary cards.
   const lum=c=>c.slice(1).replace(/^(.)(.)(.)$/,'$1$1$2$2$3$3').match(/../g).reduce((n,v,i)=>{
    const x=parseInt(v,16)/255;
    return n+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
   },.05);
   for(const [a,b] of [[1,2],[3,4]]){
    const ratio=lum(result[a])/lum(result[b]);
    assert(Math.max(ratio,1/ratio)>=4.5,color+' '+value+' '+result);
   }
  }
 }
 assert.equal(surfaces.size,8);
 await pick('blue');await pick('dark');
 for(const [w,h] of [[320,660],[390,830],[568,320],[852,392],[960,440]]){
  await resize(w,h);await checkWidth('theme '+w);
  assert(await fn(()=>[...document.querySelectorAll('.theme-sheet button')].every(b=>{
   const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&b.scrollWidth<=b.clientWidth+1;
  })));
 }
 await snap('theme-wide');
 await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
 await resize();await page.reload();await mode('dark');
 assert.equal(await surface(),'#101c2c');
 assert.equal(await fn(()=>localStorage.getItem(STORE)),original);
 await act('appearance');await snap('theme-dark');
 await pick('auto');await mode('light');
 await system('dark');await mode('dark');await historyBack();
 assert(!await panel.isVisible());
 await act('start:0');await page.waitForFunction(()=>session?.seen);
 const id=await fn(()=>session.q.uid);
 assert.equal(await background('.player'),'rgb(32, 82, 136)');
 await system('light');await mode('light');await snap('theme-blue');
 assert.equal(await fn(()=>session.q.uid),id);
 assert.equal(await background('.player'),'rgb(69, 147, 206)');
 await act('choose:'+await fn(()=>session.q.indices.find(n=>n!==session.q.answer)));
 assert.equal(await background('.review-piano button.good'),'rgb(169, 237, 205)');
 await system('dark');await mode('dark');await snap('theme-review');
 assert.equal(await background('.review-piano button.good'),'rgb(121, 203, 167)');
 await historyBack();
 await act('tool:metronome');
 const card=await background('#metronome .stage');
 assert.equal(card,'rgb(27, 46, 70)');
 await system('light');await mode('light');assert.equal(await background('#metronome .stage'),'rgb(255, 255, 255)');
 await historyBack();
 await act('appearance');await pick('purple');await pick('dark');await act('dismiss');
 await panel.waitFor({state:'hidden'});
 await resize(850,390);await act('tool:piano');
 await page.locator('#pocket [data-note="60"]').tap();
 assert.equal(await background('#pocket .last-note'),'rgb(211, 189, 255)');
 await snap('theme-piano');await historyBack();
 await act('appearance');await pick('orange');await page.mouse.click(12,10);
 await panel.waitFor({state:'hidden'});await resize();
 await act('start:3');await snap('theme-score');
 assert.equal(await page.locator('.score svg[role="img"]').evaluate(svg=>getComputedStyle(svg).fill),'rgb(240, 245, 250)');
 await historyBack();
 await fn(()=>localStorage.setItem('tingjie.appearance',JSON.stringify({mode:'bad',color:'removed'})));
 await page.reload();await mode('light');assert.equal(await surface(),'#f7f8f5');
 console.log('Four palettes, light/dark/system, persistence, contrast, live changes, review, tools and score passed');
});
