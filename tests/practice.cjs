// Local oscillator input exercises the same analyser as the Android microphone.
require('./browser.cjs')(async({page,act,fn,wait,historyBack,assert,resize,checkWidth})=>{
 await fn(()=>{
  window.inputs=[];
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
   async getUserMedia({video}){
    if(video!==false)throw Error('Audio input only');
    const ctx=audioContext(),dest=ctx.createMediaStreamDestination(),osc=ctx.createOscillator();
    osc.frequency.value=440;osc.connect(dest);osc.start();
    inputs.push({stream:dest.stream,osc});
    return dest.stream;
   }
  }});
 });
 for(const [width,height] of [[844,355],[915,412],[640,300]]){
  await resize(width,height);
  await checkWidth('landscape catalog '+width);
  const layout=await fn(()=>{
   const cards=Array.from(app.querySelectorAll('.mcard'));
   return {count:cards.length,visible:cards.every(b=>b.getBoundingClientRect().bottom<=innerHeight+1),
    clipped:cards.filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.innerText)};
  });
  assert.equal(layout.count,24);
  assert.deepEqual(layout.clipped,[]);
  if(width>=844)assert(layout.visible,'The whole catalog should fit on a wide phone');
 }
 await resize(844,355);
 await act('tool:piano');
 assert.equal(await page.locator('#pocket [data-note]').count(),25);
 const range=()=>page.locator('#pitch-range').textContent();
 const pan=async(selector,keys)=>{
  const rect=await page.locator(selector).boundingBox();
  const unit=await fn(()=>document.querySelector('#pocket').clientWidth/document.querySelectorAll('#pocket button:not(.black)').length);
  const x=rect.x+rect.width/2,y=rect.y+rect.height*.85;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x-keys*unit,y,{steps:7});await page.mouse.up();
 };
 assert.equal(await range(),'C3 – C5');
 await pan('#pitch-range',2);
 assert.equal(await range(),'E3 – E5');
 assert.equal(await fn(()=>audit.length),0);
 await pan('#pocket',5);
 assert.equal(await range(),'C4 – C6');
 assert.equal(await page.locator('#pocket .pressed').count(),0);
 await pan('#pocket',7);assert.equal(await range(),'C5 – C7');
 assert(await page.locator('#higher').isDisabled());
 await pan('#pocket',4);assert.equal(await range(),'C5 – C7');
 await page.locator('#three-oct').tap();
 assert.equal(await range(),'C4 – C7');
 await pan('#pocket',-7);assert.equal(await range(),'C3 – C6');
 await page.locator('#lower').tap();
 assert.equal(await range(),'C2 – C5');
 assert(await page.locator('#lower').isDisabled());
 await page.locator('#higher').tap();
 await fn(()=>audit.length=0);
 assert.equal(await page.locator('#pocket [data-note]').count(),37);
 await page.locator('#sustain').tap();
 await page.locator('#pocket [data-note="60"]').tap();
 await page.waitForFunction(()=>audit.some(n=>n.n===60));
 await historyBack();await act('tool:piano');
 assert.equal(await page.locator('#sustain').getAttribute('aria-pressed'),'true');
 await historyBack();
 await act('tool:metronome');
 const metro=page.locator('#metronome');
 const press=async id=>metro.locator('#'+id).tap();
 await press('clear');
 await metro.locator('#pad button').nth(2).tap();
 await press('augment');await press('tuplet5');
 const name=()=>metro.locator('#editor button').getAttribute('aria-label');
 assert.match(await name(),/五连音附点/);
 await press('erase');assert.match(await name(),/附点/);assert.doesNotMatch(await name(),/五连音/);
 await press('erase');assert.doesNotMatch(await name(),/附点/);
 await press('erase');assert.equal(await metro.locator('#editor button').count(),0);
 await press('undo');assert.match(await name(),/四分音符/);
 await historyBack();
 await act('tool:tuner');
 await page.waitForFunction(()=>document.querySelector('#tune-note')?.textContent==='A4');
 await historyBack();
 const stopped=async()=>assert(await fn(()=>inputs.every(i=>i.stream.getAudioTracks()[0].readyState==='ended')));
 await stopped();
 for(const id of [3,13,15,23]){
  await act('start:'+id);
  await page.waitForFunction(()=>session?.seen);
  if(id===3){
   const uid=await fn(()=>session.q.uid);
   assert.equal(await fn(()=>audit.at(-1).n===singingTargets(session.q)[0]),true);
   for(const option of [-2,69,-3]){
    await fn(()=>audit.length=0);
    await page.locator('[data-sight]').selectOption(String(option));
    await page.waitForFunction(()=>session.seen);
    await wait(100);
    const pitches=await fn(()=>audit.map(x=>x.n));
    assert.deepEqual(pitches,option===-3?[]:[option===-2?await fn(()=>session.q.base):69]);
    assert.equal(await fn(()=>session.q.uid),uid);
   }
  }
  await fn(()=>hush());
  await page.waitForFunction(()=>document.getElementById('live-note')?.textContent==='A4');
  assert.match(await page.locator('#live-hz').textContent(),/44[01]\.|439\./);
  await fn(()=>inputs.at(-1).osc.frequency.value=329.63);
  await page.waitForFunction(()=>document.getElementById('live-note')?.textContent==='E4');
  const hasTrace=()=>fn(()=>{
   const canvas=document.getElementById('pitch-trace'),ctx=canvas.getContext('2d');
   return ctx.getImageData(0,0,canvas.width,canvas.height).data.some((v,i)=>i%4===0&&v===220);
  });
  assert(await hasTrace());
  await checkWidth('live pitch '+id);
  await act('hear:correct');await page.waitForFunction(()=>!!playingBtn);
  await page.waitForFunction(()=>document.getElementById('mic-status')?.textContent==='钢琴播放中');
  assert(await hasTrace(),'The singer’s line should remain visible during comparison');
  if(id===15)assert.equal(await page.locator('.recall-score .score').count(),1);
  await act('sing-next');assert.equal(await fn(()=>session.answered),1);
  await historyBack();await stopped();
 }
 await act('start:19');await page.waitForFunction(()=>session.seen);
 assert.equal(await page.locator('#answers .options button .rh-icon').count(),7);
 assert.equal(await page.locator('#answers .options button[aria-label]').count(),7);
 const checkPair=async selector=>{
  const keys=await page.locator(selector+' .rh-pair button').evaluateAll(buttons=>buttons.map(b=>{
   const r=b.getBoundingClientRect();
   return {id:Number(b.dataset.val??b.dataset.act.split(':')[1]),x:r.left,y:r.top,end:r.right};
  }));
  assert.deepEqual(keys.map(k=>k.id),[5,4]);
  assert.equal(keys[0].y,keys[1].y);
  assert(keys[0].end<=keys[1].x&&keys[1].x-keys[0].end<=3);
 };
 await checkPair('#answers');
 await act('choose:5');await act('choose:4');
 assert.deepEqual(await fn(()=>session.choice.slice(0,2)),[5,4]);
 await act('erase');await act('erase');
 await fn(()=>{config.autoNext=false;for(const x of session.q.answer)choose(x)});
 assert.equal(await page.locator('.slots .rh-icon').count(),4);
 await act('submit');
 assert.equal(await page.locator('.compare .rh-icon').count(),8);
 await act('settings');
 assert.equal(await page.locator('.sheet [data-key=cells] .rh-icon').count(),7);
 await checkPair('.sheet');
 await page.locator('.sheet [data-key=cells][data-val="6"]').tap();
 assert.equal(await fn(()=>loadConfig().m[19].cells.includes(6)),false);
 await historyBack();
 assert.equal(await fn(()=>session.q.indices.includes(6)),false);
 await resize(320,630);await checkPair('#answers');await checkWidth('rhythm pair');
 await resize(844,355);
 await historyBack();
 await fn(()=>config.autoNext=true);
 await act('start:0');await act('settings');
 await page.locator('#next-delay').fill('0.4');await act('dismiss');
 await page.waitForFunction(()=>!draft&&session.seen);
 assert.equal(await fn(()=>loadConfig().delay),.4);
 const uid=await fn(()=>{const key=session.q.uid;choose(session.q.answer);return key;});
 await wait(160);assert.equal(await fn(()=>session.q.uid),uid);
 await page.waitForFunction(last=>session.q.uid!==last,uid);
 await historyBack();
 await fn(()=>{for(const {osc} of inputs)osc.stop()});
 console.log('Passed live microphone simulation, reference notes, piano, erasing marks and custom delay');
})
