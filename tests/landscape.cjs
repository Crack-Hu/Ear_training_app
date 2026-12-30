// Set LANDSCAPE_SHOTS to save all 844px views and samples from other sizes.
const fs=require('node:fs');
const folder=process.env.LANDSCAPE_SHOTS;
if(folder)fs.mkdirSync(__dirname+'/build/'+folder,{recursive:true});
require('./browser.cjs')(async({page,fn,assert,snap})=>{
 const issues=[];
 const cdp=await page.context().newCDPSession(page);
 const sizes=[[520,300],[568,320],[640,300],[667,375],[740,360],[780,360],[812,375,44],[844,355],[852,393,59],[915,412],[932,430,59],[960,540],[1024,768],[1366,768]];
 for(const [w,h,inset=0] of sizes){
  await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{left:inset,right:inset,bottom:inset?21:0}});
  await page.setViewportSize({width:w,height:h});
  await page.reload();
  await fn(()=>{
   // The test navigates directly through more than 100 views per viewport.
   history.pushState=()=>{};
   appearance.select('mint');appearance.select('light');
   autoPlay=()=>{session.seen=true;};
   let seed=2026;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
   window.drawScene=name=>{
    if(activeTool){activeTool.destroy();activeTool=null;}
    stopVoice();hush();session=draft=null;app.inert=false;menu();config=defaultConfig();
    config.autoNext=false;
    if(name.startsWith('dark-')){
     appearance.select('purple');appearance.select('dark');name=name.slice(5);
    }
    const [kind,mode]=name.split('-');
    if(kind==='home')return;
    if(kind==='theme'){openAppearance();return;}
    if(['piano','vocal','tuner','metronome'].includes(kind)){
     if(kind==='tuner')Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
      async getUserMedia(){
       if(mode==='denied')throw new DOMException('Denied','NotAllowedError');
       return audioContext().createMediaStreamDestination().stream;
      }
     }});
     openTool(kind);
     if(kind==='metronome'&&mode)document.querySelector('#metronome').shadowRoot.querySelector('#'+mode).click();
     if(kind==='vocal'&&mode){
      const phrase=app.querySelector('#phrase');phrase.selectedIndex=phrase.options.length-1;
      if(mode==='max')app.querySelector('#phrase-input').value='12345678'.repeat(4);
      if(mode==='invalid')app.querySelector('#phrase-input').value='';
      phrase.dispatchEvent(new Event('input',{bubbles:true}));
     }
     if(kind==='piano'&&mode)app.querySelector('#three-oct').click();
     return;
    }
    const id=kind==='pitch'?0:kind==='finder'?1:['long','blues','penta','all'].includes(kind)?25:+kind;
    if(kind==='finder')config.finder.enabled=true;
    if(kind==='pitch')config.m[0].pitchMode=true;
    if(kind==='long')Object.assign(config.m[25],{length:8,scale:CUSTOM_SCALE,custom:ALL.slice()});
    if(kind==='blues')Object.assign(config.m[25],{length:8,scale:9});
    if(kind==='penta')Object.assign(config.m[25],{scale:8});
    if(kind==='all')Object.assign(config.m[25],{scale:CUSTOM_SCALE,custom:ALL.slice()});
    if(mode==='auto'){config.autoNext=true;config.delay=30;}
    if(id===0)config.m[0].intervals=INTERVAL_ALL;
    if(id===2||id===3||id===15)config.m[id].length=8;
    if(id===7)Object.assign(config.m[id],{length:6,inversions:true,degrees:[0,1,2,3,4,5,6]});
    startModule(id);
    if(mode==='denied')app.querySelector('.hold-mic').dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true}));
    if(mode==='sheet'||mode==='custom'){
     openSettings();
     if(mode==='custom')overlay.querySelector('[data-key="scale"][data-val="'+CUSTOM_SCALE+'"]').click();
    }
    if(['wrong','right','auto','score','keys'].includes(mode)){
     const q=session.q,hit=mode==='right'||mode==='auto';
     const choice=x=>hit?x:q.indices.find(v=>v!==x);
     if(tap(q))grade(hit,judgeTaps(hit?[30,-51,12]:[90,215,-100],q.precision).detail);
     else if(q.findTonic){session.choice=60+(q.answer+(hit?0:1))%12;grade(hit);}
     else if(subjective(q)){session.revealed=true;render();}
     else if(isSeq(q)){session.choice=q.answer.map(choice);submitChoice();}
     else choose(choice(q.answer));
     if(mode==='score'||mode==='keys'){
      const modes=app.querySelector('.review-modes');
      modes.children[1].click();
      if(mode==='keys')modes.children[0].click();
     }
    }
   };
   window.measureScene=()=>{
    const root=app.querySelector('#metronome')?.shadowRoot||document;
    const pane=root.querySelector('dialog[open],.sheet')||root;
    const r=document.documentElement;
    const dx=r.scrollWidth-innerWidth,dy=r.scrollHeight-innerHeight;
    const edge=parseFloat(getComputedStyle(document.body).paddingLeft);
    const issues=[];
    if(app.querySelector('[data-tool=tuner] :is(.mic-dock,.tool-note,#listen-msg)'))issues.push('obsolete tuner controls');
    if(app.querySelector('.tip')||app.textContent.includes('听辨要点'))issues.push('obsolete tip');
    if(dx>1)issues.push('width+'+dx);
    if(pane!==root&&pane.scrollWidth>pane.clientWidth+1)issues.push('panel width');
    if(pane.matches?.('dialog[open]')&&pane.scrollHeight>pane.clientHeight+1)issues.push('dialog+'+(pane.scrollHeight-pane.clientHeight));
    if(pane===root&&dy>1)issues.push('height+'+dy);
    const review=pane.querySelector('.graded .response:has(.review-modes)');
    if(review&&review.scrollHeight>review.clientHeight+3)issues.push('review+'+(review.scrollHeight-review.clientHeight));
    const score=pane.querySelector('.singing-prompt .score');
    if(score&&(score.scrollHeight>score.clientHeight+1||score.querySelector('[role=img]').clientHeight<60))issues.push('score clipped');
    const nodes=pane.querySelectorAll('button,select,h1,h2,.scope,.tagv,.badge,.rh-top,.options,.compare,.review-legend,.between,.monitor-foot,.monitor-top,.sheet-columns,.piano-options,.mt strong,.piano-keys,.dock');
    for(const b of nodes){
     const rect=b.getBoundingClientRect();
     if(!rect.width||!rect.height||b.closest('#editor'))continue;
     const label=b.dataset.act||b.id||b.className||b.tagName;
     if(b.matches('.mic-dock button')&&(rect.width!==rect.height||rect.width<(b.matches('.hold-mic')?60:54)||
      b.textContent.trim()||!b.querySelector('svg')?.clientWidth||!b.getAttribute('aria-label')))issues.push('icon '+label);
     if(b.matches('.hold-mic')){
      if(Math.abs(rect.left+rect.width/2-innerWidth/4)>1||rect.bottom>innerHeight-16||rect.top<innerHeight*.5)issues.push('mic position');
      const play=pane.querySelector('.sing-answer'),next=pane.querySelector('[data-act="sing-next"]');
      if(play&&(play.getBoundingClientRect().right>=rect.left||next.getBoundingClientRect().left<=rect.right))issues.push('mic spacing');
     }
     if(rect.left<edge-1||rect.right>innerWidth-edge+1)issues.push('outside '+label);
     if(edge&&pane===root&&!b.closest('.graded>.response')&&rect.bottom>innerHeight-20)issues.push('inset '+label);
     if(b.scrollWidth>b.clientWidth+2&&!b.matches('select'))issues.push('clip '+label);
     if(pane===root&&!b.closest('.graded>.response')&&rect.bottom>innerHeight+1)issues.push('low '+label);
    }
    return [...new Set(issues)];
   };
  });
  const scenes=await fn(()=>[
   'home','theme','piano','piano-three','vocal','vocal-custom','vocal-max','vocal-invalid','tuner','tuner-denied',
   'metronome','metronome-typeText','metronome-speed','metronome-presets',
   ...[...MODULE_IDS,'pitch','finder','long'].flatMap(id=>[
    id+'-ask',id+'-sheet',...([3,13,23].includes(id)?[]:id===15?['15-right']:[id+'-wrong',id+'-right'])
   ]),
   '25-custom','long-score','long-keys','blues-ask','penta-ask','all-ask','3-denied','7-auto','long-auto',
   'dark-home','dark-3-ask','dark-25-custom','dark-long-wrong'
  ]);
  assert.equal(await fn(()=>parseFloat(getComputedStyle(document.body).paddingLeft)),inset);
  const row={};
  for(const name of scenes){
   const result=await fn(async n=>{
    drawScene(n);
    if(n.startsWith('tuner')){
     await new Promise(requestAnimationFrame);
     Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:undefined});
    }
    return measureScene();
   },name);
   if(result.length)row[name]=result.slice(0,5);
   if(folder&&w===844)await snap(folder+'/'+name);
   if(folder&&[520,640,780,812,852,1024].includes(w)&&['home','3-ask','7-wrong','long-ask','long-wrong','25-custom','metronome','vocal-custom','tuner'].includes(name))
    await snap(folder+'/'+w+'-'+name);
  }
  console.log(w+'x'+h,scenes.length+' views',JSON.stringify(row));
  if(Object.keys(row).length)issues.push([w,row]);
 }
 assert.deepEqual(issues,[]);
});
