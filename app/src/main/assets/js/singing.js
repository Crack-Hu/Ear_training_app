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
   <div class="monitor-top"><span class="mic-status">${ic('i3',16)}<span id="mic-status">连接麦克风</span></span>
    <strong id="live-note">—</strong><span id="live-hz">— Hz</span></div>
   <canvas id="pitch-trace" role="img" aria-label="目标音高和实时演唱音高"></canvas>
   <div class="monitor-foot"><span>目标音</span><span>我的声音</span><output id="live-offset">等待演唱</output></div>
  </div>
  <div class="mic-feedback" role="status"><span id="mic-message"></span>${btn('retry-mic','重新连接','text','hidden')}</div>
  ${dock(btn('hear:correct',ic('play',17)+'播放正确答案','pale sing-answer')+btn('sing-next','下一题'+ic('arrow'),'big'))}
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
 let start=null,lastPitch=null,shift=0,trace=[],lastWidth=0,lastHeight=0;
 function reset(){start=null;lastPitch=null;shift=0;trace=[];}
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
  trace.push({t:elapsed,p:note-shift});
  while(trace.length&&trace[0].t<elapsed-span)trace.shift();
  return Math.round((note-shift-targets[i])*100);
 }
 function paint(now,highlight=-1){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!width||!height)return;
  const scale=Math.min(3,window.devicePixelRatio||1);
  if(lastWidth!==width||lastHeight!==height){
   lastWidth=width;lastHeight=height;
   canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
   ctx.setTransform(scale,0,0,scale,0,0);
  }
  ctx.fillStyle=surface;ctx.fillRect(0,0,width,height);
  const elapsed=start===null?0:Math.min(single?Infinity:span,(single?Math.min(lastPitch+400,now):now)-start);
  const origin=single?Math.max(0,elapsed-span):0;
  const x=t=>8+(width-16)*(t-origin)/span;
  const bottom=Math.min(...targets)-2,top=Math.max(...targets)+2;
  const y=p=>10+(height-20)*(top-p)/(top-bottom);
  function line(x1,y1,x2,y2,color,weight){
   ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=weight;
   ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  ctx.lineCap='round';
  for(let p=bottom;p<=top;p++)line(4,y(p),width-4,y(p),'#ffffff16',1);
  const steps=single?5:targets.length;
  for(let i=0;i<=steps;i++){
   const col=8+(width-16)*i/steps;
   line(col,3,col,height-3,'#ffffff12',1);
  }
  const step=(width-16)/targets.length;
  targets.forEach((p,i)=>{
   const a=8+i*step,b=a+step;
   line(a+6,y(p),b-6,y(p),i===highlight?'#ffffff':target,Math.max(5,Math.min(10,(height-20)/(top-bottom)*.75)));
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
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>plot.paint(performance.now())):null;
 observer?.observe(canvas);
 const status=get('mic-status'),note=get('live-note'),reading=get('live-hz'),offset=get('live-offset');
 const message=get('mic-message'),retry=app.querySelector('[data-act="retry-mic"]');
 let stream,source,analyser,frame,stopped=false,mutedUntil=0,comparison=null;
 function compare(start,events){
  const notes=singingTargets(q);
  let time=start;
  const lead=events.length-notes.length;
  const spans=events.map((e,i)=>{
   const entry={from:time,to:time+e.duration,index:i-lead};
   time+=e.duration+e.gap;
   return entry;
  });
  comparison={frozen:performance.now(),spans};
 }
 function clear(){
  comparison=null;plot.reset();plot.paint(performance.now());note.textContent='—';reading.textContent='— Hz';offset.textContent='等待演唱';
 }
 function stop(){
  stopped=true;observer?.disconnect();cancelAnimationFrame(frame);
  stream?.getTracks().forEach(t=>t.stop());
  source?.disconnect();analyser?.disconnect();
  stream=source=analyser=null;
 }
 function unavailable(text){
  stop();status.textContent='麦克风未连接';message.textContent=text;retry.hidden=false;
 }
 clear();
 voiceMonitor={stop,reset:clear,compare};
 retry.hidden=true;message.textContent='';status.textContent='连接麦克风';
 async function listen(){
  if(!navigator.mediaDevices?.getUserMedia){unavailable('无法使用麦克风，仍可播放答案。');return;}
  try{
   const context=audioContext();
   if(context.state!=='running')await context.resume();
   if(stopped)return;
   const input=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
   if(stopped||document.hidden){input.getTracks().forEach(t=>t.stop());return;}
   stream=input;
   stream.getAudioTracks()[0].onended=()=>{if(!stopped)unavailable('麦克风已断开。');};
   source=context.createMediaStreamSource(input);analyser=context.createAnalyser();
   analyser.fftSize=context.sampleRate>64000?8192:4096;
   source.connect(analyser);
   const samples=new Float32Array(analyser.fftSize);
   let last=-100,lastSignal=-Infinity;
   function tick(now){
    if(stopped)return;
    if(now-last>=40){
     last=now;
     if(playingBtn)mutedUntil=now+250;
     const muted=now<mutedUntil;
     status.textContent=muted?'钢琴播放中':'实时音高';
     let hz=null;
     if(!muted){
      analyser.getFloatTimeDomainData(samples);
      hz=estimatePitch(samples,context.sampleRate);
     }
     if(comparison){
      if(muted||!hz){
       const active=muted?comparison.spans.find(t=>context.currentTime>=t.from&&context.currentTime<t.to):null;
       if(muted)plot.paint(comparison.frozen,active?.index??-1);
       else if(!comparison.finished){comparison.finished=true;plot.paint(comparison.frozen);}
       note.textContent='—';reading.textContent='— Hz';
       offset.textContent=muted?'对照示范':'可以再唱一次';
       frame=requestAnimationFrame(tick);return;
      }
      clear();
     }
     const cents=plot.push(now,hz);
     note.textContent=hz?midiName(tuningFor(hz).note):'—';
     reading.textContent=hz?hz.toFixed(1)+' Hz':'— Hz';
     offset.textContent=muted?'听完再唱':cents==null?'等待演唱':Math.abs(cents)<=10?'音准稳定':(cents<0?'偏低 ':'偏高 ')+Math.abs(cents)+' 音分';
     if(hz)lastSignal=now;
     if(now-lastSignal<5500)plot.paint(now);
    }
    frame=requestAnimationFrame(tick);
   }
   frame=requestAnimationFrame(tick);
  }catch(err){
   if(!stopped)unavailable(err.name==='NotAllowedError'?'未获麦克风权限，仍可播放答案。':'无法连接麦克风，请检查设备。');
  }
 }
 listen();
}
