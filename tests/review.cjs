require('./browser.cjs')(async({page,fn,act,resize,wait,historyBack,checkWidth,assert})=>{
 const enter=async id=>{await act('start:'+id);await page.waitForFunction(()=>session?.seen);};
 const keyboard=page.locator('.review-piano');
 const keys=cls=>keyboard.locator('.piano-keys button.'+cls).evaluateAll(bs=>bs.map(b=>Number(b.dataset.note)));
 const state=()=>fn(()=>[session.q.uid,session.choice,session.answered,session.correct,session.done]);
 const touch=await page.context().newCDPSession(page);
 const send=(type,...touchPoints)=>touch.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints});
 const point=async(n,id)=>{
  const b=await keyboard.locator('[data-note="'+n+'"]').boundingBox();
  return {id,x:b.x+b.width/2,y:b.y+b.height*.83};
 };
 await resize(390,802);
 await enter(0);
 await fn(()=>{
  hush();config.autoNext=false;
  Object.assign(session.q,{base:60,interval:4,dir:0});
  setIntervalMode(session.q,config.m[0]);render();
 });
 assert.equal(await keyboard.count(),0);
 await act('choose:3');
 assert.deepEqual(await keys('shared'),[60]);
 assert.deepEqual(await keys('good'),[64]);
 assert.deepEqual(await keys('miss'),[63]);
 const face=cls=>keyboard.locator('button.'+cls).evaluate(k=>getComputedStyle(k).backgroundColor);
 assert.equal(await face('shared'),'rgb(196, 231, 246)');
 assert.equal(await face('good'),'rgb(169, 237, 205)');
 assert.equal(await face('miss'),'rgb(255, 209, 194)');
 assert.match(await keyboard.innerText(),/低了 1 个半音/);
 const wrong=await state();
 await act('hear:other');
 await page.waitForSelector('.review-piano [data-note="60"].sounding');
 await page.waitForSelector('.review-piano [data-note="63"].sounding');
 await fn(()=>audit.length=0);
 const a=await point(60,1),b=await point(64,2);
 await send('Start',a);await send('Start',a,b);
 await page.waitForFunction(()=>audit.length>=2);
 assert.deepEqual(await keys('pressed'),[60,64]);
 assert.deepEqual(await fn(()=>audit.map(x=>x.n).sort()),[60,64]);
 assert.equal(await fn(()=>playingBtn),null);
 await send('End');
 assert.deepEqual(await keys('pressed'),[]);
 await keyboard.locator('[data-note="62"]').tap();
 await page.waitForFunction(()=>audit.at(-1).n===62);
 assert.deepEqual(await state(),wrong);
 await act('advance');await page.waitForFunction(()=>session.seen);
 assert.equal(await keyboard.count(),0);
 await act('choose:'+await fn(()=>session.q.answer));
 assert.equal(await keyboard.count(),0);
 await historyBack();
 await resize(844,353);
 await enter(0);
 await fn(()=>{
  hush();Object.assign(session.q,{base:60,interval:4,dir:1});
  setIntervalMode(session.q,config.m[0]);choose(3);
 });
 assert.deepEqual(await keys('good'),[56]);
 assert.deepEqual(await keys('miss'),[57]);
 assert.match(await keyboard.innerText(),/高了 1 个半音/);
 await historyBack();
 await enter(5);
 await fn(()=>{
  hush();Object.assign(session.q,{base:60,k:0,type:0,answer:1});choose(0);
 });
 assert.deepEqual(await keys('shared'),[64,67]);
 assert.deepEqual(await keys('good'),[72]);
 assert.deepEqual(await keys('miss'),[60]);
 assert.match(await keyboard.innerText(),/最低音应为 E4/);
 await historyBack();
 for(const id of [2,7]){
  if(id===7)await fn(()=>Object.assign(config.m[7],{inversions:true,length:6}));
  await enter(id);
  await fn(()=>{
   const q=session.q;
   session.choice=q.answer.slice();
   session.choice[1]=q.indices.find(x=>x!==q.answer[1]);
   submitChoice();
  });
  assert.equal(await fn(()=>session.reviewIndex),1);
  assert.equal(await page.locator('.compare button.focused').count(),2);
  const before=await state();
  await act('solo:0:0');await page.waitForSelector('.review-piano .sounding');
  assert.equal(await fn(()=>session.reviewIndex),0);
  assert.match(await keyboard.innerText(),/这一格答对了/);
  await act('solo:1:1');
  assert.equal(await fn(()=>session.reviewIndex),1);
  await act('hear:correct');await page.waitForFunction(()=>document.querySelector('.review-head strong').textContent.includes('第 1 格'));
  await page.waitForFunction(()=>!playingBtn,null,{timeout:9000});await wait(70);
  assert.equal(await fn(()=>session.reviewIndex),1);
  assert.match(await keyboard.innerText(),/第 2 格/);
  assert.deepEqual(await state(),before);
  await historyBack();
 }
 for(const id of [1,4,6,8,10,14,20,24]){
  await enter(id);await fn(()=>choose(session.q.indices.find(x=>x!==session.q.answer)));
  assert.equal(await keyboard.count(),1);
  await checkWidth('review piano '+id);
  await historyBack();
 }
 assert.equal(await fn(()=>reviewPiano),null);
 console.log('Passed wrong-answer piano, polyphony, replay, scoring, inversion and per-cell comparison');
});
