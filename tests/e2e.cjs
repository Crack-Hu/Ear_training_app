require('./browser.cjs')(async({page,fn,checkWidth,resize,act,wait,snap,assert,text,historyBack,errors})=>{
 await resize(360,760);await act('start:0');await page.waitForFunction(()=>session.seen);
 console.log(await fn(async()=>{
   config.autoNext=false;let n=0,cells=0,count=0;
   function validate(condition,msg){if(!condition)throw Error(msg+' @'+session.id)}
   const press=a=>{const b=document.querySelector('[data-act="'+a+'"]');validate(b&&!b.disabled,'missing '+a);b.click()};
   function checkBody(){validate(!/undefined|NaN|object Object/.test(document.body.innerText),'text');validate(document.documentElement.scrollWidth<=innerWidth+1,'overflow')}
   const wait=t=>new Promise(r=>setTimeout(r,t));
   async function until(test){for(let n=0;n<120&&!test();n++)await wait(5)}
   for(const id of MODULE_IDS){
    if(id!==0){stopVoice();hush();session=null;startModule(id)}
    await until(()=>session.seen);
    for(const hit of [false,true]){
     const q=session.q, old=session.answered;
     validate(session.seen,'no voice');
     checkBody();
     if(subjective(q)){
      validate(!!document.querySelector('#pitch-trace'),'no pitch monitor');
      press('hear:correct');await wait(15);checkBody();press('sing-next');
      validate(session.q!==q&&session.answered===old+1,'singing advance');
      await until(()=>session.seen);n++;continue;
     }else if(tap(q)){
      const pad=document.querySelector('.rh-pad');let stamp=50;
      const gaps=pad.closest('.rh-panel').dataset.gaps.split(',').map(Number);
      const ptr=()=>rhythmHit({type:'pointerdown',preventDefault(){},button:0,timeStamp:stamp},pad);
      ptr();for(const gap of gaps){stamp+=hit?gap:gap+350;ptr()}
     }else{
       const values=isSeq(q)?q.answer.slice():[q.answer];
       if(!hit)values[0]=q.indices.find(x=>x!==values[0]);
       for(const value of values)press('choose:'+value);
       if(isSeq(q))press('submit')
     }
     validate(session.done&&session.answered===old+1&&session.ok===hit,'bad grade');
     checkBody();
     if(isSeq(q)){
       for(let row=0;row<=1;row++)for(let i=0;i<q.answer.length;i++){
        const val=(row===1?q.answer:session.choice)[i];audit.length=0;
        press('solo:'+row+':'+i);await until(()=>audit.length);
        const expected=id===19?rhythmCells[val][2].length:id===7?3:1;
        validate(audit.length===expected&&audit.every(y=>y.n>=config.m[id].lo&&y.n<=config.m[id].hi),'solo count/range');
        if(id===7||id===2){
          const pitches=drillSounds(q,'other',row===1?q.answer:session.choice).slice(-q.answer.length)[i].pitches;
          validate(JSON.stringify(pitches)===JSON.stringify(audit.map(y=>y.n)),'solo pitch '+[row,i,pitches,audit.map(y=>y.n)]);
        }
        cells++;
       }
     }
     for(const b of app.querySelectorAll('[data-act^="hear:"]')){
      hush();audit.length=0;b.click();await until(()=>audit.length);validate(audit.length>0,'missing playback '+b.dataset.act);count++
     }
     press('advance');await until(()=>session.seen);n++
    }
    validate(session.answered===2&&session.correct===(subjective(session.q)?0:1),'stat');
   }
   return {graded:n,soloChecks:cells,comparisonChecks:count}
 }));
 await page.goto('about:blank');
})
