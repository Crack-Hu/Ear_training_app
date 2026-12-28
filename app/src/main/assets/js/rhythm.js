'use strict';

// Offsets are fractions of a beat. The same cells drive the diagrams,
// the single-key practice events and the expected intervals between taps.
const rhythmCells = [
  ['一击', '一整拍', [0]],
  ['两击', '各半拍', [0, 1/2]],
  ['三连', '三等分', [0, 1/3, 2/3]],
  ['附点', '长短 3:1', [0, 3/4]],
  ['前密', '短短长', [0, 1/4, 1/2]],
  ['后密', '长短短', [0, 1/2, 3/4]],
  ['四击', '四等分', [0, 1/4, 1/2, 3/4]]
];
const swingFeel=[0.6,2/3,0.7];
const swingFeelNames=['轻摇摆 6:4','中摇摆 2:1','重摇摆 7:3'];
const swingTapRatios=[0.5,...swingFeel];
const swingTapNames=['平直 1:1',...swingFeelNames];
// Both limits are in milliseconds. Standard preserves the original 95 ms
// mean and 1.9× worst-gap limit for integer timing errors.
const tapLevels=[
  {name:'宽松',mean:130,max:247},
  {name:'标准',mean:95,max:180},
  {name:'严格',mean:50,max:95},
  {name:'精准',mean:30,max:57}
];
const swingCells=[
  {name:'长短两音',desc:'拍头 + 后一音',fn:r=>[0,r]},
  {name:'三连音',desc:'一拍三等分',fn:r=>[0,1/3,2/3]},
  {name:'后半拍',desc:'只在后一音落下',fn:r=>[r]},
  {name:'单拍一击',desc:'只在拍头',fn:r=>[0]}
];
function swingOnsets(cells,ratio){
  const out=[];
  cells.forEach((c,i)=>{for(const p of swingCells[c].fn(ratio))out.push(i+p);});
  return out.sort((a,b)=>a-b);
}
function pickPattern(pool,len=4){
  const out=Array.from({length:len},()=>pick(pool));
  if(pool.length>1&&out.every(x=>x===out[0]))out[len-1]=pick(pool.filter(x=>x!==out[0]));
  return out;
}
function makeRhythm(q,mc){
  const id=q.id;
  q.beat=beatPitch(q.lo,q.hi);
  if(tap(q))q.precision=mc.precision;
  if(id===22){
    q.bpm=mc.bpm;q.swingIdx=mc.swing;q.ratio=swingTapRatios[mc.swing];
    q.swingCells=pickPattern(mc.cells.slice(),4);
    q.onsets=swingOnsets(q.swingCells,q.ratio);
    q.indices=[0,1];q.opts=['待巩固','已合拍'];q.answer=1;
    q.title='听完，跟着拍出这组节奏';
    q.hint='先听完整个四拍节奏，再用相同速度点拍。每两下之间的相对间隔都会被核对。';
    q.tag='Swing 模拍 · '+q.bpm+' BPM · '+swingTapNames[mc.swing];
    q.info='这组节奏为 '+swingTapNames[mc.swing]+'：每拍两音时，前音约占这一拍的 '+Math.round(q.ratio*100)+'%，后音约占 '+(100-Math.round(q.ratio*100))+'%。';
    return q;
  }
  q.bpm=mc.bpm;q.subs=[];
  q.pattern=pickPattern(mc.cells.slice(),4);
  q.tag='4/4 拍 · '+q.bpm+' BPM';
  if(id===16||id===17){
    q.indices=[0,1];q.opts=['待巩固','已合拍'];q.answer=1;
    q.title=id===16?'看谱拍出四拍节奏':'听完再拍一遍';
    q.hint=id===16?'每格一拍。先听四拍定速，再照着节奏格点拍。':'先听完整的四拍，再用相同速度点拍。';
    q.info='点拍只比较每两下之间的相对间隔，第一下开始计时，不要求与播放对齐。';
  }else if(id===18){
    q.indices=[0,1,2,3];q.opts=['第 1 拍','第 2 拍','第 3 拍','第 4 拍'];
    q.answer=pick(q.indices);
    q.reference=q.pattern.slice();
    const heard=q.pattern[q.answer],shown=pick(mc.cells.filter(n=>n!==heard));
    q.reference[q.answer]=shown;
    q.title='哪一拍与谱面不同？';q.hint='每格一拍。边听边看，找出唯一与听到节奏不同的一拍。';
    q.info='第 '+(q.answer+1)+' 拍谱面写的是「'+rhythmCells[shown][0]+'」（'+rhythmCells[shown][1]+'），听到的是「'+rhythmCells[heard][0]+'」（'+rhythmCells[heard][1]+'）。';
  }else{
    q.indices=mc.cells.slice();q.opts=q.indices.map(i=>rhythmCells[i][0]);q.subs=q.indices.map(i=>rhythmCells[i][1]);
    q.answer=q.pattern.slice();
    q.title='写下每一拍的节奏';q.hint='听完四拍，按顺序点选每一拍的音符。';
    q.tag='4/4 拍 · '+q.bpm+' BPM · 4 格';
    q.info='每拍的第一下都落在拍头。先数一拍里有几下，再听间隔是否相等。';
  }
  return q;
}

