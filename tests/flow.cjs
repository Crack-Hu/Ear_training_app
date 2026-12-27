require('./browser.cjs')(async({page,fn,act,historyBack,wait,resize,checkWidth,text,snap,assert})=>{
 const tag=()=>fn(()=>[session?.answered,session?.correct,session?.done,session?.q?.uid,audit.length]);
 const enter=async id=>{await act('start:'+id);await page.waitForFunction(()=>session&&session.seen)};
 const configId=async()=>{await act('settings');await page.waitForSelector('.sheet')};
 const apply=async()=>{await act('dismiss');await page.waitForFunction(()=>draft===null);await wait(80)};
 const wrong=async()=>await fn(()=>session.q.indices.find(v=>v!==session.q.answer));
 await enter(0);await configId();
 for(const v of await fn(()=>[...draft.m[0].intervals].filter(x=>![3,4].includes(x)))){
  await page.locator('[data-key="intervals"][data-val="'+v+'"]').tap()
 }
 await page.locator('[data-key="dir"][data-val="0"]').tap();
 assert.equal(await page.locator('[data-act=apply],[data-act=gapply]').count(),0);
 assert.deepEqual(await fn(()=>loadConfig().m[0].intervals),[3,4]);
 await snap('intervals');await apply();
 assert.deepEqual(await fn(()=>config.m[0].intervals),[3,4]);
 const uid1=(await tag())[3];
 await act('choose:'+await wrong());await wait(1100);
 const wrongState=await tag();assert.deepEqual(wrongState.slice(0,4),[1,0,true,uid1]);
 console.log('wrong answer stayed up',wrongState);await snap('incorrect');
 await act('advance');await wait(140);const before=await tag();
 await fn(()=>{const b=document.querySelector('[data-act="choose:'+session.q.answer+'"]');b.click();b.click()});
 await page.waitForFunction(uid=>session.q.uid!==uid&&session.seen,before[3]);
 const next=await tag();assert.deepEqual(next.slice(0,3),[2,1,false]);assert.ok(next[4]>before[4]);assert.match(await text(),/50%/);
 console.log('one-tap, wrong answer stop, double press guard and autoplay OK');
 await act('choose:'+await fn(()=>session.q.answer));await configId();
 await wait(1200);assert.equal((await tag())[3],next[3]);await historyBack();
 await historyBack();await wait(1100);assert.ok(await fn(()=>session===null));
 await page.reload();await enter(0);
 assert.deepEqual((await tag()).slice(0,3),[0,0,false]);assert.deepEqual(await fn(()=>session.q.indices),[3,4]);
 await configId();await page.locator('[data-k="autoNext"][data-v="0"]').first().tap();await apply();
 const now=await tag();await act('choose:'+await fn(()=>session.q.answer));await wait(1200);
 assert.deepEqual((await tag()).slice(0,4),[1,1,true,now[3]]);
 await historyBack();await page.reload();await enter(0);assert.equal(await fn(()=>config.autoNext),false);
 console.log('manual mode, reload, stored scope and fresh stats OK');
 const streak=await fn(async()=>{
  let consecutive=0,last=-1;const got={};
  for(let i=0;i<48;i++){
   const answer=session.q.answer;
   if(last===answer)consecutive++;
   got[answer]=(got[answer]||0)+1;last=answer;
   if(![3,4].includes(answer)||session.q.dir!==0)throw Error('out of range');
   document.querySelector('[data-act="choose:'+answer+'"]').click();
   if(session.answered!==i+1||!session.done)throw Error('bad continuous count '+i);
   document.querySelector('[data-act="advance"]').click();
   await new Promise(r=>setTimeout(r,5))
  }
  return {consecutive,got,answered:session.answered,correct:session.correct}
 });
 console.log('48 direct questions, one visit',streak);await historyBack();
 for(let id of [1,2,3,15]){
  await enter(id);await configId();
  await page.locator('[data-act="rot"][data-val="on"]').tap();const inp=page.locator('[data-num="rotateN"]');
  await inp.fill('3');await inp.blur();
  if(id===2)await snap('tonic');
  await apply();assert.equal(await fn(id=>config.m[id].rotateN,id),3);
  const cycle=await fn(async()=>{
    const press=a=>{let b=document.querySelector('[data-act="'+a+'"]');if(!b||b.disabled)throw Error('missing '+a);b.click()};
    let result=[];
    for(let i=0;i<8;i++){
     const q=session.q;result.push(q.k);if(!session.seen)throw Error('no autoplay '+i);
     if(q.id===1)press('choose:'+(i===1?q.indices.find(x=>x!==q.answer):q.answer));
     else if(q.id===2){
      if(i===0){press('choose:1');press('erase');press('cursor:0')}
      q.answer.forEach(a=>press('choose:'+a));press('submit');
     }else{
      if(q.id===3&&i===0){press('notation');press('notation');press('notation')}
      press('hear:correct');await new Promise(r=>setTimeout(r,10));press('sing-next');
      for(let i=0;i<60&&!session.seen;i++)await new Promise(r=>setTimeout(r,6));
      if(session.answered!==i+1)throw Error('singing count');
      continue;
     }
     if(!session.done||session.answered!==i+1)throw Error('count '+[i,session.answered,session.done]);
     press('advance');for(let i=0;i<50&&!session.seen;i++)await new Promise(r=>setTimeout(r,6))
    }
    return result
  });
  console.log('tonics',id,cycle.join(','));
  for(let i=1;i<cycle.length;i++)assert.equal(cycle[i]!==cycle[i-1],i%3===0);
  await historyBack()
 }
 console.log('All four melody modules rotated after each third graded answer only');
})
