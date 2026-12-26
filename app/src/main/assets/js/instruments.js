'use strict';

const toolList=[
 {id:'piano',name:'随身钢琴',icon:'piano'},
 {id:'metronome',name:'节拍器',icon:'metronome'},
 {id:'vocal',name:'自动练声',icon:'i3'},
 {id:'tuner',name:'调音器',icon:'tune'},
 {id:'dictionary',name:'音阶与和弦字典',short:'乐理字典',icon:'book'}
];
function toolStrip(){
 return '<nav class="tool-strip" aria-label="音乐工具">'+toolList.map(({id,name,short,icon},i)=>
  btn('tool:'+id,`<span class="tones${i%4}">${ic(icon,22)}</span>${short||name}`,'',`aria-label="${name}" title="${name}"`)
 ).join('')+'</nav>';
}

const hzFor=(midi,a4=440)=>a4*2**((midi-69)/12);
const isBlackKey=midi=>names[midi%12].includes('♭');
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
  const name=names[midi%12];
  const cls=color+(highlight.includes(midi)?'marked ':'')+(rootNote===midi?'root-note':'');
  return `<button type="button" class="${cls}" data-note="${midi}" aria-label="${midiName(midi)}" ${style}>${name==='C'?midiName(midi):name}</button>`;
 });
}
function instrumentSelect(id,title,items,value){
 return `<label class="tool-field">${title}<select id="${id}">${items.map(([key,text])=>`<option value="${key}" ${key===value?'selected':''}>${text}</option>`).join('')}</select></label>`;
}
const numberRange=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
function pitchOptions(lo,hi){return numberRange(lo,hi).map(n=>[n,midiName(n)]);}

function mountInstrument(id,host){
 const tool=toolList.find(t=>t.id===id);
 host.innerHTML=`<div class="between bar">${circle('leave','back','返回练习列表')}<h2>${tool.name}</h2><span class="circle"></span></div><div class="tool-content"></div>`;
 const body=host.querySelector('.tool-content');
 const suspend=({piano:mountPocketPiano,vocal:mountWarmup,tuner:mountTuner,dictionary:mountDictionary})[id](body);
 return {suspend,destroy(){suspend();hush();}};
}

