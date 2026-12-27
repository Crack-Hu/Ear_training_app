require('./browser.cjs')(async({page,act,fn,text,wait,historyBack,resize,checkWidth,snap,assert})=>{
 const enter=async id=>{await fn(()=>audit.length=0);await act('start:'+id);await page.waitForFunction(()=>session?.seen)};
 const edit=async()=>{await act('settings');await page.waitForSelector('.sheet')};
 const choose=async(key,v)=>{await page.locator('select[data-rng="'+key+'"]').selectOption(''+v)};
 const chip=async(key,v)=>{await page.locator('[data-key="'+key+'"][data-val="'+v+'"]').first().tap()};
 const save=async()=>{await fn(()=>audit.length=0);await act('dismiss');await page.waitForFunction(()=>draft===null&&session?.seen&&audit.length>0)};
 const checkplay=async(lo,hi)=>{
  const notes=await fn(()=>audit.map(x=>x.n));assert(notes.length>0&&notes.every(x=>x>=lo&&x<=hi),JSON.stringify([lo,hi,notes]));return notes;
 };
 const play=async a=>{await fn(()=>{hush();audit.length=0});await act(a);await page.waitForFunction(()=>audit.length>0)};
 await resize(390,844);
 await fn(()=>localStorage.setItem('tingjie.v2',JSON.stringify({autoNext:false,m:{7:{length:4,root:0,degrees:[0,3,4]},4:{types:[0,1],root:0}}})));
 await page.reload();
 await enter(4);
 assert.deepEqual(await fn(()=>[config.autoNext,session.q.k,session.q.indices]),[false,0,[0,1]]);
 await edit();await choose('lo',60);await choose('hi',84);
 await chip('inversions',1);await snap('triad-sheet');await save();
 await checkplay(60,84);
 assert(await fn(()=>!!config.m[4].inversions));
 await act('choose:'+await fn(()=>session.q.answer));await snap('triad-result');
 assert(await fn(()=>session.ok&&session.answered===1));
 await historyBack();await enter(7);
 assert.deepEqual(await fn(()=>[session.q.k,session.q.answer.length,!!config.m[7].inversions]),[0,4,false]);
 await edit();await chip('length',6);await chip('inversions',1);await choose('lo',48);await choose('hi',72);
 await snap('harmony-sheet');await save();
 let first=await checkplay(48,72);
 assert.equal(first.length,21);
 await snap('harmony-ask');const ans=await fn(()=>session.q.answer);
 assert.equal(ans.length,6);
 for(let n of ans)await act('choose:'+n);
 await act('submit');await wait(120);
 assert(await fn(()=>session.ok&&session.answered===1));
 await snap('harmony-result');await play('hear:slow');assert.deepEqual(await checkplay(48,72),first);
 await play('hear:bass');assert.deepEqual(await checkplay(48,72),first.slice(3).filter((x,i)=>i%3===0));

 for(let i=0;i<6;i++){
    await play('solo:1:'+i);assert.deepEqual(await checkplay(48,72),first.slice(3+i*3,6+i*3))
 }
 await resize(320,680);await checkWidth('6 cells feedback');await snap('harmony-narrow');
 await historyBack();await page.reload();await enter(7);
 assert.deepEqual(await fn(()=>[session.answered,session.q.answer.length,!!config.m[7].inversions,config.m[7].lo,config.m[7].hi]),[0,6,true,48,72]);
 await edit();await choose('lo',74);await wait(100);assert(await page.locator('.settings-error').innerText());
 assert(await fn(()=>draft!==null&&config.m[7].lo===48));
 await historyBack();await historyBack();await enter(4);await checkplay(60,84);
 await historyBack();
 await resize(390,844);
 await enter(2);await edit();await choose('lo',60);await choose('hi',72);await snap('melodic-sheet');
 await save();await checkplay(60,72);
 await historyBack();await enter(17);await edit();await choose('lo',73);await choose('hi',75);await save();await checkplay(73,75);
 await historyBack();
 await enter(7);await edit();
 await page.locator('[data-key="degrees"][data-val="6"]').tap();
 await page.locator('[data-sel="root"]').selectOption('11');
 await page.locator('[data-act="rngpre"][data-lo="48"][data-hi="84"]').tap();await save();
 await resize(320,690);
 const test=await fn(()=>{
    hush();
    session.q.answer=[6,6,6,6,6,6];session.q.invs=[2,2,2,2,2,2];
    session.choice=[6,6,6,6,6,6];
    grade(true);return Array.from(document.querySelectorAll('.compare button small')).map(b=>[b.innerText,b.scrollWidth,b.clientWidth,b.closest('button').clientWidth])
 });
 await snap('denseFeedback');await checkWidth('diminished chord');
 console.log('small feedback',test[0]);
 console.log('v2 upgrade, per-module settings, 6 inverted chords, bass, replay and feedback, invalid limits, melody and rhythm passed');
});
