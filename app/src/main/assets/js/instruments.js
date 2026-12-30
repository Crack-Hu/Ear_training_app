'use strict';

const toolList=[
 {id:'piano',name:'随身钢琴',icon:'piano'},
 {id:'metronome',name:'节拍器',icon:'metronome'},
 {id:'vocal',name:'自动练声',icon:'i3'},
 {id:'tuner',name:'调音器',icon:'tune'}
];
function toolStrip(){
 return '<nav class="tool-strip" aria-label="音乐工具">'+toolList.map(({id,name,icon},i)=>
  btn('tool:'+id,`<span class="tones${i%4}">${ic(icon,22)}</span>${name}`,'',`aria-label="${name}" title="${name}"`)
 ).join('')+'</nav>';
}

const hzFor=(midi,a4=440)=>a4*2**((midi-69)/12);
const isBlackKey=midi=>names[midi%12].includes('♭');
const keyLabelOptions=['无字','仅 C','全部'];
function keyLabel(midi,withOctave=false){
 if(config.keyLabels===0)return '';
 if(midi%12===0)return midiName(midi);
 if(config.keyLabels===1)return '';
 return withOctave?midiName(midi):names[midi%12];
}
function keyboardLayout(start,end,title,makeKey){
 const keys=numberRange(start,end),whites=keys.filter(n=>!isBlackKey(n)).length;
 const width=100/whites;
 let html='',white=0;
 for(const midi of keys){
  const black=isBlackKey(midi);
  const style=black?`style="left:${width*(white-.34)}%;width:${width*.68}%"`:'';
  html+=makeKey(midi,black?'black ':'',style);
  if(!black)white++;
 }
 return `<div class="piano-keys${whites>10?' compact-keys':''}" role="group" aria-label="${title}">${html}</div>`;
}
function instrumentKeys(start,end,highlight=[],rootNote=null){
 return keyboardLayout(start,end,'钢琴键盘',(midi,color,style)=>{
  const cls=color+(highlight.includes(midi)?'marked ':'')+(rootNote===midi?'root-note':'');
  return `<button type="button" class="${cls}" data-note="${midi}" aria-label="${midiName(midi)}" ${style}>${keyLabel(midi)}</button>`;
 });
}
function instrumentSelect(id,title,items,value){
 return `<label class="tool-field">${title}<select id="${id}">${items.map(([key,text])=>`<option value="${key}" ${key===value?'selected':''}>${text}</option>`).join('')}</select></label>`;
}
const numberRange=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
function pitchOptions(lo,hi){return numberRange(lo,hi).map(n=>[n,midiName(n)]);}

function mountInstrument(id,host){
 host.dataset.tool=id;
 const tool=toolList.find(t=>t.id===id);
 const keys=id==='piano'||id==='vocal';
 const keySettings=keys?`<label class="key-label-setting">键名<select aria-label="琴键音名">
   ${keyLabelOptions.map((name,i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>`:'<span class="circle"></span>';
 host.innerHTML=`<div class="between bar${keys?' keyboard-bar':''}">${circle('leave','back','返回练习列表')}<h2>${tool.name}</h2>${keySettings}</div><div class="tool-content"></div>`;
 const body=host.querySelector('.tool-content');
 if(keys){
  const select=host.querySelector('.key-label-setting select');
  select.value=config.keyLabels;
  select.onchange=()=>{
   config.keyLabels=Number(select.value);saveConfig();
   for(const key of body.querySelectorAll('.piano-keys [data-note]'))key.textContent=keyLabel(+key.dataset.note);
  };
 }
 const suspend=({piano:mountPocketPiano,vocal:mountWarmup,tuner:mountTuner})[id](body);
 return {suspend,resume:suspend.resume,destroy(){suspend();hush();}};
}