// Map each pointer to its own sample, including glissandos and chords.
function mountPocketPiano(body){
 let start=60,count=1,sustain=false;
 const held=new Map(),voices=new Set();
 body.innerHTML=`<div class="hero tool-hero">
  <span class="tag">当前音</span><strong id="piano-current">—</strong><p id="piano-hz">按下琴键，听听它的音高</p></div>
  <div class="between octave-bar"><button class="circle white" id="lower" aria-label="降低八度">−</button><strong id="pitch-range"></strong><button class="circle white" id="higher" aria-label="升高八度">+</button></div>
  <div id="pocket"></div>
  <div class="row piano-options"><div class="tabs mode-switch"><button id="one-oct">一组</button><button id="two-oct">两组</button></div>
  <button class="pale" id="sustain" aria-pressed="false">延音</button><button class="pale" id="mute-piano">止音</button></div>
  <p class="tool-note">可以滑动弹奏，也可以同时按下多个琴键。打开延音后，松手会保留钢琴的余音。</p>`;
 const $=id=>body.querySelector('#'+id);
 function showNotes(){
  const pitches=[...new Set([...held.values()].map(h=>h.pitch))].sort((a,b)=>a-b);
  if(!pitches.length)return;
  $('piano-current').textContent=pitches.map(midiName).join('  ');
  $('piano-hz').textContent=pitches.map(n=>hzFor(n).toFixed(1)).join(' · ')+' Hz';
 }
 function stop(){
  for(const h of voices){h.cancelled=true;if(h.voice)releaseVoice(h.voice);}
  held.clear();voices.clear();
  $('piano-current').textContent='—';$('piano-hz').textContent='按下琴键，听听它的音高';
  for(const b of body.querySelectorAll('.pressed'))b.classList.remove('pressed');
 }
 function draw(){
  stop();
  start=Math.max(36,Math.min(start,96-count*12));
  $('lower').disabled=start===36;$('higher').disabled=start+count*12===96;
  $('pitch-range').textContent=midiName(start)+' – '+midiName(start+count*12);
  $('pocket').innerHTML=instrumentKeys(start,start+count*12);
  for(const [n,key] of [[1,'one-oct'],[2,'two-oct']]){
   $(key).classList.toggle('chosen',count===n);$(key).setAttribute('aria-pressed',count===n);
  }
 }
 function lift(pointer){
  const h=held.get(pointer);if(!h)return;
  held.delete(pointer);
  if(![...held.values()].some(v=>v.key===h.key))h.key.classList.remove('pressed');
  showNotes();
  if(!sustain){
   const release=()=>{if(!h.cancelled&&h.voice)releaseVoice(h.voice);};
   if(h.voice)setTimeout(release,Math.max(0,130-(performance.now()-h.time)));
   else h.tapped=true;
  }
 }
 async function press(pointer,key){
  if(held.get(pointer)?.key===key)return;
  lift(pointer);if(!key)return;
  const pitch=Number(key.dataset.note),h={key,pitch};
  held.set(pointer,h);voices.add(h);key.classList.add('pressed');showNotes();
  try{
   const ctx=audioContext();
   if(ctx.state!=='running')await ctx.resume();
   const sample=nearestSample(pianoSamples(),pitch),buffer=await loadSample(ctx,sample);
   if(h.cancelled)return;
   h.time=performance.now();
   h.voice=pianoVoice(sample,buffer,pitch,ctx.currentTime,h.tapped ? .17 : 3,.58);
   h.voice.node.addEventListener('ended',()=>voices.delete(h),{once:true});
  }catch(e){voices.delete(h);if(!h.cancelled)toast('钢琴音源暂时无法播放。');}
 }
 const keyboard=$('pocket');
 keyboard.onpointerdown=e=>{
  const key=e.target.closest('[data-note]');if(!key||e.button!==0)return;
  keyboard.setPointerCapture(e.pointerId);press(e.pointerId,key);
 };
 keyboard.onpointermove=e=>{
  if(!held.has(e.pointerId))return;
  const key=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-note]');
  if(key&&keyboard.contains(key))press(e.pointerId,key);
 };
 keyboard.onpointerup=keyboard.onpointercancel=keyboard.onlostpointercapture=e=>lift(e.pointerId);
 keyboard.onclick=e=>{
  if(e.detail&&window.PointerEvent)return;
  const key=e.target.closest('[data-note]');if(key){press('click',key);lift('click');}
 };
 $('lower').onclick=()=>{start-=12;draw();};$('higher').onclick=()=>{start+=12;draw();};
 $('one-oct').onclick=()=>{count=1;draw();};$('two-oct').onclick=()=>{count=2;draw();};
 $('mute-piano').onclick=stop;
 $('sustain').onclick=()=>{
  sustain=!sustain;$('sustain').setAttribute('aria-pressed',sustain);
  if(!sustain)for(const h of voices)if(h.voice&&![...held.values()].includes(h))releaseVoice(h.voice);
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
function buildWarmup({root,pattern,direction,steps,rest,bpm,cue}){
 pattern=pattern.replace(/\s/g,'');
 if(!/^[0-8]{1,32}$/.test(pattern)||!/[1-8]/.test(pattern))return {error:'请写 1 到 32 个数字，至少包含一个音。'};
 const beat=60/bpm,events=[],offsets=numberRange(0,steps);
 if(direction==='back')offsets.push(...offsets.slice(0,-1).reverse());
 offsets.forEach((offset,group)=>{
  const key=root+(direction==='down'?-offset:offset);
  const add=(pitches,index,length=1)=>events.push({group,key,index,pitches,duration:beat*length,gap:0});
  if(cue)add([key,key+4,key+7],-1,2);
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
   <label class="tool-field wide" id="custom-phrase" hidden>简谱 · 8 是高音 Do，0 是休止<input type="text" maxlength="48" value="1358531" inputmode="numeric" autocomplete="off" id="phrase-input"></label>
   <div class="wide" id="vocal-keys"></div>
   ${instrumentSelect('move','每组移调', [['up','逐半音升'],['down','逐半音降'],['back','升后返回']],'up')}
   ${instrumentSelect('distance','移调范围',numberRange(0,12).map(n=>[n,n?n+' 个半音':'不移调']),3)}
   ${instrumentSelect('break-time','组间休息',numberRange(0,8).map(n=>[n,n+' 拍']),2)}
   <label class="tool-field">速度 <output id="bpm-now"></output><input type="range" min="50" max="180" value="100" id="vocal-tempo"></label>
   <label class="wide row cue"><input type="checkbox" id="chord-cue" checked>每组先弹大三和弦</label>
  </div>
  <div class="dock"><button class="big" id="warmup-play">${ic('play',18)}开始练声</button></div>`;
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
  plan=buildWarmup({root,bpm,pattern:preset||$('phrase-input').value,direction:$('move').value,
   steps:+$('distance').value,rest:+$('break-time').value,cue:$('chord-cue').checked});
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


const dictionaryScales=[...scales,...bluesScales];
const dictionaryRoots=['C','C♯','D♭','D','D♯','E♭','E','F','F♯','G♭','G','G♯','A♭','A','A♯','B♭','B'];
const accidental=n=>(n<0?'♭':'♯').repeat(Math.abs(n));
function dictionaryNotes(root,chord,type,inversion=0){
 const letters='CDEFGAB',base=letters.indexOf(root[0]),alter=root.endsWith('♯')?1:root.endsWith('♭')?-1:0;
 const pc=diatonic[base]+alter,tonic=(pc<6?60:48)+pc;
 const intervals=chord?shapes[type]:dictionaryScales[type].notes;
 const degrees=chord?[0,2,4,6,10]:[
  [0,2,3,4,4,6,7],[0,1,2,2,4,5,7],[0,2,3,4,6,7],[0,1,2,4,5,7]
 ][type-scales.length]||numberRange(0,7);
 const natural=n=>diatonic[n%7]+12*Math.floor(n/7);
 return intervals.map((interval,i)=>{
  const degree=degrees[i],letter=base+degree;
  return {pitch:tonic+interval+(i<inversion?12:0),name:letters[letter%7]+accidental(pc+interval-natural(letter)),
   degree:accidental(interval-natural(degree))+(degree+1),root:i===0};
 }).sort((a,b)=>a.pitch-b.pitch);
}

function mountDictionary(body){
 const player=toolPlayer(),$=id=>body.querySelector('#'+id);
 let chord=false,notes,scaleType=0,chordType=0;
 body.innerHTML=`<div class="tabs mode-switch"><button id="scale-tab">音阶</button><button id="chord-tab">和弦</button></div>
  <div class="tool-fields dict-fields">
   ${instrumentSelect('dict-root','调 / 根音',dictionaryRoots.map(n=>[n,n]),'C')}
   <div id="dict-types"></div><div class="wide" id="dict-inv"></div>
  </div>
  <div class="dict-card"><h3 id="dict-title"></h3><div id="dict-notes"></div><p id="dict-info" class="tool-note"></p></div>
  <div id="dict-keys"></div>
  <div class="dock"><button class="big" id="play-main"></button><button class="pale" id="play-alt"></button></div>`;
 function highlight(pitches=[]){
  for(const b of body.querySelectorAll('[data-note]'))b.classList.toggle('pressed',pitches.includes(+b.dataset.note));
 }
 function draw(resetInversion){
  player.stop();releaseKey();
  const type=+$('dict-type').value,root=$('dict-root').value;
  if(chord)chordType=type;else scaleType=type;
  const shape=chord&&shapes[type],canInvert=chord&&shape.length<=4;
  if(resetInversion){
   $('dict-inv').hidden=!canInvert;
   $('dict-inv').innerHTML=canInvert?instrumentSelect('inv','转位',shape.map((_,i)=>[i,invFull(i)]),0):'';
  }
  const inv=canInvert?+$('inv').value:0;
  notes=dictionaryNotes(root,chord,type,inv);
  const tonic=notes.find(n=>n.root).pitch,lo=notes[0].pitch,hi=notes[notes.length-1].pitch;
  // Keep one octave when possible and include a white key on both edges.
  let start=lo-lo%12,end=start+12;
  if(hi>end){
   start=lo-(isBlackKey(lo)?1:0);
   end=Math.max(start+12,hi+(isBlackKey(hi)?1:0));
  }
  $('dict-title').textContent=chord?root+suffix[type]+(inv?'/'+notes[0].name:'')+' · '+qualities[type]:root+' '+dictionaryScales[type].name;
  $('dict-notes').innerHTML=notes.map(n=>`<button data-note="${n.pitch}" class="${n.root?'root-note':''}"><small>${n.degree}</small>${n.name}</button>`).join('');
  $('dict-info').textContent=chord?chordInfo[type]:dictionaryScales[type].info;
  $('dict-keys').innerHTML=instrumentKeys(start,end,notes.map(n=>n.pitch),tonic);
  for(const n of notes){
   const key=$('dict-keys').querySelector('[data-note="'+n.pitch+'"]');
   key.textContent=n.name;key.setAttribute('aria-label',n.name);
  }
 }
 function switchType(isChord){
  player.stop();chord=isChord;
  for(const [id,selected] of [['scale-tab',!chord],['chord-tab',chord]]){
   $(id).classList.toggle('chosen',selected);$(id).setAttribute('aria-pressed',selected);
  }
  $('dict-types').innerHTML=instrumentSelect('dict-type',chord?'和弦类型':'音阶类型',
   (chord?qualities:dictionaryScales.map(s=>s.name)).map((name,i)=>[i,name]),chord?chordType:scaleType);
  $('play-main').innerHTML=ic('play',18)+(chord?'柱式':'上行');
  $('play-alt').innerHTML=ic('play',18)+(chord?'分解':'下行');
  draw(true);
 }
 function play(button,alt){
  const pitches=notes.map(n=>n.pitch);
  if(!chord&&alt)pitches.reverse();
  const events=chord&&!alt?[{pitches,duration:1.8,gap:0}]:
   pitches.map((pitch,i)=>({pitches:[pitch],duration:i===pitches.length-1 ? .8 : .4,gap:0}));
  player.play(button,events,ev=>highlight(ev.pitches),()=>highlight());
 }
 $('play-main').onclick=e=>play(e.currentTarget,false);
 $('play-alt').onclick=e=>play(e.currentTarget,true);
 $('scale-tab').onclick=()=>switchType(false);$('chord-tab').onclick=()=>switchType(true);
 body.onchange=e=>draw(e.target.id==='dict-type');
 body.onclick=e=>{
  const key=e.target.closest('[data-note]');if(!key)return;
  player.stop();previewKey(+key.dataset.note);
 };
 switchType(false);return player.stop;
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
function tuningFor(freq,a4){
 const midi=69+12*Math.log2(freq/a4),note=Math.round(midi);
 return {note,cents:Math.round(100*(midi-note))};
}
function mountTuner(body){
 const $=id=>body.querySelector('#'+id);
 body.innerHTML=`<div class="hero tool-hero tuner">
  <span class="tag" id="tune-hint">等待调音</span><strong id="tune-note">—</strong><p id="tune-hz">— Hz</p>
  <div class="gauge"><span id="needle" hidden></span></div>
  <div class="between gauge-label"><span>−50</span><span>0 音分</span><span>+50</span></div>
  </div>
  <button class="big" id="listen"></button>
  <p class="tool-note" id="listen-msg" role="status"></p>
  <div class="tool-fields">
   ${instrumentSelect('standard','标准音 A4',numberRange(430,450).map(n=>[n,n+' Hz']),440)}
   ${instrumentSelect('reference','参考音',pitchOptions(36,96),69)}
   <button class="wide pale" id="play-ref"></button>
  </div>`;
 let stream,source,analyser,frame,serial=0,busy=false;
 const listen=$('listen'),message=$('listen-msg'),reference=$('play-ref');
 const hint='点「开始调音」后才会使用麦克风。声音只在本机分析，不保存、不上传。';
 function show(freq){
  $('needle').hidden=!freq;
  if(!freq){
   $('tune-hint').textContent=stream?'请持续唱或弹一个音':'等待调音';
   $('tune-note').textContent='—';$('tune-hz').textContent='— Hz';return;
  }
  const {note,cents}=tuningFor(freq,+$('standard').value);
  $('tune-note').textContent=midiName(note);
  $('tune-hz').textContent=freq.toFixed(1)+' Hz';
  $('tune-hint').textContent=(Math.abs(cents)<=5?'音准正确':cents<0?'偏低':'偏高')+' · '+(cents>0?'+':'')+cents+' 音分';
  $('needle').style.left=(50+cents)+'%';
 }
 function stop(){
  serial++;busy=false;cancelAnimationFrame(frame);releaseKey();
  if(stream)for(const track of stream.getTracks())track.stop();
  source?.disconnect();analyser?.disconnect();source=stream=analyser=null;
  listen.innerHTML=ic('i3',19)+'开始调音';listen.classList.remove('running');
  reference.disabled=false;message.textContent=hint;show(null);
 }
 async function start(){
  if(busy){stop();return;}
  if(!navigator.mediaDevices?.getUserMedia){
   message.textContent='当前页面无法使用麦克风。可以先播放参考音，或在支持麦克风的安全页面中打开。';return;
  }
  releaseKey();busy=true;const ticket=++serial;
  listen.innerHTML=ic('stop',18)+'取消';listen.classList.add('running');
  reference.disabled=true;message.textContent='请允许使用麦克风，或点取消。';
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
   stream.getAudioTracks()[0].onended=()=>{if(serial===ticket)stop();};
   source=ctx.createMediaStreamSource(stream);analyser=ctx.createAnalyser();
   analyser.fftSize=ctx.sampleRate>64000?8192:4096;
   source.connect(analyser);
   listen.innerHTML=ic('stop',18)+'停止调音';
   message.textContent='指针在左边表示偏低，在右边表示偏高。对准中线即可。';
   const samples=new Float32Array(analyser.fftSize);
   let last=-100;
   function update(now){
    if(serial!==ticket)return;
    if(now-last>=75){
     last=now;analyser.getFloatTimeDomainData(samples);show(estimatePitch(samples,ctx.sampleRate));
    }
    frame=requestAnimationFrame(update);
   }
   update(0);
  }catch(e){
   if(serial!==ticket)return;
   stop();
   message.textContent=e.name==='NotAllowedError'?'未获麦克风权限。可在系统或浏览器设置中允许，也可以直接听参考音。':'未能读取麦克风，请检查设备是否可用。仍可播放参考音。';
  }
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
   const node=ctx.createOscillator(),vol=ctx.createGain(),t=ctx.currentTime;
   node.frequency.value=refHz();node.connect(vol);vol.connect(ctx.destination);
   vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(.16,t+.02);
   vol.gain.setValueAtTime(.16,t+1.35);vol.gain.linearRampToValueAtTime(0,t+1.5);
   node.onended=()=>{node.disconnect();vol.disconnect();if(previewVoice?.node===node)previewVoice=null;};
   node.start(t);node.stop(t+1.5);previewVoice={node,vol};
  }catch(e){toast('无法播放参考音，请检查音频设备。');}
 };
 listen.onclick=start;body.onchange=updateRef;
 stop();updateRef();return stop;
}
