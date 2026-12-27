'use strict';

const metronomeNotation=(()=>{
 // [written duration, sound, optional tuplet]. Keep the written value when changing the ratio.
 const quarter=120;
 const durationNames={480:'全音符',240:'二分音符',120:'四分音符',60:'八分音符',30:'十六分音符',15:'三十二分音符'};
 const dottedBase=new Map();
 for(const [ticks,name] of Object.entries(durationNames)){
  const dotted=Number(ticks)*1.5;
  dottedBase.set(dotted,Number(ticks));
  durationNames[dotted]='附点'+name
 }
 const tupletNames={3:'三连音',5:'五连音'};
 function duration([ticks,,tuplet]){
  return tuplet===3?ticks*2/3:tuplet===5?ticks*4/5:ticks
 }
 function toggleMark(note,mark){
  if(mark==='.')note[0]=dottedBase.get(note[0])??note[0]*1.5;
  else if(note[2]===mark)note.pop();
  else note[2]=mark
 }
 function eraseBefore(notes,cursor){
  if(!cursor)return 0;
  const note=notes[cursor-1];
  if(note[2]===5||note[2]===3)note.pop();
  else if(dottedBase.has(note[0]))note[0]=dottedBase.get(note[0]);
  else notes.splice(--cursor,1);
  return cursor
 }
 const examples=[
  ['四拍',[[120,0],[120,1],[120,1],[120,1]]],
  ['律动',[[60,0],[60,2],[120,1],[30,0],[30,3],[60,2],[60,1],[60,2]]],
  ['反拍',[[60,0],[60,1],[60,3],[60,1],[60,0],[60,1],[60,3],[60,1]]],
  ['三连音',[0,2,2,1,3,2,0,2,2,1,2,2].map(s=>[60,s,3])],
  ['3+3+2',[[60,0],[60,2],[60,2],[60,0],[60,2],[60,2],[60,0],[60,2]]],
  ['摇摆',[0,1,0,1].flatMap(s=>[[120,s,3],[60,2,3]])]
 ];
 const copy=list=>list.map(n=>n.slice());
 const total=list=>list.reduce((n,note)=>n+duration(note),0);
 function beats(ticks){
  const part=ticks%quarter,whole=Math.floor(ticks/quarter);
  if(!part)return whole+' 拍';
  const gcd=(a,b)=>b?gcd(b,a%b):a;
  const d=gcd(part,quarter);
  return (whole?whole+' ':'')+(part/d)+'/'+(quarter/d)+' 拍'
 }
 // Import saved patterns from the earlier beat editor without changing the original records.
 function fromLegacy(rows){
  const lengths=[[120],[60,60],[40,40,40],[30,30,30,30],[90,30],[30,90],[30,30,60],[60,30,30],[30,60,30],[80,40],[24,24,24,24,24]];
  if(!Array.isArray(rows))return;
  const list=[];
  for(const r of rows){
   if(!Array.isArray(r)||!Number.isInteger(r[0]))return;
   const durations=lengths[r[0]];
   if(!durations||durations.length!==r.length-1)return;
   durations.forEach((d,i)=>list.push([d,r[i+1]]))
  }
  return list
 }
 function restore(data){
  if(!data||!Number.isInteger(data.bpm)||data.bpm<30||data.bpm>240)return;
  const list=data.notes??fromLegacy(data.rows);
  if(!Array.isArray(list))return;
  // Older versions stored the sounding length alone for these three values.
  const old={24:[30,5],40:[60,3],80:[120,3]},restored=[];
  for(const note of list){
   if(!Array.isArray(note)||!(note.length===2||note.length===3))return;
   const [ticks,s,n]=note;
   if(!Number.isFinite(ticks)||!Number.isInteger(s)||s<0||s>3)return;
   if(note.length===2&&old[ticks])restored.push([old[ticks][0],s,old[ticks][1]]);
   else if(durationNames[ticks]&&(note.length===2||n===3||n===5))restored.push(note);
   else return
  }
  return {bpm:data.bpm,notes:restored,name:data.name}
 }
 // Duration numbers and common Unicode notes allow pasting an entire phrase.
 const durationCodes={1:480,2:240,4:120,8:60,16:30,32:15};
 function parseRhythm(text,previous){
  const glyphs={'𝅝':'1','𝅗𝅥':'2','𝅘𝅥':'4','♩':'4','𝅘𝅥𝅮':'8','♪':'8','♫':'8 8','♬':'16 16','𝅘𝅥𝅯':'16','𝅘𝅥𝅰':'32','𝄻':'r1','𝄼':'r2','𝄽':'r4','𝄾':'r8','𝄿':'r16'};
  const tokens=Array.from(text.normalize('NFKC').toLowerCase(),c=>glyphs[c]?' '+glyphs[c]+' ':c).join('').split(/[\s,，、|]+/).filter(Boolean);
  if(!tokens.length)throw Error('请先输入音符。');
  const list=previous?[previous.slice()]:[];
  for(const token of tokens){
   if(token==='.'||token==='3'||token==='5'){
    if(!list.length)throw Error('请先输入一个音符，再标记 '+token+'。');
    toggleMark(list.at(-1),token==='.'?'.':Number(token));
    continue
   }
   const m=/^(r?)(1|2|4|8|16|32)(\.?)$/.exec(token);
   const ticks=m&&durationCodes[m[2]];
   if(!ticks)throw Error('无法识别「'+token+'」，请用空格分隔时值。');
   list.push([ticks,m[1]?3:0]);
   if(m[3])toggleMark(list.at(-1),'.')
  }
  return list
 }
 return {quarter,durationNames,dottedBase,tupletNames,duration,toggleMark,eraseBefore,examples,copy,total,beats,restore,parseRhythm};
})();

