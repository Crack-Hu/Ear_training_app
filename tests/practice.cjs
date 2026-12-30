// Local oscillator input exercises the same analyser as the Android microphone.
require('./browser.cjs')(async({page,act,fn,wait,historyBack,assert,resize,checkWidth,snap})=>{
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
  assert.equal(layout.count,25);
  assert.deepEqual(layout.clipped,[]);
  assert(layout.visible,'The whole catalog should fit on a wide phone');
 }
 await resize(844,355);
 await snap('catalog-wide');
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
 const stopped=async()=>assert(await fn(()=>inputs.every(i=>i.stream.getAudioTracks()[0].readyState==='ended')));
 const checkIcons=async()=>{
  assert(await page.locator('.mic-dock').evaluate(dock=>{
   const style=getComputedStyle(dock);
   return style.borderTopWidth==='0px'&&style.boxShadow==='none'&&
    (style.backgroundColor==='rgba(0, 0, 0, 0)'||style.backgroundColor===getComputedStyle(app).backgroundColor);
  }),'No divider between the page and microphone controls');
  const buttons=await page.locator('.mic-dock button').evaluateAll(nodes=>nodes.map(b=>({
   text:b.textContent.trim(),name:b.getAttribute('aria-label'),icon:b.querySelector('svg')?.clientWidth,
   width:b.offsetWidth,height:b.offsetHeight,radius:getComputedStyle(b).borderRadius,
   mic:b.matches('.hold-mic'),center:b.getBoundingClientRect().top+b.offsetHeight/2
  })));
  assert.equal(buttons.length,3);
  for(const b of buttons){
   assert.equal(b.text,'');assert(b.name&&b.icon>=(b.mic?25:22));
   assert.equal(b.radius,'50%');assert.equal(b.width,b.height);
   assert(b.width>=(b.mic?60:54));assert(Math.abs(b.center-buttons[0].center)<1);
  }
  assert(buttons[1].mic&&buttons[1].width>buttons[0].width);
  assert.equal(buttons[0].width,buttons[2].width);
 };
 const hold=async selector=>{
  await checkIcons();
  const {x,y,width,height}=await page.locator(selector).boundingBox();
  assert(Math.abs(x+width/2-page.viewportSize().width/4)<1,'Microphone at quarter width '+selector);
  assert(page.viewportSize().height-y-height>=30,'Leave room below landscape controls');
  await page.mouse.move(x+width/2,y+height/2);await page.mouse.down();
 };
 const portraitMic=async()=>{
  await checkIcons();
  const mic=page.locator('.hold-mic'),box=await mic.boundingBox();
  const {width,height}=page.viewportSize();
  assert(Math.abs(box.x+box.width/2-width/2)<1);
  const clearance=height-box.y-box.height;
  assert(clearance>=height*.05&&clearance<=height*.25,'Lift portrait controls clear of the bottom edge');
  assert(await mic.evaluate(b=>{
   const rect=b.getBoundingClientRect();
   const center=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
   const left=document.querySelector('.sing-answer'),right=document.querySelector('[data-act=sing-next]');
   const end=document.querySelector('.pitch-monitor').getBoundingClientRect().bottom;
   return b.contains(center)&&end<=b.parentElement.getBoundingClientRect().top&&
    (!left||(left.getBoundingClientRect().right<rect.left&&right.getBoundingClientRect().left>rect.right));
  }));
 };
 assert.equal(await fn(()=>inputs.length),0);
 await act('tool:tuner');
 assert.equal(await page.locator('.mic-dock,#listen,#listen-msg,.tool-note').count(),0);
 await page.waitForFunction(()=>document.querySelector('#tune-note')?.textContent==='A4');
 await snap('tuner-wide');
 await resize(480,320);
 assert(await fn(()=>document.documentElement.scrollHeight<=320));
 await resize(390,844);await snap('tuner-portrait');
 assert.equal(await fn(()=>inputs.length),1);
 await page.locator('#play-ref').tap();
 await page.waitForFunction(()=>document.querySelector('#tune-hint').textContent==='正在播放参考音');
 assert.equal(await page.locator('#tune-note').textContent(),'—');
 await fn(()=>inputs[0].osc.frequency.value=329.63);
 await page.waitForFunction(()=>document.querySelector('#tune-note').textContent==='E4');
 assert.equal(await fn(()=>inputs.length),1);
 await fn(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:true});
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await stopped();
 await fn(()=>{
  delete document.hidden;
  document.dispatchEvent(new Event('visibilitychange'));
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await page.waitForFunction(()=>document.querySelector('#tune-note').textContent==='A4');
 assert.equal(await fn(()=>inputs.length),2);
 await resize(844,355);await historyBack();await stopped();
 const compactMic=async()=>{
  await checkIcons();
  const box=await page.locator('.hold-mic').boundingBox();
  assert(Math.abs(box.x+box.width/2-120)<1&&box.y+box.height<=300);
  assert(await fn(()=>document.documentElement.scrollHeight<=320));
 };
 const touch=await page.context().newCDPSession(page);
 for(const id of [3,13,15,23]){
  const initial=await fn(()=>inputs.length);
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
  assert.equal(await fn(()=>inputs.length),initial);
  if(id===3){
   await page.locator('#mic-toggle').focus();await page.keyboard.down('Space');
   await page.waitForFunction(()=>document.querySelector('#mic-toggle').ariaPressed==='true');
   await page.keyboard.up('Space');await stopped();
   await hold('#mic-toggle');await fn(()=>window.dispatchEvent(new Event('blur')));
   await stopped();await page.mouse.up();
  }
  await hold('#mic-toggle');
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
  assert.equal(await page.locator('#mic-toggle').getAttribute('aria-pressed'),'true');
  if(id===3){
   await snap('monitor-live');
   const {labels,extended,aligned}=await fn(()=>{
    const canvas=document.getElementById('pitch-trace').cloneNode();
    canvas.removeAttribute('id');canvas.style.cssText='width:320px;height:125px;position:fixed';
    document.body.append(canvas);
    const ctx=canvas.getContext('2d'),ticks=[];
    ctx.fillText=(text,x,y)=>ticks.push([text,x,y]);
    const plot=pitchTrace(canvas,[60,71]);
    plot.paint(100);
    const labels=ticks.splice(0).sort((a,b)=>a[2]-b[2]);
    const solo=pitchTrace(canvas,[60]);
    solo.push(100,hzFor(48));solo.paint(100);
    const aligned=ticks.splice(0).map(t=>t[0]);
    solo.push(180,hzFor(52));solo.paint(180);
    const extended=ticks.map(t=>t[0]);
    canvas.remove();
    return {labels,extended,aligned};
   });
   assert.deepEqual(labels.map(([name])=>name),await fn(()=>numberRange(58,73).reverse().map(midiName)));
   for(let i=1;i<labels.length;i++)assert.equal(labels[i][2]-labels[i-1][2],7);
   assert(aligned.includes('C3')&&!aligned.includes('C4'));
   assert(extended.includes('E3')&&extended.includes('C3'));
  }
  await page.mouse.up();await stopped();await wait(90);
  assert(await hasTrace(),'Preserve the trace after releasing the microphone');
  assert.equal(await page.locator('#live-note').textContent(),'E4');
  await resize(390,844);await portraitMic();await snap('portrait-'+id);
  await resize(844,355);
  if(id===3){
   await resize(480,320);await compactMic();
   assert((await page.locator('.score [role=img]').boundingBox()).height>=60);
   await resize(320,568);await portraitMic();
   await touch.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:24,bottom:20}});
   await resize(375,745);await portraitMic();
   await touch.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,bottom:0}});
   await act('notation');assert(await hasTrace());
   for(const width of [320,390]){
    await resize(width,width===320?630:844);
    await checkWidth('Portrait monitor');
    await portraitMic();
    assert(await hasTrace());
    await snap('mic-'+width);
   }
   await resize(844,355);
   await act('notation');await act('notation');
  }
  await act('hear:correct');await page.waitForFunction(()=>!!playingBtn);
  await page.waitForFunction(()=>document.getElementById('mic-status')?.textContent==='示范中');
  await checkIcons();
  assert(await fn(()=>document.querySelector('.sing-answer .play path').getAttribute('d')===paths.stop));
  assert(await hasTrace(),'The singer’s line should remain visible during comparison');
  if(id===15)assert.equal(await page.locator('.recall-score .score').count(),1);
  await stopped();
  const count=await fn(()=>inputs.length);
  await act('sing-next');assert.equal(await fn(()=>session.answered),1);
  await act('settings');await historyBack();
  assert.equal(await page.locator('#mic-toggle').getAttribute('aria-pressed'),'false');
  assert.equal(await fn(()=>inputs.length),count);
  await touch.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34}});
  await resize(390,844);await portraitMic();
  const {x,y,width,height}=await page.locator('#mic-toggle').boundingBox();
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]});
  await page.waitForFunction(()=>document.querySelector('#mic-toggle').ariaPressed==='true');
  await page.waitForFunction(()=>document.querySelector('#live-note').textContent==='A4');
  await portraitMic();
  if(id===3)await snap('portrait-live');
  assert.equal(await fn(()=>inputs.length),count+1);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await stopped();
  await touch.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:0}});
  await resize(844,355);await stopped();
  assert(await hasTrace(),'Keep the trace when rotating the phone');
  await historyBack();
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