// Each pointer owns its voice. A quick tap may finish before the sample decodes.
function pianoHands(onNotes,sustaining=()=>false){
 const held=new Map(),voices=new Set();
 function showNotes(attack){
  onNotes([...new Set([...held.values()].map(h=>h.pitch))].sort((a,b)=>a-b),attack);
 }
 function silence(){
  for(const h of voices){h.cancelled=true;if(h.voice)releaseVoice(h.voice);}
  for(const h of held.values())h.key.classList.remove('pressed');
  held.clear();voices.clear();
 }
 function releasePedal(){
  const down=new Set(held.values());
  for(const h of voices)if(!down.has(h)){if(h.voice)releaseVoice(h.voice);else h.tapped=true;}
 }
 function lift(pointer){
  const h=held.get(pointer);if(!h)return;
  held.delete(pointer);
  if(![...held.values()].some(v=>v.key===h.key))h.key.classList.remove('pressed');
  showNotes(false);
  if(!sustaining()){
   const release=()=>{if(!h.cancelled&&h.voice)releaseVoice(h.voice);};
   if(h.voice)setTimeout(release,Math.max(0,130-(performance.now()-h.time)));
   else h.tapped=true;
  }
 }
 async function press(pointer,key){
  if(held.get(pointer)?.key===key)return;
  lift(pointer);if(!key)return;
  const pitch=Number(key.dataset.note),h={key,pitch};
  held.set(pointer,h);voices.add(h);key.classList.add('pressed');showNotes(true);
  try{
   const ctx=audioContext();
   if(ctx.state!=='running')await ctx.resume();
   const sample=nearestSample(pianoSamples(),pitch),buffer=await loadSample(ctx,sample);
   if(h.cancelled)return;
   h.time=performance.now();
   h.voice=pianoVoice(sample,buffer,pitch,ctx.currentTime,h.tapped ? .17 : 3,PIANO_GAIN);
   h.voice.node.addEventListener('ended',()=>voices.delete(h),{once:true});
  }catch(e){voices.delete(h);if(!h.cancelled)toast('钢琴音源暂时无法播放。');}
 }
 return {held,press,lift,releasePedal,silence};
}