function mountMetronome(host,context,leave){
 const root=host.attachShadow({mode:'open'});
 root.append(document.getElementById('metronomeView').content.cloneNode(true));
 const $=id=>root.getElementById(id);
 const listeners=new AbortController();
 const bind=(target,type,handler)=>target.addEventListener(type,handler,{signal:listeners.signal});
 if(leave){
  $('home').hidden=false;$('home').onclick=leave;$('wave').remove()
 }
 // Android's back gesture and the close buttons unwind the same history entry.
 function openPanel(dialog){
  dialog.showModal();
  if(leave)history.pushState({metronomePanel:true},'')
 }
 function closePanel(dialog){
  if(leave)history.back();else dialog.close()
 }
 function dismissPanel(){
  const dialog=root.querySelector('dialog[open]');
  if(!dialog)return false;
  dialog.close();return true
 }
 const tones=['底鼓','木鱼','沙锤','休止'];
 const {quarter,durationNames,dottedBase,tupletNames,duration,toggleMark,eraseBefore,examples,copy,total,beats,restore,parseRhythm}=metronomeNotation;
 const key='tingjie.metronome.demo.v3',libraryKey='tingjie.metronome.presets.v3';
 function read(k){
  try{return JSON.parse(localStorage.getItem(k)??localStorage.getItem(k.replace('.v3','.v2'))??localStorage.getItem(k.replace('.v3','.v1')))}catch{return null}
 }
 const data=restore(read(key)),stored=read(libraryKey);
 let library=Array.isArray(stored)?stored.map(restore).filter(p=>p&&p.notes.length&&typeof p.name==='string'):[];
 let bpm=data?.bpm??96,notes=data?.notes??[[120,0],[60,2],[60,1],[120,0],[60,2],[60,3]],taps=[];
 let cursor=notes.length,offsets=[],lengthTicks=0;
 const saved=[];
 function persist(){try{localStorage.setItem(key,JSON.stringify({bpm,notes}))}catch{}}
 function backup(){saved.push({notes:copy(notes),cursor});if(saved.length>60)saved.shift()}
 function makeButton(label,action,cls=''){
  const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);b.onclick=action;return b
 }
 function dot(tone){
  const el=document.createElement('i');el.className='dot s'+tone;el.setAttribute('aria-hidden','true');return el
 }
 function symbol(ticks,silent=false,tuplet=0,beamed=false){
  const base=dottedBase.get(ticks)??ticks;
  const flags=base>=120?0:base===60?1:base===30?2:3;
  let shape='';
  if(silent){
   if(base>=240)shape='<path d="M5 19H30" stroke="currentColor"/><rect x="10" y="'+(base===480?19:13)+'" width="15" height="6"/>';
   else if(!flags)shape='<path d="M14 4l8 9-5 5 5 7q-13-6-5 8-10-7-3-12l5 1-8-9 6-4Z"/>';
   else{
    shape='<path d="M23 6L15 32" stroke="currentColor" stroke-width="2.2"/>';
    for(let i=0;i<flags;i++)shape+='<g transform="translate('+(-2.5*i)+' '+(i*8)+')"><circle cx="13" cy="9" r="3.5"/><path d="M13 12q5 2 10-6" fill="none" stroke="currentColor" stroke-width="2.2"/></g>'
   }
  }else{
   const head=base===480?17:13;
   shape='<ellipse cx="'+head+'" cy="27" rx="6" ry="4.1" transform="rotate(-22 '+head+' 27)"'+(base>=240?' stroke="currentColor" stroke-width="2.4" fill="none"':'')+'/>';
   if(base!==480)shape+='<path d="M18 26V3" stroke="currentColor" stroke-width="1.9"/>';
   if(!beamed)for(let i=0;i<flags;i++)shape+='<path transform="translate(0 '+(i*5)+')" d="M18 3q1 4 6 7 5 3 1 10 1-7-7-9Z"/>'
  }
  if(base!==ticks)shape+='<circle cx="29" cy="23" r="2"/>';
  if(tuplet&&!beamed)shape+='<text x="0" y="11" font-size="13" font-weight="650">'+tuplet+'</text>';
  return '<svg viewBox="0 0 35 36" fill="currentColor" aria-hidden="true">'+shape+'</svg>'
 }
 function keepVisible(el){
  const box=$('editor'),x=el.offsetLeft;
  if(x<box.scrollLeft+4)box.scrollLeft=x-4;
  else if(x+el.offsetWidth>box.scrollLeft+box.clientWidth-4)box.scrollLeft=x+el.offsetWidth-box.clientWidth+4
 }
 function move(to,scroll=true){
  cursor=Math.min(notes.length,Math.max(0,to));
  $('left').disabled=$('erase').disabled=cursor===0;
  $('right').disabled=cursor===notes.length;
  $('augment').disabled=cursor===0;
  $('augment').setAttribute('aria-pressed',String(dottedBase.has(notes[cursor-1]?.[0])));
  for(const n of [3,5]){
   const key=$('tuplet'+n);
   key.disabled=cursor===0;
   key.setAttribute('aria-pressed',String(notes[cursor-1]?.[2]===n))
  }
  $('editor').querySelector('.before,.after')?.classList.remove('before','after');
  const target=$('editor').children[cursor?cursor-1:0];
  if(target){
   target.classList.add(cursor?'after':'before');
   if(scroll)keepVisible(target)
  }
 }
 function groupLength(i,offset){
  const [ticks,s,tuplet]=notes[i];
  if((!tuplet&&s===3)||![60,30,15].includes(ticks))return 0;
  const count=tuplet||Math.floor((quarter-offset%quarter)/ticks);
  let n=1;
  // Rests occupy a tuplet slot so the next group still starts on the right note.
  while(n<count&&notes[i+n]?.[0]===ticks&&notes[i+n][2]===tuplet&&(tuplet||notes[i+n][1]!==3))n++;
  return n<2||(tuplet&&n!==count)?0:n
 }
 function draw(scroll=true){
  const box=$('editor'),left=box.scrollLeft;
  let start=0,end=0,beamed=false;
  box.replaceChildren();lengthTicks=0;offsets=[];
  notes.forEach(([ticks,s,tuplet],i)=>{
   if(i>=end){
    start=i;end=i+groupLength(i,lengthTicks);
    beamed=i<end&&!notes.slice(i,end).some(note=>note[1]===3)
   }
   const span=duration(notes[i]);
   offsets.push(lengthTicks);lengthTicks+=span;
   const name=(tupletNames[tuplet]||'')+durationNames[ticks].replace('音符',s===3?'休止符':'音符');
   const b=makeButton('第'+(i+1)+'个音，'+name+'，'+tones[s]+'，切换为'+tones[(s+1)%4],()=>{
    backup();notes[i][1]=(s+1)%4;
    changed(false);
    if(!playing)preview(notes[i][1])
   },'s'+s);
   b.innerHTML=symbol(ticks,s===3,i<end?0:tuplet,beamed);
   if(i<end){
    const join=document.createElement('i'),middle=i===(start+end-1)/2;
    join.className=beamed?'beam':'bracket';
    if(i===start)join.classList.add('first');
    if(i===end-1)join.classList.add('last');
    if(middle)join.classList.add('middle');
    if(beamed&&ticks<=30)join.classList.add(ticks===15?'triple':'double');
    b.append(join);
    if(tuplet&&middle){
     const number=document.createElement('span');number.className='tuplet';
     number.textContent=end-start;b.append(number)
    }
   }
   b.style.setProperty('--weight',Math.sqrt(span/quarter));
   box.append(b)
  });
  box.scrollLeft=left;
  $('beats').textContent=beats(lengthTicks);
  $('undo').disabled=!saved.length;
  $('clear').disabled=$('toggle').disabled=!notes.length;
  $('saveForm').hidden=!notes.length;
  move(cursor,scroll)
 }
 function changed(scroll=true){
  const previousLength=lengthTicks;
  draw(scroll);persist();
  if(!lengthTicks)stop();
  else if(playing)reschedule(bpm,previousLength)
 }
 function insert(list,from=cursor){
  backup();notes=notes.slice(0,from).concat(list,notes.slice(cursor));cursor=from+list.length;changed()
 }
 function write(ticks,sound=0){
  insert([[ticks,sound]]);
  if(!playing)preview(sound)
 }
 function modifyPrevious(mark){
  if(!cursor)return;
  backup();toggleMark(notes[cursor-1],mark);changed()
 }
 function erase(){
  if(!cursor)return;
  backup();cursor=eraseBefore(notes,cursor);changed()
 }
 $('left').onclick=()=>move(cursor-1);
 $('right').onclick=()=>move(cursor+1);
 $('erase').onclick=erase;
 $('clear').onclick=()=>{backup();notes=[];cursor=0;changed()};
 $('undo').onclick=()=>{
  if(!saved.length)return;
  ({notes,cursor}=saved.pop());changed()
 };
 for(const d of [480,240,120,60,30,15,'.',3,5,-120,-60]){
  if(d==='.'||tupletNames[d]){
   const label='切换光标前音符的'+(d==='.'?'附点':tupletNames[d]+'标记');
   const b=makeButton(label,()=>modifyPrevious(d),'group');
   b.id=d==='.'?'augment':'tuplet'+d;b.title=label;
   b.innerHTML=d==='.'?'<svg viewBox="0 0 34 36" fill="currentColor" aria-hidden="true"><circle cx="17" cy="18" r="4"/></svg>':symbol(quarter,false,d);
   $('pad').append(b);continue
  }
  const ticks=Math.abs(d),s=d<0?3:0;
  const label=durationNames[ticks].replace('音符',s?'休止符':'音符');
  const b=makeButton('输入'+label,()=>write(ticks,s),s?'rest':'');
  b.title=label;
  b.innerHTML=symbol(ticks,s===3);
  $('pad').append(b)
 }
 function insertPhrase(text){
  // A leading modifier may change the previous note. Validate before committing.
  const from=cursor?cursor-1:0;
  insert(parseRhythm(text,notes[cursor-1]),from)
 }
 function typePhrase(){
  $('notation').value='';$('textError').textContent='';
  openPanel($('entry'));$('notation').focus()
 }
 $('typeText').onclick=typePhrase;
 $('useText').onclick=()=>{
  try{
   insertPhrase($('notation').value);closePanel($('entry'))
  }catch(e){$('textError').textContent=e.message}
 };
 bind(document,'paste',e=>{
  if(root.querySelector('dialog[open]')||e.composedPath()[0].matches?.('input,textarea'))return;
  const text=e.clipboardData.getData('text/plain');
  if(!text)return;
  try{
   insertPhrase(text);e.preventDefault()
  }catch{typePhrase();$('notation').value=text;e.preventDefault()}
 });
 tones.forEach((t,i)=>{
  const b=makeButton('试听'+t,()=>preview(i));b.append(dot(i),t);$('legend').append(b)
 });
 root.querySelectorAll('dialog').forEach(d=>{
  d.oncancel=e=>{e.preventDefault();closePanel(d)};
  d.querySelector('.close').onclick=()=>closePanel(d);
  d.onclick=e=>{if(e.target===d&&e.clientY<d.getBoundingClientRect().top)closePanel(d)}
 });
 function applyPreset(list){
  backup();notes=copy(list);cursor=notes.length;closePanel($('bank'));changed()
 }
 function saveLibrary(){
  try{localStorage.setItem(libraryKey,JSON.stringify(library));$('storageMsg').textContent=''}
  catch{$('storageMsg').textContent='浏览器未允许本地保存，本次打开期间仍可使用。'}
 }
 function renderBank(){
  $('library').replaceChildren();$('savedList').replaceChildren();
  examples.forEach(([label,list])=>{
   const b=makeButton(label,()=>applyPreset(list));
   b.setAttribute('aria-pressed',String(JSON.stringify(notes)===JSON.stringify(list)));
   const pic=document.createElement('div');pic.className='mini';
   for(const [ticks,s,tuplet] of list){
    const el=document.createElement('i');el.className='s'+s;
    el.innerHTML=symbol(ticks,s===3,tuplet);pic.append(el)
   }
   b.append(pic,label);$('library').append(b)
  });
  library.forEach((p,i)=>{
   const r=document.createElement('div');r.className='between';
   const load=makeButton('加载'+p.name,()=>{applyPreset(p.notes);setTempo(p.bpm)});
   load.textContent=p.name+' · '+beats(total(p.notes))+' · '+p.bpm+' BPM';
   const del=makeButton('移除'+p.name,()=>{
    if(del.textContent==='移除'){del.textContent='确认移除';return}
    library.splice(i,1);saveLibrary();renderBank()
   });
   del.textContent='移除';r.append(load,del);$('savedList').append(r)
  })
 }
 $('presets').onclick=()=>{renderBank();openPanel($('bank'))};
 $('saveForm').onsubmit=e=>{
  e.preventDefault();const name=$('saveName').value.trim();
  if(!name)return;
  if(library.some(p=>p.name===name)){$('storageMsg').textContent='已保存同名节奏，请换个名字。';return}
  library.unshift({name,bpm,notes:copy(notes)});saveLibrary();renderBank();$('saveName').value='';
  if(!$('storageMsg').textContent)$('storageMsg').textContent='已保存「'+name+'」'
 };
 function tempoUI(){
  $('bpm').value=bpm;$('range').value=bpm;$('speedText').textContent=bpm;
  $('slower').disabled=bpm===30;$('faster').disabled=bpm===240
 }
 $('speed').onclick=()=>{openPanel($('speeds'));$('bpm').select()};
 $('doneSpeed').onclick=()=>{closePanel($('speeds'))};
 function setTempo(v){
  const old=bpm;
  if(Number.isFinite(v))bpm=Math.min(240,Math.max(30,Math.round(v)));
  tempoUI();persist();if(playing&&old!==bpm)reschedule(old)
 }
 $('bpm').onchange=e=>setTempo(e.target.valueAsNumber);
 $('bpm').onfocus=e=>e.target.select();
 $('bpm').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
 $('range').oninput=e=>setTempo(e.target.valueAsNumber);
 $('slower').onclick=()=>setTempo(bpm-1);$('faster').onclick=()=>setTempo(bpm+1);
 $('tap').onclick=()=>{
  const t=performance.now();
  if(taps.length&&t-taps.at(-1)>2100)taps=[];
  taps.push(t);if(taps.length>6)taps.shift();
  if(taps.length>1)setTempo(60000*(taps.length-1)/(t-taps[0]));
  $('tap').textContent='再敲一下';clearTimeout(tapTimer);
  tapTimer=setTimeout(()=>$('tap').textContent='敲击测速',2100)
 };
 // Generate three short percussion samples once. A rest never creates an audio node.
 let audio,samples,tapTimer,playing=false,interval,frame,previewNode,serial=0;
 let anchorTime=0,anchorTick=0,scheduledTo=0,highlight=-1;
 const queued=new Set(),playIcon=$('transport').getAttribute('d');
 function percussion(ac,kind){
  const rate=ac.sampleRate,length=[.19,.092,.115][kind],level=[1.25,1.45,1.8][kind];
  const buf=ac.createBuffer(1,Math.ceil(rate*length),rate),a=buf.getChannelData(0);
  let previous=0;
  for(let i=0;i<a.length;i++){
   const t=i/rate,x=2*Math.PI*t,noise=2*Math.random()-1;
   const env=Math.min(1,t/.0015,(a.length-1-i)/(.009*rate));
   if(kind===0){
    const phase=2*Math.PI*(81*t+2.8*(1-Math.exp(-t*51)));
    a[i]=env*(.65*Math.exp(-24*t)*(Math.sin(phase)+.27*Math.sin(phase*2))+.17*noise*Math.exp(-290*t))
   }else if(kind===1){
    a[i]=env*.44*(Math.sin(x*905)+.45*Math.sin(x*1430)+.15*noise)*Math.exp(-57*t)
   }else{
    a[i]=env*.215*(noise-previous)*Math.exp(-31*t)*Math.min(1,t/.009)
   }
   a[i]*=level;
   previous=noise
  }
  return buf
 }
 async function ready(){
  if(!audio){
   audio=context?context():new (window.AudioContext||window.webkitAudioContext)();
   samples=[0,1,2].map(s=>percussion(audio,s))
  }
  if(audio.state!=='running')await audio.resume();
  if(audio.state!=='running')throw Error('audio unavailable');
  $('notice').textContent=''
 }
 function trigger(s,time){
  if(s===3)return;
  const src=audio.createBufferSource();
  src.buffer=samples[s];src.connect(playbackOutputs(audio).direct);
  const event={time,src};queued.add(event);
  src.onended=()=>{queued.delete(event);src.disconnect()};
  src.start(time);return src
 }
 function cancelFrom(t){
  for(const e of queued)if(e.time>=t){e.src.stop();queued.delete(e)}
 }
 function failed(){
  stop();$('notice').textContent='无法启动音频，请用支持 Web Audio 的浏览器打开。'
 }
 async function preview(s){
  const id=++serial;
  if(previewNode)previewNode.stop();
  if(s===3)return;
  try{await ready();if(id===serial&&!playing)previewNode=trigger(s,audio.currentTime)}
  catch{if(id===serial)failed()}
 }
 // All offsets are exact multiples of half a tick, including dotted 32nd notes.
 function eventsBetween(from,to,emit){
  if(!lengthTicks||to<=from)return;
  for(let base=Math.floor(Math.max(0,from)/lengthTicks)*lengthTicks;base<to;base+=lengthTicks){
   for(const [i,offset] of offsets.entries()){
    const pos=base+offset;
    if(pos>=to)break;
    if(pos>=from&&notes[i][1]!==3)emit(pos,notes[i][1])
   }
  }
 }
 function position(t,speed=bpm){return anchorTick+(t-anchorTime)*speed*quarter/60}
 function schedule(){
  if(!playing)return;
  const now=audio.currentTime;
  const from=Math.max(scheduledTo,position(now)),to=position(now+.105);
  eventsBetween(from,to,(pos,s)=>trigger(s,anchorTime+(pos-anchorTick)*60/(quarter*bpm)));
  scheduledTo=to
 }
 function reschedule(previousBpm,previousLength=lengthTicks){
  if(!lengthTicks){stop();return}
  const t=Math.max(anchorTime,audio.currentTime+.006);
  let cut=position(t,previousBpm)%previousLength;
  if(cut>=lengthTicks)cut=0;
  cancelFrom(t);
  anchorTime=t;anchorTick=cut;scheduledTo=cut;clearMark();
  schedule()
 }
 function mark(){
  const t=position(audio.currentTime);
  if(t>=0){
   const tick=t%lengthTicks;
   let i=offsets.length-1;
   while(i>0&&tick<offsets[i])i--;
   if(highlight!==i){
    clearMark();highlight=i;
    const note=$('editor').children[i];
    note.classList.add('active');
    keepVisible(note)
   }
   $('pulse').style.transform='scaleX('+(tick/lengthTicks)+')'
  }
  if(playing)frame=requestAnimationFrame(mark)
 }
 function clearMark(){
  $('editor').querySelector('.active')?.classList.remove('active');
  highlight=-1
 }
 function stop(){
  serial++;playing=false;
  clearInterval(interval);cancelAnimationFrame(frame);cancelFrom(-Infinity);clearMark();
  $('pulse').style.transform='scaleX(0)';
  $('transport').setAttribute('d',playIcon);$('toggle').setAttribute('aria-label','开始播放')
 }
 async function start(){
  if(!lengthTicks)return;
  const id=++serial;
  try{
   await ready();if(id!==serial||!lengthTicks)return;
   cancelFrom(-Infinity);playing=true;anchorTime=audio.currentTime+.05;anchorTick=0;scheduledTo=0;
   $('transport').setAttribute('d','M8 6H13V26H8Z M19 6H24V26H19Z');$('toggle').setAttribute('aria-label','停止播放');
   schedule();interval=setInterval(schedule,23);mark()
  }catch{if(id===serial)failed()}
 }
 $('toggle').onclick=()=>playing?stop():start();
 bind(document,'keydown',e=>{
  if(root.querySelector('dialog[open]')||e.composedPath()[0].matches?.('input,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(leave&&e.key==='Escape'){e.preventDefault();leave();return}
  const shortcuts={'1':480,'2':240,'4':120,'8':60,s:30};
  const k=e.key.toLowerCase();
  if(Object.hasOwn(shortcuts,k))write(shortcuts[k]);
  else if(k==='.'||k==='3'||k==='5'){if(!e.repeat)modifyPrevious(k==='.'?'.':Number(k))}
  else if(k==='arrowleft')move(cursor-1);
  else if(k==='arrowright')move(cursor+1);
  else if(k==='backspace')erase();
  else if(k===' '&&!e.repeat&&e.target===document.body)$('toggle').click();
  else return;
  e.preventDefault()
 });
 bind(window,'pagehide',stop);
 bind(document,'visibilitychange',()=>{if(document.hidden)stop()});
 draw();tempoUI();
 return {dismissPanel,destroy(){listeners.abort();stop();clearTimeout(tapTimer)}}
}
