'use strict';

function sightPitch(q){
 const ref=q.reference??-1;
 if(ref===-3)return null;
 if(ref===-2)return nearestBase(q.k,[0],q.lo,q.hi,q.base)??nearestBase(q.k,[0],RANGE_LO,RANGE_HI,q.base);
 if(ref===-1)return q.base+diatonic[q.answer[0]-1];
 return ref;
}
function sightSelect(value,cls=''){
 const option=(n,label)=>`<option value="${n}" ${value===n?'selected':''}>${label}</option>`;
 return `<select class="${cls}" data-sight aria-label="视唱参考音">
  ${option(-1,'谱面首音')}${option(-2,'调式主音')}${option(-3,'不播放')}
  <optgroup label="指定参考音">${midiOptions(value)}</optgroup>
 </select>`;
}
function singingTargets(q){
 if(q.id===13)return [q.base+(q.dir===1?-1:1)*q.answer];
 if(q.id===23)return [q.base+shapes[q.type][q.role]];
 return q.answer.map(d=>q.base+diatonic[d-1]);
}
function singingView(q,s){
 const sight=q.id===3,first=sight||q.id===13,targets=singingTargets(q);
 const cue=sight?sightPitch(q):q.base;
 const label=sight?'听 '+midiName(cue??targets[0]):q.id===13?'听起音 '+midiName(q.base):q.id===15?'重听音组':'重听和弦';
 const intro=sight?`<div class="sight-label"><strong>首音 ${midiName(targets[0])}</strong><small>${q.answer[0]} · ${degreeNames[q.answer[0]-1]}</small></div>${score(q)}`:
  `<h1>${q.title}</h1><p class="helper">${q.id===15?'听完后按音组的节奏模唱。':q.id===13?'听完起音后，唱出目标音。':'听完和弦后，唱出指定的和弦音。'}</p>`;
 return `<div class="prompt singing-prompt">${intro}
  ${q.id===15?`<div class="recall-score">${s.revealed?score(q):''}</div>`:''}
  <div class="cue-row">${sight?`<label>参考音 ${sightSelect(q.reference)}</label>`:''}
   ${cue==null?'':btn('hear:'+(first?'first':'ask'),ic('listen',17)+label,'pale cue-play')}</div>
 </div>
 <div class="response singing-response">
  <div class="pitch-monitor">
   <div class="monitor-top"><span id="mic-status" role="status"></span><small>每格 1 个半音</small>
    <strong id="live-note">—</strong><span id="live-hz">— Hz</span></div>
   <div class="trace-space"><canvas id="pitch-trace" role="img" aria-label="目标音高和实时演唱音高，纵轴每格一个半音"></canvas></div>
   <div class="monitor-foot"><span>目标音</span><span>我的声音</span><output id="live-offset">等待演唱</output></div>
  </div>
  <p class="mic-error" role="alert" hidden></p>
 </div>
 <div class="dock mic-dock">
  ${btn('hear:correct','<span class="play">'+ic('play',20)+'</span>','circle pale sing-answer','aria-label="播放或停止正确答案"')}
  <button type="button" id="mic-toggle" class="circle hold-mic"></button>
  ${circle('sing-next','arrow','下一题','pale')}
 </div>`;
}