// A single horizontal drag pans the keyboard. Multiple fingers play independently.
function mountPocketPiano(body){
 const whites=numberRange(36,96).filter(n=>!isBlackKey(n));
 let start=7,count=2,sustain=false,gesture=null,lastNotes=[],preload;
 const limit=()=>whites.length-1-count*7;
 try{sustain=localStorage.getItem('tingjie.sustain')==='on';}catch{}
 const {held,press,lift,releasePedal,silence}=pianoHands(showNotes,()=>sustain);
 body.innerHTML=`<div class="hero tool-hero piano-display" role="status" aria-atomic="true">
  <span class="tag" id="piano-kind">当前音</span>
  <div class="piano-name"><strong id="piano-current"></strong><span id="piano-quality"></span></div>
  <p id="piano-hz">左右滑动换音域</p></div>
  <div class="between octave-bar"><button class="circle white" id="lower" aria-label="降低八度">−</button><strong id="pitch-range" title="左右拖动音域"></strong><button class="circle white" id="higher" aria-label="升高八度">+</button></div>
  <div id="pocket"></div>
  <div class="row piano-options"><div class="tabs mode-switch"><button id="one-oct">一组</button><button id="two-oct">两组</button><button id="three-oct">三组</button></div>
  <button class="pale" id="sustain" aria-pressed="false">延音</button><button class="pale" id="mute-piano">止音</button></div>
  `;
 const $=id=>body.querySelector('#'+id);
 const keyboard=$('pocket');
 function markKeys(){
  for(const key of keyboard.querySelectorAll('[data-note]'))
   key.classList.toggle('last-note',lastNotes.includes(+key.dataset.note));
 }
 function showNotes(pitches,attack){
  // Releases change the held keys, but must not replace a chord with its last finger.
  if(!attack)return;
  lastNotes=pitches;
  markKeys();
  const match=identifyChord(pitches);
  const span=pitches.length===2?pitches[1]-pitches[0]:0;
  const interval=!span?'':intervals[span]||Math.floor(span/12)+' 个八度'+(span%12?' + '+intervals[span%12]:'');
  const single=pitches.length===1;
  $('piano-kind').textContent=match?'和弦':interval?'音程':'当前音';
  $('piano-current').textContent=match?.symbol||interval||(single?midiName(pitches[0]):pitches.length?'未匹配和弦':'');
  $('piano-quality').textContent=match?.quality||'';
  $('piano-current').classList.toggle('long-name',$('piano-current').textContent.length>6);
  const notes=match?.notes||pitches.map(midiName);
  $('piano-hz').textContent=single?hzFor(pitches[0]).toFixed(1)+' Hz':
   notes.length?notes.join(' · '):'左右滑动换音域';
 }
 function stop(){
  if(gesture?.dragging)renderKeys();
  gesture=null;
  silence();
 }
 function rangeLabel(){
  $('lower').disabled=start===0;$('higher').disabled=start===limit();
  $('pitch-range').textContent=midiName(whites[start])+' – '+midiName(whites[start+count*7]);
 }
 function renderKeys(){
  start=Math.max(0,Math.min(start,limit()));
  rangeLabel();
  keyboard.innerHTML=instrumentKeys(whites[start],whites[start+count*7]);
  markKeys();
  // Spread decoding across frames so a first chord doesn't wait for several samples.
  cancelAnimationFrame(preload);
  const samples=pianoSamples();
  const pending=samples.filter(s=>!s.p&&s.key>=whites[start]-1&&s.key<=whites[start+count*7]+1);
  function warm(){
   if(!keyboard.isConnected||!pending.length)return;
   loadSample(audioContext(),pending.shift()).catch(()=>{});
   if(pending.length)preload=requestAnimationFrame(warm);
  }
  preload=requestAnimationFrame(warm);
 }
 function draw(){
  stop();renderKeys();
  for(const [n,key] of [[1,'one-oct'],[2,'two-oct'],[3,'three-oct']]){
   $(key).classList.toggle('chosen',count===n);$(key).setAttribute('aria-pressed',count===n);
  }
 }
 function keyAt(x,y){
  const key=document.elementFromPoint(x,y)?.closest('[data-note]');
  if(key&&keyboard.contains(key))return key;
  // The narrow seams between white keys belong to the closest white key.
  const rect=keyboard.getBoundingClientRect();
  if(x<rect.left||x>=rect.right||y<rect.top||y>=rect.bottom)return null;
  const index=Math.floor((x-rect.left)*(count*7+1)/rect.width);
  return keyboard.querySelector('[data-note="'+whites[start+index]+'"]');
 }
 function begin(e){
  const onKeys=e.currentTarget===keyboard;
  if(e.button!==0||(!onKeys&&(held.size||gesture)))return;
  if(e.pointerType==='touch')e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  if(held.size||gesture){
   // A second contact locks out panning until all the fingers are up.
   const g=gesture;
   gesture=null;
   if(g?.dragging){
    renderKeys();
    if(g.onKeys)press(g.id,keyAt(g.lastX,g.lastY));
   }
  }else{
   gesture={id:e.pointerId,onKeys,x:e.clientX,y:e.clientY,from:start,previous:lastNotes,
    unit:keyboard.clientWidth/(count*7+1),dragging:false};
  }
  if(onKeys)press(e.pointerId,keyAt(e.clientX,e.clientY));
 }
 function move(e){
  const g=gesture;
  if(g?.id===e.pointerId){
   const dx=e.clientX-g.x;
   g.lastX=e.clientX;g.lastY=e.clientY;
   if(!g.dragging){
    const threshold=g.onKeys?Math.max(20,Math.min(34,g.unit*.55)):8;
    if(Math.abs(dx)<threshold||Math.abs(dx)<1.4*Math.abs(e.clientY-g.y))return;
    silence();g.dragging=true;
    showNotes(g.previous,true);
    // Only mount the full keyboard while panning. Snap back to whole keys on release.
    keyboard.innerHTML=instrumentKeys(36,96);
    markKeys();
    keyboard.firstElementChild.style.width=whites.length*g.unit+'px';
    keyboard.firstElementChild.setAttribute('aria-hidden','true');
   }
   const pos=Math.max(0,Math.min(limit(),g.from-dx/g.unit));
   keyboard.firstElementChild.style.transform=`translate3d(${-pos*g.unit}px,0,0)`;
   if(start!==Math.round(pos)){start=Math.round(pos);rangeLabel();}
  }else if(held.has(e.pointerId)){
   const key=keyAt(e.clientX,e.clientY);
   if(key)press(e.pointerId,key);
  }
 }
 function end(e){
  if(gesture?.id===e.pointerId){
   if(gesture.dragging)renderKeys();
   gesture=null;
  }
  lift(e.pointerId);
 }
 for(const area of [keyboard,$('pitch-range')]){
  area.onpointerdown=begin;area.onpointermove=move;
  area.onpointerup=area.onpointercancel=end;
  area.onlostpointercapture=e=>{if(e.target===area)end(e);};
  area.oncontextmenu=e=>e.preventDefault();
 }
 // The pocket piano plays from pointer events and never needs a touch-generated
 // click. Cancel the browser's hold gesture at its source on this surface only.
 if(window.PointerEvent)keyboard.addEventListener('touchstart',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
 keyboard.onclick=e=>{
  if(e.detail&&window.PointerEvent)return;
  const key=e.target.closest('[data-note]');if(key){press('click',key);lift('click');}
 };
 $('lower').onclick=()=>{start-=7;draw();};$('higher').onclick=()=>{start+=7;draw();};
 $('one-oct').onclick=()=>{count=1;draw();};$('two-oct').onclick=()=>{count=2;draw();};
 $('three-oct').onclick=()=>{count=3;draw();};
 function syncPedal(){
  $('sustain').setAttribute('aria-pressed',sustain);
  $('sustain').textContent=sustain?'延音开':'延音关';
 }
 syncPedal();
 $('mute-piano').onclick=stop;
 $('sustain').onclick=()=>{
  sustain=!sustain;syncPedal();
  try{localStorage.setItem('tingjie.sustain',sustain?'on':'off');}catch{}
  if(!sustain)releasePedal();
 };
 draw();return stop;
}

// Use the same clock as the scheduled piano samples for the moving highlight.
function toolPlayer(){
 let frame,active=null,serial=0;
 function stop(){
  serial++;cancelAnimationFrame(frame);
  if(active){
   const {button,label,reset}=active;active=null;hush();
   button.innerHTML=label;button.classList.remove('running');reset();
  }
 }
 async function play(button,events,show,reset){
  const same=active?.button===button;stop();if(same)return;
  const ticket=serial;
  active={button,label:button.innerHTML,reset};
  button.innerHTML=ic('stop',19)+'停止';button.classList.add('running');
  let start;
  const ok=await hear(events,null,t=>{start=t;});
  if(ticket!==serial)return;
  if(!ok){stop();return;}
  let index=0,next=start;
  function tick(){
   if(ticket!==serial)return;
   while(ac.currentTime>=next){
    if(index>=events.length){stop();return;}
    const ev=events[index++];show(ev,index);
    next+=ev.duration+ev.gap;
   }
   frame=requestAnimationFrame(tick);
  }
  tick();
 }
 return {play,stop};
}


const warmupPatterns=[
 ['五音上下行','123454321'],['三度型','1324354654321'],['琶音型','1358531'],
 ['八度扩展型','135878531'],['完整音阶','123456787654321'],['自定义简谱','']
];
function buildWarmup({root,pattern,direction,steps,rest,bpm,cue,cueGap=0}){
 if(cue&&!validCueGap(cueGap))return {error:'和弦间隔须为 0 到 10 秒。'};
 pattern=pattern.replace(/\s/g,'');
 if(!/^[0-8]{1,32}$/.test(pattern)||!/[1-8]/.test(pattern))return {error:'请写 1 到 32 个数字，至少包含一个音。'};
 const beat=60/bpm,events=[],offsets=numberRange(0,steps);
 if(direction==='back')offsets.push(...offsets.slice(0,-1).reverse());
 offsets.forEach((offset,group)=>{
  const key=root+(direction==='down'?-offset:offset);
  const add=(pitches,index,length=1,gap=0)=>events.push({group,key,index,pitches,duration:beat*length,gap});
  if(cue)add([key,key+4,key+7],-1,2,cueGap);
  [...pattern].forEach((n,i)=>add(n==='0'?[]:[key+scales[0].notes[n-1]],i));
  if(rest&&group<offsets.length-1)add([],-2,rest);
 });
 const pitches=events.flatMap(e=>e.pitches),lo=Math.min(...pitches),hi=Math.max(...pitches);
 if(lo<RANGE_LO||hi>RANGE_HI)return {error:'超出 C2 – C7，请调整起音或移调范围。'};
 return {pattern,events,groups:offsets.length,range:midiName(lo)+' – '+midiName(hi)};
}

function mountWarmup(body){
 const player=toolPlayer(),$=id=>body.querySelector('#'+id);
 body.innerHTML=`<div class="hero tool-hero">
  <div class="between"><span class="tag" id="vocal-current"></span><span id="vocal-range"></span></div>
  <div id="vocal-phrase"></div></div>
  <div class="tool-fields vocal-fields">
   ${instrumentSelect('phrase','音型',warmupPatterns.map(([name],i)=>[i,name]),0)}
   ${instrumentSelect('start-note','起音',pitchOptions(36,84),60)}
   <label class="tool-field wide" id="custom-phrase" hidden>简谱 · 8 高音，0 休止<input type="text" maxlength="48" value="1358531" inputmode="numeric" autocomplete="off" id="phrase-input"></label>
   <div class="wide" id="vocal-keys"></div>
   ${instrumentSelect('move','每组移调', [['up','逐半音升'],['down','逐半音降'],['back','升后返回']],'up')}
   ${instrumentSelect('distance','移调范围',numberRange(0,12).map(n=>[n,n?n+' 个半音':'不移调']),3)}
   ${instrumentSelect('break-time','组间休息',numberRange(0,8).map(n=>[n,n+' 拍']),2)}
   <label class="tool-field">速度 <output id="bpm-now"></output><input type="range" min="50" max="180" value="100" id="vocal-tempo"></label>
   <div class="wide cue">
    <label class="row"><input type="checkbox" id="chord-cue" checked>先弹大三和弦</label>
    <label class="row">间隔<input type="number" aria-label="和弦后间隔秒数" inputmode="decimal" min="0" max="10" step="0.01" id="warmup-gap" value="${config.warmupGap}">秒</label>
   </div>
  </div>
  <div class="dock"><button class="big" id="warmup-play">${ic('play',18)}开始练声</button></div>`;
 body.insertBefore($('vocal-keys'),body.querySelector('.dock'));
 const play=$('warmup-play');
 let plan;
 function reset(){
  $('vocal-current').textContent=plan.error||'起音 '+$('start-note').selectedOptions[0].textContent+' · 共 '+plan.groups+' 组';
  for(const b of $('vocal-phrase').children)b.classList.remove('now');
 }
 function refresh(){
  player.stop();releaseKey();
  const root=+$('start-note').value,bpm=+$('vocal-tempo').value,preset=warmupPatterns[+$('phrase').value][1];
  $('custom-phrase').hidden=!!preset;
  $('bpm-now').textContent=bpm+' BPM';
  const base=Math.min(72,root-root%12);
  $('vocal-keys').innerHTML=instrumentKeys(base,base+12,[],root);
  const cue=$('chord-cue').checked,cueGap=$('warmup-gap').valueAsNumber;
  $('warmup-gap').disabled=!cue;
  if(cue&&validCueGap(cueGap)&&cueGap!==config.warmupGap){
   config.warmupGap=cueGap;saveConfig();
  }
  plan=buildWarmup({root,bpm,pattern:preset||$('phrase-input').value,direction:$('move').value,
   steps:+$('distance').value,rest:+$('break-time').value,cue,cueGap});
  $('vocal-phrase').innerHTML=[...(plan.pattern||'')].map(n=>`<b>${n}</b>`).join('');
  $('vocal-range').textContent=plan.range?'音域 '+plan.range:'';
  play.disabled=!!plan.error;reset();
 }
 function show(ev){
  const pos=ev.index===-1?'和弦':ev.index===-2?'休息':ev.pitches.length?midiName(ev.pitches[0]):'休止';
  $('vocal-current').textContent=`第 ${ev.group+1} / ${plan.groups} 组 · ${pos}`;
  [...$('vocal-phrase').children].forEach((b,i)=>b.classList.toggle('now',i===ev.index));
 }
 $('vocal-keys').onclick=e=>{
  const key=e.target.closest('[data-note]');if(!key)return;
  $('start-note').value=key.dataset.note;refresh();previewKey(+key.dataset.note);
 };
 body.oninput=refresh;
 play.onclick=()=>player.play(play,plan.events,show,reset);
 refresh();return player.stop;
}


// YIN cumulative mean normalized difference. Analyse a short local buffer only.
function estimatePitch(samples,rate){
 // Subsample the comparison points, but keep single-sample lags for high notes.
 const stride=Math.max(1,Math.round(rate/11025));
 const n=Math.floor(samples.length/(2*stride)),limit=Math.min(n*stride-1,Math.ceil(rate/50)+1);
 let power=0;
 for(let i=0;i<n;i++)power+=samples[i*stride]**2;
 if(power<n*.008**2)return null;
 const diff=new Float32Array(limit+1);
 let total=0;
 for(let lag=1;lag<=limit;lag++){
  let sum=0;
  for(let i=0;i<n;i++){
   const d=samples[i*stride]-samples[i*stride+lag];
   sum+=d*d;
  }
  total+=sum;diff[lag]=total?sum*lag/total:1;
  const k=lag-1;
  if(k>=Math.floor(rate/2300)&&diff[k]<.14&&diff[k]<=diff[k-1]&&diff[k]<diff[lag]){
   const shift=(diff[k-1]-diff[lag])/(2*(diff[k-1]+diff[lag]-2*diff[k]));
   return rate/(k+shift);
  }
 }
 return null;
}
function tuningFor(freq,a4=440){
 const midi=69+12*Math.log2(freq/a4),note=Math.round(midi);
 return {note,cents:Math.round(100*(midi-note))};
}
// A pending permission request can finish after the user releases a key or leaves the tool.
function createPitchInput(period,onState,onSample){
 let stream,source,analyser,frame,serial=0,active=false;
 function stop(reason=''){
  if(!active)return;
  active=false;
  serial++;cancelAnimationFrame(frame);
  stream?.getTracks().forEach(track=>{track.onended=null;track.stop();});
  source?.disconnect();analyser?.disconnect();source=stream=analyser=null;
  onState(reason?'error':'off',reason);
 }
 async function start(){
  if(active||document.hidden)return;
  active=true;
  hush();
  if(!navigator.mediaDevices?.getUserMedia){stop('当前页面无法使用麦克风。');return;}
  const ticket=++serial;
  onState('pending');
  try{
   const ctx=audioContext();
   if(ctx.state!=='running')await ctx.resume();
   if(serial!==ticket)return;
   const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   if(serial!==ticket||document.hidden){
    input.getTracks().forEach(t=>t.stop());
    if(serial===ticket)stop();
    return;
   }
   stream=input;
   stream.getAudioTracks()[0].onended=()=>{if(serial===ticket)stop('麦克风已断开。');};
   source=ctx.createMediaStreamSource(stream);analyser=ctx.createAnalyser();
   analyser.fftSize=ctx.sampleRate>64000?8192:4096;
   source.connect(analyser);
   const samples=new Float32Array(analyser.fftSize);
   function readPitch(){
    analyser.getFloatTimeDomainData(samples);
    return estimatePitch(samples,ctx.sampleRate);
   }
   let last=-Infinity;
   function update(now){
    if(serial!==ticket)return;
    if(now-last>=period){last=now;onSample(now,readPitch,ctx);}
    frame=requestAnimationFrame(update);
   }
   onState('on');update(performance.now());
  }catch(e){
   if(serial!==ticket)return;
   if(e.name==='NotAllowedError'){
    stop('未获麦克风权限，请在系统或浏览器设置中允许。');
   }else stop('未能连接麦克风，请检查设备。');
  }
 }
 return {start,stop};
}
function mountMicrophone(button,period,onState,onSample){
 let held=null;
 const input=createPitchInput(period,display,onSample);
 button.innerHTML=ic('i3',23);
 function display(state,reason=''){
  if(state==='off'||state==='error'){
   held=null;
   window.removeEventListener('blur',suspend);
   window.removeEventListener('pointerup',release);
   window.removeEventListener('pointercancel',release);
  }
  const labels={pending:'正在连接麦克风',on:'松开结束收音',off:'按住收音',error:'按住重试收音'};
  button.ariaLabel=labels[state];
  button.classList[held!==null?'add':'remove']('running');
  button.ariaPressed=String(held!==null);
  onState(state,reason);
 }
 function suspend(){input.stop();}
 function release(event){if(event.pointerId===held)suspend();}
 function start(id){
  if(held!==null||document.hidden)return;
  held=id;
  window.addEventListener('blur',suspend);
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  return input.start();
 }
 button.onpointerdown=e=>{
  if(e.button!==0||e.isPrimary===false||held!==null)return;
  e.preventDefault();
  if(e.isTrusted)button.setPointerCapture?.(e.pointerId);
  return start(e.pointerId);
 };
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
 button.oncontextmenu=e=>e.preventDefault();
 button.onkeydown=e=>{
  if(e.key!==' '&&e.key!=='Enter')return;
  e.preventDefault();
  if(!e.repeat)return start(e.key);
 };
 button.onkeyup=e=>{if(e.key===held){e.preventDefault();suspend();}};
 button.onblur=()=>{if(typeof held==='string')suspend();};
 display('off');
 return suspend;
}
function mountTuner(body){
 const $=id=>body.querySelector('#'+id);
 body.innerHTML=`<div class="hero tool-hero tuner">
  <span class="tag" id="tune-hint">等待调音</span><strong id="tune-note">—</strong><p id="tune-hz">— Hz</p>
  <div class="gauge"><span id="needle" hidden></span></div>
  <div class="between gauge-label"><span>−50</span><span>0 音分</span><span>+50</span></div>
  </div>
  <div class="tool-fields">
   ${instrumentSelect('standard','标准音 A4',numberRange(430,450).map(n=>[n,n+' Hz']),440)}
   ${instrumentSelect('reference','参考音',pitchOptions(36,96),69)}
  </div>
  <button class="pale" id="play-ref"></button>`;
 const reference=$('play-ref');
 function show(freq,hint='请持续唱或弹一个音'){
  $('needle').hidden=!freq;
  if(!freq){
   $('tune-hint').textContent=hint;
   $('tune-note').textContent='—';$('tune-hz').textContent='— Hz';return;
  }
  const {note,cents}=tuningFor(freq,+$('standard').value);
  $('tune-note').textContent=midiName(note);
  $('tune-hz').textContent=freq.toFixed(1)+' Hz';
  $('tune-hint').textContent=(Math.abs(cents)<=5?'音准正确':cents<0?'偏低':'偏高')+' · '+(cents>0?'+':'')+cents+' 音分';
  $('needle').style.left=(50+cents)+'%';
 }
 function onState(state,reason){
  if(state!=='on')show(null,reason||(state==='pending'?'正在连接麦克风…':'等待调音'));
 }
 const refHz=()=>hzFor(+$('reference').value,+$('standard').value);
 function updateRef(){
  releaseKey();reference.innerHTML=ic('play',16)+'听参考音 '+midiName(+$('reference').value)+' · '+refHz().toFixed(1)+' Hz';
 }
 reference.onclick=async()=>{
  releaseKey();const ticket=previewToken;
  try{
   const ctx=audioContext();
   if(ctx.state!=='running')await ctx.resume();
   if(ticket!==previewToken)return;
   const node=ctx.createOscillator(),vol=ctx.createGain(),t=ctx.currentTime,level=.24;
   node.frequency.value=refHz();node.connect(vol);vol.connect(playbackOutputs(ctx).direct);
   vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(level,t+.02);
   vol.gain.setValueAtTime(level,t+1.35);vol.gain.linearRampToValueAtTime(0,t+1.5);
   node.onended=()=>{node.disconnect();vol.disconnect();if(previewVoice?.node===node)previewVoice=null;};
   node.start(t);node.stop(t+1.5);previewVoice={node,vol};
  }catch(e){toast('无法播放参考音，请检查音频设备。');}
 };
 body.onchange=updateRef;updateRef();
 // Ignore the reference and the brief tail remaining in the analyser's buffer.
 let resumeAt=0;
 const input=createPitchInput(75,onState,(now,readPitch)=>{
  if(previewVoice){resumeAt=now+180;show(null,'正在播放参考音');}
  else if(now>=resumeAt)show(readPitch());
 });
 input.stop.resume=input.start;
 input.start();
 return input.stop;
}
