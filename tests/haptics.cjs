const fs=require('node:fs');
require('./browser.cjs')(async({page,act,fn,resize,wait,historyBack,assert,origin})=>{
 await resize(844,355);
 const touch=await page.context().newCDPSession(page);
 const send=(type,...touchPoints)=>touch.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
 const point=async(n,id=1)=>{
  const b=await page.locator('#pocket [data-note="'+n+'"]').boundingBox();
  return {id,x:b.x+b.width/2,y:b.y+b.height*.82};
 };
 const watch=()=>fn(()=>{
  window.pulses=[];
  Object.defineProperty(navigator,'vibrate',{configurable:true,value:ms=>pulses.push(ms)});
 });
 const pulses=()=>fn(()=>pulses);
 await watch();
 await act('tool:piano');
 const c=await point(60),e=await point(64,2);
 // One short pulse immediately, none at the long-press threshold or on lift.
 await send('Start',c);
 assert.deepEqual(await pulses(),[8]);
 await wait(850);
 assert.equal(await page.locator('#pocket .pressed').count(),1);
 assert.equal(await fn(()=>audit.length),1);
 assert(await fn(()=>!document.querySelector('#pocket .pressed').dispatchEvent(
  new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))));
 await send('End');
 assert.deepEqual(await pulses(),[8]);
 await send('Start',c,e);
 await send('Move',c,await point(65,2));
 await send('Cancel');
 assert.deepEqual(await pulses(),[8,8,8]);
 await send('Start',c);
 await send('Move',{...c,x:c.x-120});
 await send('End');
 assert.deepEqual(await pulses(),[8,8,8,8]);
 await page.locator('#pocket [data-note="60"]').click();
 await page.locator('#sustain').tap();
 assert.equal((await pulses()).length,4);
 await fn(()=>{audit.length=0;Object.defineProperty(navigator,'vibrate',{value:()=>{throw Error('unavailable')}});});
 await page.locator('#pocket [data-note="60"]').tap();
 await page.waitForFunction(()=>audit.length===1);
 await historyBack();

 // Model the Android host using its real message protocol and an isolated port.
 const html=fs.readFileSync(__dirname+'/../app/src/main/assets/index.html','utf8');
 await page.route(origin,r=>r.fulfill({contentType:'text/html',body:html.replace('data-android=""','data-android="light:mint:auto"')}));
 await page.reload();
 await watch();
 await fn(()=>{
  window.hostEvents=[];
  const pair=new MessageChannel();
  window.host=pair.port1;
  host.onmessage=ev=>hostEvents.push(ev.data);
  window.postMessage('tingjie:light',location.origin,[pair.port2]);
 });
 await page.waitForFunction(()=>hostEvents[0]?.startsWith('mint:auto:'));
 await act('tool:piano');
 await send('Start',await point(60));
 await page.waitForFunction(()=>hostEvents.includes('piano:down'));
 await wait(750);
 await send('End');
 await historyBack();
 await act('start:0');
 await page.waitForFunction(()=>session?.seen);
 await fn(()=>{hush();choose(session.q.indices.find(v=>v!==session.q.answer))});
 await page.locator('.review-keys button.good').first().tap();
 await act('interval-mode:1');
 await page.locator('.reference-key').tap();
 await historyBack();
 await act('start:1');await act('degree-mode:1');
 await act('piano-key:60');
 assert.equal(await fn(()=>session.choice),60);
 await historyBack();
 await act('tool:vocal');
 await page.locator('#vocal-keys [data-note="62"]').tap();
 assert.equal(await page.locator('#start-note').inputValue(),'62');
 await fn(()=>host.postMessage('dark'));
 await page.waitForFunction(()=>hostEvents.at(-1)?.startsWith('mint:auto:#111c19'));
 assert.deepEqual(await fn(()=>hostEvents.filter(x=>x==='piano:down')),Array(5).fill('piano:down'));
 assert.deepEqual(await pulses(),[]);
 console.log('Passed piano haptics on touch, hold, slide, chord, cancel and Android message channel');
});