function swingSounds(q,variant='ask'){
  const beat=(60/q.bpm)*(variant==='slow'?1.3:1),onsets=q.onsets,events=[];
  for(let i=0;i<onsets.length;i++){
    const next=i+1<onsets.length?onsets[i+1]:4,span=(next-onsets[i])*beat,dur=Math.min(.145,span*.71);
    events.push({pitches:[q.beat||60],duration:dur,gap:span-dur});
  }
  return events;
}
function rhythmSounds(q,variant='ask',answer=q.answer){
  if(q.id===22)return swingSounds(q,variant);
  const beat=(60/q.bpm)*(variant==='slow'?1.35:1);
  let cells;
  if(q.id===18&&variant==='other')cells=q.reference;
  else if(q.id===19&&Array.isArray(answer))cells=answer;
  else cells=q.pattern;
  const events=[];
  for(const index of cells){
    if(index==null)continue;
    const offsets=rhythmCells[index][2];
    offsets.forEach((start,i)=>{
      const span=((offsets[i+1]??1)-start)*beat,dur=Math.min(.145,span*.71);
      events.push({pitches:[q.beat||60],duration:dur,gap:span-dur});
    });
  }
  return events;
}
const rhythmLabels=['四分音符','两个八分音符','八分音符三连音','附点八分音符和十六分音符','两个十六分音符和一个八分音符','一个八分音符和两个十六分音符','四个十六分音符'];
// Keep the mirror pair together regardless of saved IDs or selection order.
function rhythmPalette(available,button){
 const show=i=>available.includes(i);
 const even=[0,1,2,6].filter(show).map(button).join('');
 const mixed=[5,4].filter(show);
 let pair=mixed.map(button).join('');
 if(mixed.length===2)pair=`<div class="rh-pair" role="group" aria-label="前八后十六与前十六后八">${pair}</div>`;
 const uneven=pair+(show(3)?button(3):'');
 const row=html=>html?`<div class="rh-row">${html}</div>`:'';
 return `<div class="rh-palette">${row(even)}${row(uneven)}</div>`;
}
function rhythmIcon(index){
  if(index==null)return '<div style="height:48px"></div>';
  const xs=[[30],[16,44],[10,30,50],[14,46],[9,23,49],[9,35,49],[7,22,37,52]][index];
  const notes=xs.map(x=>`<ellipse cx="${x}" cy="34" rx="5" ry="3.55" transform="rotate(-20 ${x} 34)"/><path d="M${x+4.2} 34V11" stroke="currentColor" stroke-width="1.45"/>`).join('');
  let markings='';
  if(index!==0)markings+=`<rect x="${xs[0]+3.48}" y="10.5" width="${xs[xs.length-1]-xs[0]+1.44}" height="3.8"/>`;
  if(index===2)markings+='<text x="34" y="9" text-anchor="middle" font-size="10" font-weight="700">3</text>';
  if(index===3)markings+='<circle cx="23" cy="33" r="1.8"/><rect x="41" y="17" width="9.8" height="3.3"/>';
  if(index>=4)markings+=`<rect x="${[12.5,38.5,10.5][index-4]}" y="17" width="${index===6?46.4:15.4}" height="3.3"/>`;
  return `<svg class="rh-icon" aria-hidden="true" width="100%" viewBox="0 0 64 43" fill="currentColor">${notes}${markings}</svg>`;
}
function rhythmBoard(q,showAnswer=false){
  const cells=showAnswer||q.id===16?q.pattern:q.id===18?q.reference:[null,null,null,null];
  return `<div class="rh-board" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:12px 0;text-align:center">
    ${cells.map((index,i)=>{
      const mark=showAnswer&&q.id===18&&q.answer===i;
      return `<div style="padding:7px 1px;border-radius:13px;border:1px solid ${mark?'var(--accent)':'var(--line)'};background:${mark?'var(--tint)':'var(--card)'};color:var(--accent)">
        <small style="font-size:11px">第 ${i+1} 拍</small>${rhythmIcon(index)}<div style="font-size:13px;font-weight:600">${index==null?'—':rhythmCells[index][0]}</div>
      </div>`;
    }).join('')}
  </div>`;
}
function swingBoard(q){
  return `<div class="swing-board">${q.swingCells.map((c,i)=>`<div><small>第 ${i+1} 拍</small><b>${swingCells[c].name}</b><small>${swingCells[c].desc}</small></div>`).join('')}</div>`;
}
function tapTargets(q){
  const beats=q.id===22?q.onsets.slice():q.pattern.flatMap((index,i)=>rhythmCells[index][2].map(p=>i+p));
  const ms=beats.map(b=>b*60000/q.bpm);
  return {gaps:ms.slice(1).map((t,i)=>Math.round(t-ms[i])),count:ms.length};
}
function tappingPanel(q){
  const {gaps,count:total}=tapTargets(q),level=tapLevels[q.precision];
  const hint='共 '+total+' 下 · '+level.name+' · 平均偏差 ≤ '+level.mean+' 毫秒';
  return `<style>
    .rh-panel{margin:10px 0}
    .rh-panel .rh-top{display:flex;align-items:center;justify-content:space-between;gap:7px;margin-bottom:8px;min-height:44px}
    .rh-panel .rh-pad{width:100%;min-height:125px;display:flex;flex-direction:column;gap:8px;touch-action:none;background:var(--tint);color:var(--accent);border-radius:22px;transition:none;-webkit-touch-callout:none}
    .rh-panel .rh-pad:active{background:var(--action);color:var(--on-action);transform:none}
    .rh-panel .rh-pad strong{font-size:23px;font-variant-numeric:tabular-nums}
    .rh-panel .rh-pad small{color:inherit;font-weight:500}
    .rh-panel .rh-line{height:5px;width:66%;border-radius:6px;background:var(--edge);overflow:hidden}
    .rh-panel .rh-line i{display:block;height:100%;background:var(--accent);width:0}
    .swing-board{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:12px 0;text-align:center}
    .swing-board div{padding:8px 2px;border-radius:12px;background:var(--tint);color:var(--accent)}
    .swing-board small{display:block;font-size:11px;color:inherit}.swing-board b{display:block;font-size:14px;line-height:1.5}
  </style>
  <section class="rh-panel" data-gaps="${gaps}" data-hint="${hint}">
    <div class="rh-top">
      ${q.id===16?`<button class="pale rh-pace" type="button" onclick="rhythmPace(this,${q.bpm})"><svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M2 1L13 7L2 13Z"/></svg>听四拍定速</button>`:'<span class="label">模拍区 · 第一下开始计时</span>'}
      <button type="button" class="text" style="min-width:66px" onclick="rhythmReset(this.closest('.rh-panel'))">重新拍</button>
    </div>
    <button class="rh-pad" type="button" onpointerdown="rhythmHit(event,this)" onclick="if(event.detail===0)rhythmHit(event,this)" oncontextmenu="return false">
      <strong>点这里拍</strong><span class="rh-line"><i></i></span>
      <small>${hint}</small>
    </button>
  </section>`;
}
function rhythmPace(button,bpm){
  const panel=button.closest('.rh-panel');if(panel)rhythmReset(panel);
  const p=(session&&session.q&&session.q.beat)||60;
  return hear(Array.from({length:4},()=>({pitches:[p],duration:.145,gap:60/bpm-.145})),button).then(ok=>{
    if(ok&&session&&!session.done){session.seen=true;session.plays++;}
    return ok;
  });
}
function rhythmReset(panel){
  panel._rhRun=null;
  panel.querySelector('strong').textContent='点这里拍';
  panel.querySelector('.rh-line i').style.width='0';
  panel.querySelector('.rh-pad small').textContent=panel.dataset.hint;
}
function judgeTaps(errors,precision){
  const level=tapLevels[precision],absolute=errors.map(Math.abs);
  const mean=Math.round(absolute.reduce((a,b)=>a+b,0)/absolute.length);
  const worst=Math.max(...absolute),pos=absolute.indexOf(worst);
  const ok=mean<=level.mean&&worst<=level.max;
  const detail=level.name+' · 平均偏差 '+mean+' 毫秒（≤ '+level.mean+'）'
    +(worst?'。第 '+(pos+2)+' 下'+(errors[pos]>0?'偏晚 ':'偏早 ')+worst+' 毫秒（≤ '+level.max+'）。':'。每次间隔都准确。');
  return {ok,detail};
}
function rhythmHit(event,button){
  if(event.type==='pointerdown'){if(event.isPrimary===false||event.button!==0)return;event.preventDefault();}
  const panel=button.closest('.rh-panel'),q=session&&session.q;
  if(!session||session.done||!q||![16,17,22].includes(q.id))return;
  let run=panel._rhRun;
  if(!run&&[17,22].includes(q.id)&&!session.seen){toast('先听一遍题目，再开始拍');return;}
  const time=event.timeStamp||performance.now();
  if(run&&run.finished)return;
  if(!run||run.token!==take||time-run.last>4000){
    hush();
    run=panel._rhRun={token:take,last:time,gaps:panel.dataset.gaps.split(',').map(Number),errors:[],finished:false};
    button.querySelector('small').textContent='已开始，继续点拍';
  }else{
    const actual=time-run.last;
    if(actual<55)return;
    const delta=Math.round(actual-run.gaps[run.errors.length]);
    run.errors.push(delta);run.last=time;
    button.querySelector('small').textContent=delta===0?'间隔准确':'本次间隔'+(delta>0?'长了 ':'短了 ')+Math.abs(delta)+' 毫秒';
  }
  const count=run.errors.length+1,total=run.gaps.length+1;
  button.querySelector('strong').textContent=count+' / '+total;
  button.querySelector('.rh-line i').style.width=100*count/total+'%';
  if(count===total){
    run.finished=true;
    const {ok,detail}=judgeTaps(run.errors,q.precision);
    submitTap(ok,detail);
  }
}
