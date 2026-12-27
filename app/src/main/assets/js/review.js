'use strict';

// Use the actual playback voicing, including direction, octave and inversions.
const reviewModules=[0,1,2,4,5,6,7,8,10,14,20,24];
function hasReviewPiano(q){
 return reviewModules.includes(q.id)&&!q.pitchMode&&!q.findTonic;
}
function reviewFrames(q,choice){
 function notes(variant,answer){
  const events=drillSounds(q,variant,answer);
  if(isSeq(q))return events.slice(-q.answer.length).map(e=>e.pitches);
  // Exclude the introductory chord, root or guide tones from the comparison.
  if([1,5,8,10].includes(q.id))return [events.at(-1).pitches];
  return [events.flatMap(e=>e.pitches)];
 }
 const correct=notes('correct',q.answer),mine=notes('other',choice);
 return correct.map((tones,i)=>{
  const right=[...new Set(tones)],left=[...new Set(mine[i])];
  const shared=right.filter(n=>left.includes(n));
  const good=right.filter(n=>!left.includes(n)),miss=left.filter(n=>!right.includes(n));
  let label=q.id===0?'起音':'共同音';
  if(q.id===1||q.id===8){
   const ref=q.id===1&&q.base<RANGE_LO?q.tb:q.base;
   if(!right.includes(ref)&&!left.includes(ref)){
    shared.push(ref);label=q.id===1?'主音':'根音';
   }
  }
  return {shared,good,miss,label};
 });
}
function reviewRange(frames){
 const tones=frames.flatMap(f=>[...f.shared,...f.good,...f.miss]);
 const white=numberRange(RANGE_LO,RANGE_HI).filter(n=>!isBlackKey(n));
 const lo=Math.min(...tones),hi=Math.max(...tones);
 const first=white.findIndex(n=>n>=lo)-(isBlackKey(lo)?1:0);
 const last=white.findIndex(n=>n>=hi);
 const count=Math.max(9,last-first+1);
 const start=Math.max(0,Math.min(white.length-count,Math.floor((first+last+1-count)/2)));
 return [white[start],white[start+count-1]];
}
function reviewHint(q,{shared,good,miss}){
 if(!good.length&&!miss.length)return '这一格答对了';
 if(q.id===5||q.id===7){
  const right=midiName(Math.min(...shared,...good)),mine=midiName(Math.min(...shared,...miss));
  if(right!==mine)return `最低音应为 ${right}，你选了 ${mine}`;
 }
 if(good.length===1&&miss.length===1){
  const delta=miss[0]-good[0];
  return `你选的音${delta>0?'高':'低'}了 ${Math.abs(delta)} 个半音`;
 }
 if(!miss.length)return `少了 ${good.map(midiName).join('、')}`;
 if(!good.length)return `多了 ${miss.map(midiName).join('、')}`;
 return '可以同时按下多个琴键';
}
function reviewKeys(frame,range){
 const {shared,good,miss,label}=frame;
 const groups=[['shared',label,shared],['good','正确',good],['miss','我选',miss]].filter(g=>g[2].length);
 const legend=groups.map(([type,name,tones])=>`<span class="${type}">${name}${tones.length===1?' '+midiName(tones[0]):''}</span>`).join('');
 const keys=keyboardLayout(...range,'错题试弹键盘',(n,color,offset)=>{
  const group=groups.find(g=>g[2].includes(n));
  const title=(group?group[1]+' ':'')+midiName(n);
  return `<button type="button" data-note="${n}" class="${color}${group?.[0]||''}" aria-label="${title}" ${offset}>${n%12===0?midiName(n):names[n%12]}</button>`;
 });
 return `${keys}<div class="review-legend">${legend}</div>`;
}
let reviewPiano=null;
function closeReview(){
 reviewPiano?.stop();
 reviewPiano=null;
}
function mountReview(s,host){
 const q=s.q,frames=reviewFrames(q,s.choice);
 const range=reviewRange(frames);
 let current=-1,animation=null,hint='';
 const title=host.querySelector('strong'),readout=host.querySelector('output'),board=host.querySelector('.review-keys');
 const hands=pianoHands(pitches=>{readout.textContent=pitches.length?pitches.map(midiName).join('  '):hint;});
 function focus(i,remember=true){
  if(!frames[i])return;
  if(remember)s.reviewIndex=i;
  if(i===current)return;
  const f=frames[i];
  current=i;
  const label=q.id===7&&q.mixInv?invFull(q.invs[i]):'试弹';
  title.textContent=isSeq(q)?`第 ${i+1} 格 · ${label}`:'试弹对照';
  hint=reviewHint(q,f);
  readout.textContent=hint;
  // Keep the keys stationary across a phrase unless that would make them too narrow.
  board.innerHTML=reviewKeys(f,range[1]-range[0]>24?reviewRange([f]):range);
  for(const b of app.querySelectorAll('.compare button'))b.classList.toggle('focused',Number(b.dataset.act.split(':')[2])===i);
 }
 function cancelLights(){
  cancelAnimationFrame(animation);animation=null;
  for(const b of board.querySelectorAll('.sounding'))b.classList.remove('sounding');
 }
 function stop(){cancelLights();hands.silence();focus(s.reviewIndex);readout.textContent=hint;}
 function follow(start,events,solo){
  let index=-1,end=start,until=start;
  const lead=events.length-frames.length;
  function tick(){
   const now=ac.currentTime;
   while(index+1<events.length&&now>=end){
    const e=events[++index];until=end+e.duration;end=until+e.gap;
    if(solo==null&&isSeq(q))focus(index-lead,false);
   }
   const notes=index>=0&&now<until?events[index].pitches:[];
   for(const key of board.querySelectorAll('button'))key.classList.toggle('sounding',notes.includes(+key.dataset.note));
   if(index+1<events.length||now<until)animation=requestAnimationFrame(tick);
   else focus(s.reviewIndex);
  }
  animation=requestAnimationFrame(tick);
 }
 function startKey(pointer,key){
  if(draft||!key||!board.contains(key))return;
  cancelLights();stopPlayback();s.reviewIndex=current;hands.press(pointer,key);
 }
 board.onpointerdown=e=>{
  const key=e.target.closest('[data-note]');
  if(!key||e.button!==0)return;
  board.setPointerCapture(e.pointerId);
  startKey(e.pointerId,key);
 };
 board.onpointermove=e=>{
  if(!hands.held.has(e.pointerId))return;
  const key=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-note]');
  if(key&&board.contains(key))hands.press(e.pointerId,key);
 };
 board.onpointerup=board.onlostpointercapture=board.onpointercancel=e=>hands.lift(e.pointerId);
 board.onclick=e=>{
  if(e.detail&&window.PointerEvent)return;
  startKey('click',e.target.closest('[data-note]'));hands.lift('click');
 };
 const firstWrong=isSeq(q)?q.answer.findIndex((n,i)=>n!==s.choice[i]):0;
 focus(s.reviewIndex??Math.max(0,firstWrong));
 return {focus,follow,stop};
}
