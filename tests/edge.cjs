require('./browser.cjs')(async({fn,act,page,wait,historyBack,assert,checkWidth,resize,snap,text})=>{
 const enter=async id=>{await act('start:'+id);await page.waitForFunction(()=>session?.seen)};
 const modify=async()=>{await act('settings');await page.waitForSelector('.sheet')};
 const save=async()=>{await act('dismiss');await page.waitForFunction(()=>draft===null);await wait(60)};
 await enter(5);
 await fn(()=>audit.length=0);await act('hear:root');await wait(40);
 assert.deepEqual(await fn(()=>audit.map(x=>x.n)),[await fn(()=>session.q.base)]);
 await historyBack();await enter(2);await modify();
 await page.locator('[data-act="rot"][data-val="on"]').tap();
 const input=page.locator('[data-num=rotateN]');
 await input.fill('0');await wait(100);assert(await page.locator('.settings-error').innerText());
 assert.equal(await fn(()=>!!draft),true);
 await input.fill('1');await input.blur();
 await page.locator('[data-key="length"][data-val="8"]').tap();
 await page.locator('[data-k="autoNext"][data-v="0"]').tap();
 await save();
 const uid=await fn(()=>session.q.uid);
 await fn(()=>audit.length=0);await act('hear:tonic');await wait(40);
 assert.deepEqual(await fn(()=>audit.map(x=>x.n)),await fn(()=>[session.q.tb,session.q.tb+4,session.q.tb+7]));
 await act('choose:1');await modify();await save();
 assert.deepEqual(await fn(()=>[session.q.uid,session.choice[0],session.cycleCount]),[uid,1,0]);
 await act('erase');
 console.log(await fn(async()=>{
   const go=async a=>{let b=document.querySelector('[data-act="'+a+'"]');if(!b||b.disabled)throw Error('button '+a);b.click()};
   const keys=[];
   for(const n of [1,7,0]){
    config.m[2].rotateN=n;applyAndRegenerate(true);const series=[];
    for(let i=0;i<16;i++){
     const q=session.q;
     if(i>0&&(q.k!==series[i-1])!==(n>0&&i%n===0))throw Error('wrong rotation '+[q.k,n,i,series]);
     series.push(q.k);
     for(const a of q.answer)await go('choose:'+a);
     await go('submit');if(!session.ok)throw Error('incorrect '+[q.answer,session.choice]);
     await go('advance');for(let m=0;m<50&&!session.seen;m++)await new Promise(r=>setTimeout(r,6))
    }keys.push(series.join(','))
   }
   return {cycles:keys}
 }));
 await historyBack();
 console.log('Root, reference chord, zero validation, applying unchanged settings, fixed, every 1 and every 7 OK')
})
