require('./browser.cjs')(async({page,fn,act,resize,historyBack,checkWidth,snap,assert})=>{
 const ready=()=>page.waitForFunction(()=>!draft&&session?.seen);
 const start=async id=>{await act('start:'+id);await ready();};
 const chip=(k,v)=>page.locator(`.sheet [data-key="${k}"][data-val="${v}"]`).tap();
 const close=async()=>{await act('dismiss');await ready();};
 await fn(()=>localStorage.setItem(STORE,JSON.stringify({autoNext:false,m:{2:{tonic:7,length:6},17:{bpm:96},25:{scale:0,degrees:[3,6]}}})));
 await page.reload();
 const original=await fn(()=>config.m[2]);
 await start(25);
 assert.equal(await page.locator('.bar h2').textContent(),'调式旋律听写');
 assert.equal(await fn(()=>session.q.singleNote),true);
 await act('settings');
 assert.equal(await fn(()=>draft.m[25].scale===CUSTOM_SCALE),true);
 assert.equal(await page.locator('.sheet [data-key="degrees"]').count(),0);
 assert.equal(await page.locator('.sheet .chromatic button').count(),12);
 await chip('octave',4);await chip('custom','4,9');
 await close();
 assert.deepEqual(await fn(()=>session.q.indices),[5,10]);
 assert.equal(await page.locator('[data-act="submit"]').count(),0);
 const first=await fn(()=>drillSounds(session.q).flatMap(e=>e.pitches));
 assert.equal(first[0],60);assert([64,57].includes(first[1]));
 await fn(()=>{hush();audit.length=0;});await act('hear:slow');
 await page.waitForFunction(()=>audit.length===2);
 assert.deepEqual(await fn(()=>audit.map(n=>n.n)),first);
 await act('choose:'+(first[1]===64?10:5));
 assert(await fn(()=>session.done&&!session.ok));
 assert.deepEqual(await fn(()=>[...document.querySelectorAll('.review-keys button.good,.review-keys button.miss')].map(b=>+b.dataset.note)),[57,64]);
 assert.match(await page.locator('.result').textContent(),/E4/);
 assert.match(await page.locator('.result').textContent(),/A3/);
 await snap('modal-single');
 await act('settings');await chip('length',2);await chip('scale',1);
 assert.equal(await page.locator('[data-key="side"]').count(),0);
 await close();
 assert.deepEqual(await fn(()=>session.q.opts),['1','2','♭3','4','5','♭6','♭7']);
 assert.deepEqual(await fn(()=>drillSounds(session.q)[0].pitches.map(n=>n%12)),[0,3,7]);
 // A generated minor melody can contain only unaltered notes. Fix both the score
 // and the mistaken choice to exercise accidentals and single-note replay.
 await fn(()=>{session.q.answer=[6,7];});
 await act('choose:3');await act('choose:3');await act('submit');
 assert(await fn(()=>session.done&&!session.ok));
 assert.match(await page.locator('.score [role="img"]').getAttribute('aria-label'),/C自然小调.*♭/);
 await fn(()=>{hush();audit.length=0;});await act('solo:0:0');
 await page.waitForFunction(()=>audit.length===1);
 assert.equal(await fn(()=>audit[0].n%12),3);
 await snap('modal-minor',{fullPage:true});
 await page.reload();
 assert.deepEqual(await fn(()=>config.m[2]),original);
 assert.deepEqual(await fn(()=>[config.m[25].scale,config.m[25].length,config.m[25].custom]),[1,2,[4,9]]);
 await start(25);await act('settings');await chip('scale',9);
 assert.equal(await page.locator('.chromatic').count(),0);
 await close();assert.deepEqual(await fn(()=>session.q.opts),['1','2','♭3','3','5','6']);
 await act('settings');await chip('scale',11);await chip('custom',3);await close();
 assert.deepEqual(await fn(()=>session.q.opts),['♭3','3','6']);
 assert.equal(await fn(()=>drillSounds(session.q)[0].pitches.length),1);
 await resize(844,355);
 await act('settings');
 const cols=page.locator('.sheet-columns>div');
 await cols.nth(1).evaluate(el=>el.scrollTop=75);
 await chip('custom',4);
 assert.equal(await cols.nth(1).evaluate(el=>el.scrollTop),75);
 await chip('scale',10);await close();
 assert.deepEqual(await fn(()=>session.q.opts),['1','♭3','4','♭5','5','♭7']);
 await fn(()=>{session.q.answer=[2,4];});
 await act('choose:1');await act('choose:1');await act('submit');
 const modes=page.locator('.review-modes button');
 await modes.nth(1).tap();await act('notation');
 assert(await page.locator('.score').isVisible());
 assert(!(await page.locator('.review-piano').isVisible()));
 await modes.nth(2).tap();assert(await page.locator('details.tip p').isVisible());
 await modes.nth(0).tap();assert(await page.locator('.review-piano').isVisible());
 await historyBack();
 await start(2);assert.equal(await fn(()=>session.q.answer.length),6);
 await historyBack();
 await resize(320,630);
 for(const id of [16,17,22]){
  await start(id);
  if(id===17)assert.equal(await fn(()=>session.q.bpm),96);
  for(const precision of [1,2]){
   await act('settings');
   await chip('precision',precision);
   await close();
   assert.equal(await fn(()=>loadConfig().m[session.id].precision),precision);
   await checkWidth('tap precision '+id);
   const ok=await fn(()=>{
    const pad=document.querySelector('.rh-pad');
    let t=500;
    const hit=()=>rhythmHit({type:'pointerdown',preventDefault(){},button:0,timeStamp:t},pad);
    hit();
    for(const gap of tapTargets(session.q).gaps){t+=gap+70;hit();}
    return session.done&&session.ok;
   });
   assert.equal(ok,precision===1);
   assert.match(await page.locator('.result').textContent(),/平均偏差 70 毫秒/);
  }
  await historyBack();
 }
 console.log('Independent dictation settings, modal replay, scores, piano and three tap exercises passed');
});