// Align the whole phrase to the singer's octave, preserving every interval.
function octaveShift(midi,target){return 12*Math.round((midi-target)/12);}
function pitchTrace(canvas,targets){
 const ctx=canvas.getContext('2d',{alpha:false}),single=targets.length===1;
 // These colours stay constant across light/dark switches while singing.
 const palette=getComputedStyle(canvas);
 const surface=palette.getPropertyValue('--monitor').trim();
 const target=palette.getPropertyValue('--target').trim();
 const live=palette.getPropertyValue('--pop').trim();
 const span=single?3500:targets.length*640;
 const low=Math.min(...targets),high=Math.max(...targets);
 let bottom,top;
 function bounds(a,b){
  if(bottom===a&&top===b)return;
  bottom=a;top=b;
 }
 let start=null,lastPitch=null,shift=0,trace=[],lastWidth=0,lastHeight=0;
 function reset(){start=null;lastPitch=null;shift=0;trace=[];bounds(low-2,high+2);}
 reset();
 function push(now,hz){
  if(!hz)return null;
  const note=69+12*Math.log2(hz/440);
  if(start===null||(single?now-lastPitch>650:now-start>=span+300)){
   reset();start=now;shift=octaveShift(note,targets[0]);
  }
  lastPitch=now;
  const elapsed=now-start;
  if(!single&&elapsed>span)return null;
  const i=single?0:Math.min(targets.length-1,Math.floor(elapsed/640));
  const pitch=note-shift;
  // Widen the scale for a missed note and keep it steady until the next take.
  // Limit octave detection errors so the target stays legible.
  bounds(Math.max(low-12,Math.min(bottom,Math.floor(pitch))),
         Math.min(high+12,Math.max(top,Math.ceil(pitch))));
  trace.push({t:elapsed,p:pitch});
  while(trace.length&&trace[0].t<elapsed-span)trace.shift();
  return Math.round((note-shift-targets[i])*100);
 }
 function paint(now,highlight=-1){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||height<=20)return;
  const scale=Math.min(3,window.devicePixelRatio||1);
  if(lastWidth!==width||lastHeight!==height){
   lastWidth=width;lastHeight=height;
   canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
   ctx.setTransform(scale,0,0,scale,0,0);
  }
  ctx.fillStyle=surface;ctx.fillRect(0,0,width,height);
  const elapsed=start===null?0:Math.min(single?Infinity:span,(single?Math.min(lastPitch+400,now):now)-start);
  const origin=single?Math.max(0,elapsed-span):0;
  const spacing=(height-20)/(top-bottom);
  // Stagger adjacent labels on short screens, keeping one tick per semitone.
  const columns=Math.ceil(11/spacing),dense=columns>1,left=36+26*(columns-1),right=width-6;
  const x=t=>left+(right-left)*(t-origin)/span;
  const y=p=>10+spacing*(top-p);
  function line(x1,y1,x2,y2,color,weight){
   ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=weight;
   ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  ctx.lineCap='round';
  ctx.textAlign='right';ctx.textBaseline='middle';
  for(let p=bottom;p<=top;p++){
   const goal=targets.includes(p),py=y(p);
   const labelX=left-9-26*((top-p)%columns);
   ctx.fillStyle=goal?'#ffffff':'#ffffffb8';
   ctx.font=(goal?'600 ':'')+(dense?10:Math.min(13,Math.floor(spacing-1)))+'px sans-serif';
   ctx.fillText(midiName(p+shift),labelX,py,26);
   line(labelX+4,py,left,py,goal?target:'#ffffff61',1);
   line(left,py,right,py,goal?'#ffffff30':'#ffffff19',1);
  }
  const steps=single?5:targets.length;
  for(let i=0;i<=steps;i++){
   const col=left+(right-left)*i/steps;
   line(col,3,col,height-3,'#ffffff12',1);
  }
  const step=(right-left)/targets.length;
  targets.forEach((p,i)=>{
   const a=left+i*step,b=a+step,pad=Math.min(6,step*.2);
   line(a+pad,y(p),b-pad,y(p),i===highlight?'#ffffff':target,Math.max(4,Math.min(10,spacing*.75)));
  });
  let previous;
  for(const sample of trace){
   if(sample.t<origin)continue;
   const py=Math.min(height-3,Math.max(3,y(sample.p)));
   if(previous&&sample.t-previous.t<145)line(previous.x,previous.y,x(sample.t),py,live,3);
   previous={x:x(sample.t),y:py,t:sample.t};
  }
  const cursor=x(elapsed);
  line(cursor,3,cursor,height-3,'#ffffff8a',1.5);
  if(previous&&previous.t>=elapsed-110){
   ctx.beginPath();ctx.fillStyle=live;ctx.arc(previous.x,previous.y,4.5,0,2*Math.PI);ctx.fill();
  }
 }
 return {reset,push,paint};
}

let voiceMonitor=null;
function stopVoice(){voiceMonitor?.stop();voiceMonitor=null;}
function mountVoice(q){
 stopVoice();
 const canvas=app.querySelector('#pitch-trace');
 if(!canvas||document.hidden)return;
 const plot=pitchTrace(canvas,singingTargets(q));
 const get=id=>app.querySelector('#'+id);
 const status=get('mic-status'),note=get('live-note'),reading=get('live-hz'),offset=get('live-offset');
 const error=app.querySelector('.mic-error');
 let frozen=performance.now(),hasSignal=false,frame;
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>plot.paint(frozen)):null;
 observer?.observe(canvas);
 function idle(){status.textContent=hasSignal?'已停止':'待收音';}
 function compare(start,events){
  cancelAnimationFrame(frame);
  let time=start;
  const lead=events.length-singingTargets(q).length;
  const spans=events.map((e,i)=>{
   const entry={from:time,to:time+e.duration,index:i-lead};
   time+=e.duration+e.gap;
   return entry;
  });
  function paintDemo(){
   if(!playingBtn){plot.paint(frozen);idle();return;}
   const active=spans.find(t=>ac.currentTime>=t.from&&ac.currentTime<t.to);
   plot.paint(frozen,active?.index??-1);
   frame=requestAnimationFrame(paintDemo);
  }
  status.textContent='示范中';
  frame=requestAnimationFrame(paintDemo);
 }
 function onState(state,reason){
  cancelAnimationFrame(frame);
  error.hidden=!reason;error.textContent=reason;
  status.classList.toggle('active',state==='on');
  if(state==='pending')status.textContent='连接中';
  else if(state==='on'){
   hasSignal=false;plot.reset();
   note.textContent='—';reading.textContent='— Hz';offset.textContent='等待演唱';
   status.textContent='收音中';
  }else idle();
  plot.paint(frozen);
 }
 function sample(now,readPitch){
  const hz=readPitch();
  if(!hz)return;
  const cents=plot.push(now,hz);
  if(cents==null)return;
  hasSignal=true;frozen=now;
  note.textContent=midiName(tuningFor(hz).note);
  reading.textContent=hz.toFixed(1)+' Hz';
  offset.textContent=cents===0?'准确 · 0 音分':(cents<0?'偏低 ':'偏高 ')+Math.abs(cents)+' 音分';
  plot.paint(now);
 }
 const suspend=mountMicrophone(get('mic-toggle'),40,onState,sample);
 function stop(){observer?.disconnect();cancelAnimationFrame(frame);suspend();}
 voiceMonitor={stop,suspend,compare};
}
