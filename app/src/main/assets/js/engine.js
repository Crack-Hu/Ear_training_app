'use strict';

const names=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const oct=[60,61,62,63,64,65,66,67,56,57,58,59], diatonic=[0,2,4,5,7,9,11];
const displays=['双谱','简谱','五线谱'];
const degreeNames=['Do','Re','Mi','Fa','Sol','La','Si'];
const func=['I','ii','iii','IV','V','vi','vii°'], fnCN=['主','二级','三级','下属','属','六级','导'];
const intervals=['纯一度','小二度','大二度','小三度','大三度','纯四度','三全音','纯五度','小六度','大六度','小七度','大七度','纯八度'];
const shapes=[[0,4,7],[0,3,7],[0,3,6],[0,4,8],[0,4,7,11],[0,4,7,10],[0,3,7,10],[0,3,6,10],[0,3,6,9],[0,3,7,11],[0,4,6,10],[0,4,8,10],[0,4,7,11,18]];
const qualities=['大三和弦','小三和弦','减三和弦','增三和弦','大七和弦','属七和弦','小七和弦','半减七和弦','减七和弦','小大七和弦','属七降五和弦','属七升五和弦','大七升十一和弦'];
const suffix=['','m','dim','aug','maj7','7','m7','m7♭5','dim7','mMaj7','7♭5','7♯5','maj7♯11'];
const chordInfo=[
 '大三和弦：大三度加纯五度。与小三和弦相比，三音高半音。',
 '小三和弦：小三度加纯五度。与大三和弦相比，三音低半音。',
 '减三和弦：小三度加减五度。比小三和弦的五音低半音。',
 '增三和弦：大三度加增五度。比大三和弦的五音高半音。',
 '大七和弦：大三和弦加大七度，七音比高八度的根音低半音。',
 '属七和弦：大三和弦加小七度。与大七和弦相比，七音低半音。',
 '小七和弦：小三和弦加小七度。与属七和弦相比，三音低半音。',
 '半减七和弦：减三和弦加小七度。也写成 m7♭5 或 ø7。',
 '减七和弦：减三和弦加减七度，四个音等距叠置小三度。',
 '小大七和弦：小三和弦加大七度，常见于小调主和弦的色彩变化。',
 '属七降五和弦：属七和弦的五音降低半音，根音与降五音相隔三全音，三音与小七音也相隔三全音。',
 '属七升五和弦：属七和弦的五音升高半音，也写作 7+5。',
 '大七升十一和弦：大七和弦加上升十一音（升四音），常省略五音。'
];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const several=(a,n)=>Array.from({length:n},()=>pick(a));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const chord=(root,type,inv=0)=>shapes[type].map((offset,i)=>root+offset+(i<inv?12:0)).sort((a,b)=>a-b);
const degreePitch=(key,d)=>oct[key]+diatonic[d-1];
const DEG_SHAPE=[0,1,1,0,0,1,2],INV_NAME=['原位','第一转位','第二转位','第三转位'],INV_BASS=['根音','三音','五音','七音'];
const invFull=i=>INV_NAME[i]||'原位';
const RANGE_LO=36,RANGE_HI=96,DEF_LO=48,DEF_HI=84,RHYTHM_IDS=[16,17,18,19,22];
const MIDI_NAMES=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
function midiName(m){return MIDI_NAMES[((m%12)+12)%12]+(Math.floor(m/12)-1);}
function rawRange(mc){return [Number.isInteger(mc.lo)?mc.lo:DEF_LO,Number.isInteger(mc.hi)?mc.hi:DEF_HI];}
function rangeOf(mc){const [a,b]=rawRange(mc);return a<=b?[a,b]:[b,a];}
function rangeText(mc){const [a,b]=rawRange(mc);return midiName(a)+'–'+midiName(b);}
// 与 pc 同音级（模 12）且满足 lo ≤ base+offset ≤ hi（对所有 offset）的全部 base。
function basesFor(pc,offsets,lo,hi){
 const mn=Math.min(...offsets),mx=Math.max(...offsets),out=[],s=lo-mn,e=hi-mx;
 if(s>e)return out;
 const p=((pc%12)+12)%12;
 for(let x=s+(((p-s)%12)+12)%12;x<=e;x+=12)out.push(x);
 return out;
}
// 在可行八度中选离 ideal 最近的（并列随机）。重播时带同一 ideal 得到同一结果。
function nearestBase(pc,offsets,lo,hi,ideal){
 const bs=basesFor(pc,offsets,lo,hi);if(!bs.length)return null;
 let bd=Infinity,out=[];
 for(const b of bs){const d=Math.abs(b-ideal);if(d<bd-1e-9){bd=d;out=[b];}else if(Math.abs(d-bd)<1e-9)out.push(b);}
 return out[0]; // 并列时固定取较低八度，保证重播与逐格重听同音高
}
function randomBase(pc,offsets,lo,hi){const bs=basesFor(pc,offsets,lo,hi);return bs.length?pick(bs):null;}
function centerBase(pc,offsets,lo,hi){const mn=Math.min(...offsets),mx=Math.max(...offsets);return nearestBase(pc,offsets,lo,hi,(lo+hi)/2-(mn+mx)/2);}
function chordOffsets(type,inv=0){return chord(0,type,inv);}
function cadenceOffsets(shape,voicing){const a=shapes[shape];return voicing?a.slice(1).concat([14]):a.slice();}
function dirOffsets(d,max){return d===1?[-max,0]:[0,max];}
function beatPitch(lo,hi){const cs=basesFor(0,[0],lo,hi);if(cs.length)return cs.reduce((a,b)=>Math.abs(b-60)<Math.abs(a-60)?b:a);return Math.max(lo,Math.min(hi,60));}
function fixedKeyOf(id,mc){
 if(MELODY.includes(id))return mc.tonic;
 if(id===0&&mc.reference>=0)return mc.reference%12;
 return mc.root??-1;
}
function intervalDirections(mc){
 const span=Math.max(...mc.intervals),dirs=mc.dir===3?[0,1,2]:[mc.dir];
 if(!(mc.reference>=0))return dirs;
 return dirs.filter(d=>dirOffsets(d,span).every(n=>mc.reference+n>=mc.lo&&mc.reference+n<=mc.hi));
}
function allowedKeys(id,mc){const ks=feasibleKeys(id,mc),f=fixedKeyOf(id,mc);return f>=0?(ks.includes(f)?[f]:[]):ks;}
function feasibleKeys(id,mc){
 const [lo,hi]=rangeOf(mc),all=[0,1,2,3,4,5,6,7,8,9,10,11];
 const has=(pc,offs)=>basesFor(pc,offs,lo,hi).length>0;
 switch(id){
  case 0: case 13:{
   if(id===0&&mc.reference>=0)return intervalDirections(mc).length?[mc.reference%12]:[];
   const maxInt=Math.max(...mc.intervals),dirs=id===0?intervalDirections(mc):(mc.dir===2?[0,1]:[mc.dir]);
   const offsOf=d=>d===1?[-maxInt,0]:[0,maxInt];
   return all.filter(k=>dirs.some(d=>has(k,offsOf(d))));
  }
  case 25:{
   if(mc.length===1)return all.filter(k=>singleNotePool(k,mc));
   const {notes,cue}=dictationScales[mc.scale],offs=dictationPool(mc).map(d=>notes[d-1]);
   return all.filter(k=>has(k,offs)&&has(k,cue));
  }
  case 1: case 2: case 3: case 15:{
   const offs=mc.degrees.map(d=>diatonic[d-1]),needT=id===1||id===2;
   return all.filter(k=>has(k,offs)&&(!needT||has(k,[0,4,7])));
  }
  case 4:{
   const invs=mc.inversions?[0,1,2]:[0];
   return all.filter(k=>invs.every(inv=>mc.types.every(t=>has(k,chordOffsets(t,inv)))));
  }
  case 5:{
   return all.filter(k=>mc.types.every(t=>{
    const ps=mc.positions.filter(p=>p<=shapes[t].length-1),offs=[0];
    for(const p of ps)offs.push(...chordOffsets(t,p));
    return has(k,offs);
   }));
  }
  case 6: case 8: case 23:{
   const M=Math.max(...mc.types.map(t=>Math.max(...shapes[id===23?jazzChords[t].shape:t])));
   return all.filter(k=>has(k,[0,M]));
  }
  case 7:{
   const invs=mc.inversions?[0,1,2]:[0];
   return all.filter(k=>has(k,[0,4,7])&&mc.degrees.every(f=>invs.every(inv=>has(k+diatonic[f],chordOffsets(DEG_SHAPE[f],inv)))));
  }
  case 9:return all.filter(k=>mc.types.every(t=>cadenceBuild[t].every(([off,shape])=>has(k+off,cadenceOffsets(shape,mc.voicing)))));
  case 10:{const M=Math.max(10,...mc.exts.map(e=>extSemis[e]));return all.filter(k=>has(k,[0,M]));}
  case 11:{const offs=mc.ctx?[0,4,7,10]:[0];return all.filter(k=>has(k,offs));}
  case 14: case 24:return all.filter(k=>has(k,[0,12]));
  case 20:{const M=Math.max(...mc.types.map(i=>Math.max(...shapes[jazzChords[i].shape])));return all.filter(k=>has(k,[0,M]));}
  case 21:return all.filter(k=>mc.progs.every(p=>jazzProgs[p].build.every(([off,shape])=>has(k+off,shapes[shape]))));
  default:return all;
 }
}
function minOctaveWindow(id,mc){
 for(const w of [12,24,36,48])for(const a of [60,48,72,36,84])
  if(a+w<=RANGE_HI&&allowedKeys(id,{...mc,lo:a,hi:a+w}).length)return {lo:a,hi:a+w};
 for(let w=1;w<=60;w++)for(let a=RANGE_LO;a+w<=RANGE_HI;a++)
  if(allowedKeys(id,{...mc,lo:a,hi:a+w}).length)return {lo:a,hi:a+w};
 return null;
}
function rangeProblem(id,mc){
 if(RHYTHM_IDS.includes(id))return '';
 const [lo,hi]=rangeOf(mc),loT=midiName(lo),hiT=midiName(hi);
 const ks=feasibleKeys(id,mc),f=fixedKeyOf(id,mc);
 if(f>=0?ks.includes(f):ks.length)return '';
 if(id===0&&mc.reference>=0){
  const ref=midiName(mc.reference);
  if(mc.reference<lo||mc.reference>hi)return '参考音 '+ref+' 超出 '+loT+'–'+hiT+'，请调整音域或参考音。';
  return '从 '+ref+' 出发，当前音域放不下'+intervals[Math.max(...mc.intervals)]+'。请调整方向、音域或参考音。';
 }
 if(id===25&&mc.length===1)return '当前音域放不下主音和所选音级。请调整主音八度、方向或音域。';
 const win=minOctaveWindow(id,mc),sug=win?'把音域设为 '+midiName(win.lo)+'–'+midiName(win.hi)+' 或更宽':'把音域向两侧加宽';
 const fixed=f>=0,fname=names[f],rootWord=MELODY.includes(id)?'主音':(id===0||id===13)?'起音':'根音';
 const fix=(what,alt)=>'固定'+rootWord+' '+fname+' 在 '+loT+'–'+hiT+' 内'+what+'。可'+alt+'，或把'+rootWord+'改为“每题随机”'+(win?'，或'+sug:'')+'。';
 const nar=(what,alt)=>'音域 '+loT+'–'+hiT+' 太窄，放不下'+what+'。'+(win?sug+'，或':'扩大音域，或')+alt+'。';
 switch(id){
  case 0:case 13:{
   const what='最大的所选音程「'+intervals[Math.max(...mc.intervals)]+'」';
   return ks.length?fix('放不下'+what,'把音域向两侧加宽'):nar(what,'取消这个音程');
  }
  case 1:case 2:case 3:case 15:case 25:{
   const what='所选音级'+(id===25&&mc.scale===CUSTOM_SCALE?'和参考主音':[1,2,25].includes(id)?'和开头主和弦':'');
   return ks.length?fix('放不下'+what,'把音域向两侧加宽'):nar(what,'减少可用音级');
  }
  case 4:{
   const what=mc.inversions?'所选和弦的原位与一转、二转':'所选三和弦';
   return ks.length?fix('放不下'+what,mc.inversions?'关闭“混入转位”或减少和弦类型':'减少和弦类型'):nar(what,mc.inversions?'关闭“混入转位”或减少和弦类型':'减少和弦类型');
  }
  case 5:{
   const what='所选和弦的低音位置（含听根音）';
   return ks.length?fix('放不下'+what,'减少和弦类型或低音位置'):nar(what,'减少和弦类型或低音位置');
  }
  case 6: case 8:{
   return ks.length?fix('放不下所选七和弦','减少和弦类型'):nar('所选七和弦','减少和弦类型');
  }
  case 7:{
   const what=mc.inversions?'所选级数的原位与转位和弦':'所选级数的和弦';
   return ks.length?fix('放不下'+what,mc.inversions?'关闭“混入转位”或减少级数':'减少和弦级数'):nar(what,mc.inversions?'关闭“混入转位”或减少级数':'减少和弦级数');
  }
  case 9:return ks.length?fix('放不下所选终止式','减少终止类型'+(mc.voicing?'或改成完整和弦':'')):nar('所选终止式','减少终止类型'+(mc.voicing?'或改成完整和弦':''));
  case 10:return ks.length?fix('放不下所选延伸音','取消较高的延伸音'):nar('所选延伸音','取消较高的延伸音');
  case 11:return ks.length?fix('放不下属七和弦','改用“单音”语境'):nar('属七和弦','改用“单音”语境');
  case 14:case 24:{
   const what='完整的所选音阶';
   return ks.length?fix('放不下'+what,'减少音阶类型'):nar(what,'减少音阶类型');
  }
  case 20:case 23:return ks.length?fix('放不下所选爵士和弦','减少和弦类型'):nar('所选爵士和弦','减少和弦类型');
  case 21:return ks.length?fix('放不下所选爵士进行','减少进行类型'):nar('所选爵士进行','减少进行类型');
 }
 return '';
}
const rootPitch=k=>48+k;
const trialRoot=k=>k>5?48+k:60+k;
const isSeq=q=>[2,7,19,25].includes(q.id)&&!q.singleNote;
const subjective=q=>[3,13,15,23].includes(q.id);
const tap=q=>[16,17,22].includes(q.id);
const MELODY=[1,2,3,15,25];
function spellChordTone(k,shape,role){
 const letters='CDEFGAB',nat=[0,2,4,5,7,9,11];
 const li=(letters.indexOf(names[k][0])+[0,2,4,6][role])%7;
 const acc=((k+shapes[shape][role])%12-nat[li]+18)%12-6;
 return letters[li]+(acc===1?'♯':acc===2?'♯♯':acc===-1?'♭':acc===-2?'♭♭':'');
}
const jazzChords=[
 {shape:4,sym:'maj7',cn:'大七和弦'},
 {shape:5,sym:'7',cn:'属七和弦'},
 {shape:6,sym:'m7',cn:'小七和弦'},
 {shape:7,sym:'m7♭5',cn:'半减七和弦'},
 {shape:8,sym:'dim7',cn:'减七和弦'},
 {shape:9,sym:'mMaj7',cn:'小大七和弦'},
 {shape:10,sym:'7♭5',cn:'属七降五和弦'},
 {shape:11,sym:'7♯5',cn:'属七升五和弦'},
 {shape:12,sym:'maj7♯11',cn:'大七升十一和弦'}
].map((c,i)=>({...c,label:c.sym+' '+c.cn,info:chordInfo[c.shape]}));
const scales=[
 {name:'自然大调',fifths:0,notes:[0,2,4,5,7,9,11,12],info:'半音在三、四级和七、八级之间。'},
 {name:'自然小调',fifths:-3,notes:[0,2,3,5,7,8,10,12],info:'与同主音自然大调比，三、六、七级都低半音。'},
 {name:'和声小调',fifths:-3,notes:[0,2,3,5,7,8,11,12],info:'自然小调升高七级，六到七级之间是增二度。'},
 {name:'多利亚',fifths:-2,notes:[0,2,3,5,7,9,10,12],info:'自然小调升高六级，留意明亮的大六度。'},
 {name:'混合利底亚',fifths:-1,notes:[0,2,4,5,7,9,10,12],info:'自然大调降低七级，七级到主音相隔全音。'},
 {name:'利底亚',fifths:1,notes:[0,2,4,6,7,9,11,12],info:'自然大调升高四级，注意增四度。'},
 {name:'爵士旋律小调',fifths:-3,notes:[0,2,3,5,7,9,11,12],info:'自然小调升高六、七级，上下行使用相同的音。'}
];
const bluesScales=[
 {name:'小调布鲁斯',notes:[0,3,5,6,7,10,12],info:'小调五声（1 ♭3 4 5 ♭7）加入 ♭5 蓝调音，♭5 与 5 构成半音。'},
 {name:'大调布鲁斯',notes:[0,2,3,4,7,9,12],info:'大调五声（1 2 3 5 6）加入 ♭3，大三度与小三度先后出现。'},
 {name:'小调五声',notes:[0,3,5,7,10,12],info:'1 ♭3 4 5 ♭7，没有半音，听感开阔。'},
 {name:'大调五声',notes:[0,2,4,7,9,12],info:'1 2 3 5 6，没有半音，明亮稳定。'}
];
// A position in a scale is not necessarily the number on the score.
// Major blues, for example, has two distinct versions of the third.
const chromaticDegrees=[1,2,2,3,3,4,5,5,6,6,7,7];
const dictationScales=[
 ...scales.map(({name,notes,fifths})=>({name,notes:notes.slice(0,-1),degrees:[1,2,3,4,5,6,7],fifths,cue:[0,notes[2],7]})),
 ...[3,2,1,0].map(i=>{
  const notes=bluesScales[i].notes.slice(0,-1),major=notes.includes(4);
  return {name:bluesScales[i].name+(i>=2?'音阶':''),notes,degrees:notes.map(n=>chromaticDegrees[n]),
   fifths:major?0:-3,cue:[0,major?4:3,7]};
 }),
 {name:'自选',notes:chromaticDegrees.map((_,i)=>i),degrees:chromaticDegrees,fifths:0,cue:[0]}
];
const CUSTOM_SCALE=dictationScales.length-1;
function dictationPool(mc){
 return mc.scale===CUSTOM_SCALE?mc.custom.map(n=>n+1):dictationScales[mc.scale].notes.map((_,i)=>i+1);
}
function degreeLabel(scale,d,solfege=false){
 const pattern=dictationScales[scale],degree=pattern.degrees[d-1];
 const delta=pattern.notes[d-1]-diatonic[degree-1];
 return (delta<0?'♭':delta>0?'♯':'')+(solfege?degreeNames[degree-1]:degree);
}
// Keep the tonic stationary across questions. A degree may occur on either
// side of it, but the answer always identifies the degree, not the octave.
function singleNotePool(k,mc){
 const {lo,hi,octave,side}=mc,steps=dictationScales[mc.scale].notes,degrees=dictationPool(mc);
 const bases=basesFor(k,[0],lo,hi).filter(b=>octave===-1||Math.floor(b/12)-1===octave);
 bases.sort((a,b)=>Math.abs(a-60)-Math.abs(b-60));
 let best=null,cost=Infinity;
 for(const base of bases){
  const choices=steps.map(up=>{
   if(!up&&side===0)return [0];
   const offsets=[up||12,up-12].filter(n=>base+n>=lo&&base+n<=hi);
   if(side===1)return offsets.filter(n=>n>0);
   if(side===2)return offsets.filter(n=>n<0);
   if(side===0)return offsets.sort((a,b)=>Math.abs(a)-Math.abs(b)).slice(0,1);
   return offsets;
  });
  if(!degrees.every(d=>choices[d-1].length))continue;
  // Prefer a complete two-sided range over a tonic against the edge.
  const score=degrees.reduce((sum,d)=>sum+(side===0?Math.abs(choices[d-1][0]):-choices[d-1].length),0);
  if(score<cost){best={base,choices};cost=score;}
 }
 return best;
}
const cadenceNames=['大调终止','小调终止','大调未解决 ii–V','小调未解决 iiø–V'];
const cadenceSyms=['ii7 – V7 – Imaj7','iiø7 – V7 – i7','ii7 – V7（停属）','iiø7 – V7（停属）'];
const cadenceBuild=[[[2,6],[7,5],[0,4]],[[2,7],[7,5],[0,6]],[[2,6],[7,5]],[[2,7],[7,5]]];
const cadenceInfo=[
 '二级小七、属七解决到大七主和弦：大调 ii–V–I。',
 '二级半减七、属七解决到小七主和弦：小调 ii–V–i。',
 '二级小七进行到属七后停住，没有解决到主和弦。',
 '二级半减七进行到属七后停住，没有解决到小和弦主和弦。'
];
const jazzProgs=[
 {name:'大调 ii–V–I',sym:'ii7 – V7 – Imaj7',build:[[2,6],[7,5],[0,4]],info:'爵士最核心的解决：二级小七到属七，再落到大七主和弦。'},
 {name:'小调 ii–V–i',sym:'iiø7 – V7 – i7',build:[[2,7],[7,5],[0,6]],info:'二级换成半减七，最后落在小七主和弦。'},
 {name:'未解决 ii–V',sym:'ii7 – V7（停属）',build:[[2,6],[7,5]],info:'只听到 ii7 到 V7，停在属七上，没有解决。'},
 {name:'小调未解决 iiø–V',sym:'iiø7 – V7（停属）',build:[[2,7],[7,5]],info:'半减七二级到属七后停住，没有落到主和弦。'},
 {name:'I–vi–ii–V',sym:'Imaj7 – vi7 – ii7 – V7',build:[[0,4],[9,6],[2,6],[7,5]],info:'大七主和弦出发，经过六级小七与二级小七，停在属七。'},
 {name:'iii–VI–ii–V',sym:'iii7 – VI7 – ii7 – V7',build:[[4,6],[9,5],[2,6],[7,5]],info:'三级小七接六级属七，再到二级小七与属七。'}
];
const extNames=['9','13','♯11','♭9','♯9','♭13'];
const extSubs=['九音','十三音','升十一音','降九音','升九音','降十三音'];
const extSemis=[14,21,18,13,15,20];
function melodySeq(pool,len){
 const out=[pick(pool)];
 while(out.length<len){
  const last=out[out.length-1],diff=pool.filter(d=>d!==last);
  out.push(diff.length?pick(diff):last);
 }
 return out;
}
const offDeg={0:0,2:1,4:2,5:3,7:4,9:5,11:6};
function keySpell(k,deg,semitones=diatonic[deg]){
 const letters='CDEFGAB';
 const i=(letters.indexOf(names[k][0])+deg)%7;
 const acc=((k+semitones)%12-diatonic[i]+18)%12-6;
 return letters[i]+(acc>0?'♯':'♭').repeat(Math.abs(acc));
}
function dictationPitchName(q,d){
 const pattern=dictationScales[q.scale],index=pattern.degrees[d-1]-1;
 const octaves=Math.floor(q.base/12)-1+Math.floor(('CDEFGAB'.indexOf(names[q.k][0])+index)/7);
 return keySpell(q.k,index,pattern.notes[d-1])+(octaves+Math.floor(q.offsets[d-1]/12));
}
function progChordNames(q){
 return jazzProgs[q.answer].build.map(([off,shape])=>keySpell(q.k,offDeg[off])+suffix[shape]).join(' – ');
}
const tonicCadences=[
 [[0,4,7],[-3,0,4],[-7,0,5],[-5,-1,2,5],[0,4,7]],
 [[0,4,7],[-7,0,5],[-5,-1,2,5],[0,4,7],[-5,-1,2,5]],
 [[0,4,7],[-5,-1,2],[-3,0,4],[-7,0,5],[-5,-1,2,5],[0,4,7]]
];
const tonicPhrases=[
 [4,7,5,4,2,-1,0],[7,4,0,2,4,5,2,-1,0],[0,4,7,9,7,5,4,2,7],
 [4,2,0,-1,0,4,5,7,4],[7,4,0,5,4,2,-1,0]
];
function newTonicTask(last,preferences,cueGap=null){
 const k=pick(names.map((_,i)=>i).filter(n=>n!==last));
 const base=nearestBase(k,[-7,10],DEF_LO,DEF_HI,60),noise=[];
 const offsets=[-7,-6,-4,-3,-2,-1,1,2,3,5,6,8,10];
 for(let i=0;i<3;i++)noise.push(pick(offsets.filter(p=>p!==noise[i-1])));
 // Keep all three phrases for the whole question, including when toggling the source.
 return {id:1,findTonic:true,k,answer:k,base,lo:DEF_LO,hi:DEF_HI,cueGap,
  chords:pick(tonicCadences),tune:pick(tonicPhrases),noise,melody:preferences.melody,extra:preferences.extra};
}
function tonicSounds(q,variant){
 if(variant==='correct')return [{pitches:[q.base],duration:.85,gap:0}];
 const events=q.melody
  ?q.tune.map((n,i)=>({pitches:[q.base+n],duration:i===q.tune.length-1?.62:.29,gap:.02}))
  :q.chords.map(ch=>({pitches:ch.map(n=>q.base+n),duration:.56,gap:.03}));
 if(q.extra){
  const last=events[events.length-1];
  last.gap=q.cueGap??(last.gap+.55);
  for(const n of q.noise)events.push({pitches:[q.base+n],duration:.28,gap:.02});
 }
 return events;
}
// Keep the same sounding pair when the user switches answer formats.
function setIntervalMode(q,mc){
 q.pitchMode=!!mc.pitchMode;
 const sign=q.dir===1?-1:1;
 const value=n=>q.pitchMode?q.base+sign*n:n;
 q.indices=mc.intervals.map(value);
 q.opts=q.indices.map(n=>q.pitchMode?midiName(n):intervals[n]);
 q.answer=value(q.interval);
 q.tag=['上行','下行','同时发声'][q.dir]+' · 参考音 '+midiName(q.base);
 if(q.pitchMode){
  q.title='目标音在哪个琴键上？';
  q.hint=q.dir===2?'先听参考音，再听双音。点出较高的音。':'先听参考音，再点出第二个音，注意八度。';
  q.info=midiName(q.base)+' 到 '+midiName(q.answer)+' · '+intervals[q.interval];
 }else{
  q.title='听到的是哪个音程？';
  q.hint=q.dir===2?'先分开哼出高音和低音，再判断距离。':'先跟唱两个音，再判断距离。';
  q.info='相距 '+q.interval+' 个半音。'+(q.interval===6?'单听音响无法区分增四度与减五度的记谱。':'试着以同一个起音，再唱一次这个距离。');
 }
}
function setDictationCue(q,enabled){
 q.playTonic=enabled;
 if(q.singleNote){
  q.title=enabled?'第二个音是第几级？':'听到的是第几级？';
  q.hint=enabled?'先听主音，再听目标音。点选音级即可作答。':'只播放目标音。需要提示时可点「听主音」。';
 }else{
  const custom=q.scale===CUSTOM_SCALE;
  q.hint=enabled?(custom?'先听主音，再听写自选音组。':'先听主和弦，再听写音组。'):
   '直接听写音组。需要提示时可点「'+(custom?'听主音':'听主和弦')+'」。';
 }
}
function newTask(id,k,mc){
 const [lo,hi]=rangeOf(mc);
 const q={id,k,opts:[],subs:[],indices:[],title:'',hint:'',tag:'',answer:0,info:'',dir:0,lo,hi,cueGap:mc.cueGap??null};
 const root=names[k];
 switch(id){
 case 0:{
  q.interval=pick(mc.intervals);
  const maxInt=Math.max(...mc.intervals),dirs=intervalDirections(mc);
  const okDirs=dirs.filter(d=>basesFor(k,dirOffsets(d,maxInt),lo,hi).length);
  q.dir=pick(okDirs);
  q.base=mc.reference>=0?mc.reference:randomBase(k,dirOffsets(q.dir,maxInt),lo,hi);
  setIntervalMode(q,mc);
  break;}
 case 13:{
  q.indices=mc.intervals.slice();q.opts=q.indices.map(i=>intervals[i]);q.answer=pick(q.indices);
  const maxInt=Math.max(...q.indices),dirs=mc.dir===2?[0,1]:[mc.dir];
  const okDirs=dirs.filter(d=>basesFor(k,dirOffsets(d,maxInt),lo,hi).length);
  q.dir=pick(okDirs.length?okDirs:dirs);
  q.base=randomBase(k,dirOffsets(q.dir,maxInt),lo,hi);
  q.tag=(q.dir?'下行':'上行')+' · 起音 '+root;
  q.title='唱出'+(q.dir?'下行':'上行')+intervals[q.answer];
  q.hint='听起音，在心里找准目标音程再开口唱。';
  q.info='相距 '+q.answer+' 个半音。核对时钢琴先弹起音，再弹目标音。';
  break;}
 case 1:{
  const pool=mc.degrees.slice();
  q.indices=pool;q.opts=pool.map(String);q.subs=pool.map(i=>degreeNames[i-1]);q.answer=pick(pool);
  q.base=randomBase(k,pool.map(d=>diatonic[d-1]),lo,hi);
  q.tb=nearestBase(k,[0,4,7],lo,hi,q.base);
  q.tag='单音';
  q.title='最后一个音是第几级？';q.hint='先听主和弦，再听单音。';
  q.info='先唱稳 Do，再唱目标音 '+degreeNames[q.answer-1]+'，然后凭记忆回到 Do。';
  break;}
 case 2:case 25:{
  q.scale=id===25?mc.scale:0;q.singleNote=id===25&&mc.length===1;
  const pool=id===25?dictationPool(mc):mc.degrees.slice(),pattern=dictationScales[q.scale],steps=pattern.notes;
  q.answer=q.singleNote?pick(pool):melodySeq(pool,mc.length);
  q.indices=pool;q.opts=pool.map(d=>degreeLabel(q.scale,d));q.subs=pool.map(d=>degreeLabel(q.scale,d,true));
  if(q.singleNote){
   const {base,choices}=singleNotePool(k,mc);
   q.base=q.tb=base;
   const direction=Math.sign(pick(choices[q.answer-1]));
   q.offsets=choices.map(options=>options.find(n=>Math.sign(n)===direction)??options[0]??null);
   const d=q.answer,pitch=base+q.offsets[d-1];
   q.tag='1 音 · '+singleSides[mc.side];
   q.info='主音 '+midiName(base)+'，目标音 '+dictationPitchName(q,d)+'。相差 '+Math.abs(pitch-base)+' 个半音。';
  }else{
   q.offsets=steps;
   q.base=randomBase(k,pool.map(d=>steps[d-1]),lo,hi);
   q.tb=nearestBase(k,pattern.cue,lo,hi,q.base);
   q.tag=mc.length+' 个等时音';
   q.title='按顺序填入听到的音级';
   q.info='把有跳进的位置单独唱一次，再从头唱到尾。';
  }
  setDictationCue(q,id===2||mc.playTonic!==false);
  break;}
 case 3:case 15:{
  const pool=mc.degrees.slice(),len=mc.length;
  q.answer=melodySeq(pool,len);
  q.indices=pool;q.opts=pool.map(String);q.subs=pool.map(i=>degreeNames[i-1]);
  q.base=randomBase(k,pool.map(d=>diatonic[d-1]),lo,hi);
  q.tag=len+' 个等时音';
  q.title='看谱唱一遍';
  q.hint='先听起音，唱完整组，再听钢琴核对。';
  if(id===3)q.reference=mc.reference;
  if(id===15){q.title='听完后，凭记忆唱出来';q.hint='先听完整音组，模唱后再看谱核对。';}
  q.info='可移到舒适的八度，保持音与音之间的距离。';
  break;}
 case 4:{
  const pool=mc.types.slice(),invs=mc.inversions?[0,1,2]:[0];
  const okInv=invs.filter(inv=>pool.every(t=>basesFor(k,chordOffsets(t,inv),lo,hi).length));
  q.mixInv=!!mc.inversions;q.inv=pick(okInv.length?okInv:invs);
  q.indices=pool;q.opts=pool.map(i=>qualities[i]);q.subs=pool.map(i=>root+suffix[i]);q.answer=pick(pool);
  q.base=randomBase(k,chordOffsets(q.answer,q.inv),lo,hi);
  q.tag='根音 '+root+' · '+(q.mixInv?'混入转位':'原位');
  q.title='这是哪种三和弦？';q.hint='留意三音，再听五音。'+(q.mixInv?'含转位，只判性质。':'');
  q.info=chordInfo[q.answer];
  break;}
 case 5:{
  const P=t=>mc.positions.filter(p=>p<=shapes[t].length-1);
  const union=t=>{const a=[0];for(const p of P(t))a.push(...chordOffsets(t,p));return a;};
  const ok=mc.types.filter(t=>basesFor(k,union(t),lo,hi).length);
  q.type=pick(ok.length?ok:mc.types.slice());
  q.posPool=P(q.type);
  q.answer=pick(q.posPool);
  q.indices=q.posPool.slice();q.opts=q.indices.map(i=>['原位','第一转位','第二转位','第三转位'][i]);
  q.subs=q.indices.map(i=>['根音在低音','三音在低音','五音在低音','七音在低音'][i]);
  q.base=randomBase(k,union(q.type),lo,hi);
  q.tag=root+suffix[q.type]+' · '+qualities[q.type];
  q.title='哪个音在最低处？';q.hint='先哼出最低音，再和根音比较。'+([3,8].includes(q.type)?'这次会先给出根音。':'');
  q.info='最低音是'+['根音','三音','五音','七音'][q.answer]+'。改变低音位置，和弦的根音仍是 '+root+'。';
  break;}
 case 6:{
  const M=Math.max(...mc.types.map(t=>Math.max(...shapes[t])));
  q.base=randomBase(k,[0,M],lo,hi);
  q.indices=mc.types.slice();q.opts=q.indices.map(i=>qualities[i]);q.subs=q.indices.map(i=>root+suffix[i]);q.answer=pick(mc.types.slice());
  q.inv=0;q.tag='根音 '+root+' · 原位';
  q.title='这是哪种七和弦？';q.hint='先听三和弦的性质，再找七音。';
  q.info=chordInfo[q.answer];
  break;}
 case 7:{
  const pool=mc.degrees.slice(),len=mc.length;
  q.answer=[pick(pool)];
  while(q.answer.length<len){const cand=pool.filter(f=>f!==q.answer[q.answer.length-1]);q.answer.push(pick(cand.length?cand:pool));}
  q.indices=pool;q.opts=pool.map(f=>func[f]);q.subs=pool.map(f=>fnCN[f]);
  q.mixInv=!!mc.inversions;q.invs=q.answer.map(()=>q.mixInv?pick([0,1,2]):0);
  q.tb=randomBase(k,[0,4,7],lo,hi);
  q.tag=root+' 大调 · '+(q.mixInv?'混入转位':'原位')+' · '+len+' 个和弦';
  q.title='依次听出了哪几个和弦？';q.hint='主和弦定调后，逐格听写 '+len+(q.mixInv?' 个和弦（含转位）。':' 个原位和弦。');
  q.info=q.mixInv
   ? '实际低音的音级依次是 '+q.answer.map((f,j)=>((f+2*q.invs[j])%7)+1).join('、')+'（转位时低音不是根音）。作答只听级数，开头定调的主和弦仍为原位。'
   : '这组和弦都是原位。低音的音级是 '+q.answer.map(i=>i+1).join('、')+'，试着把它们连起来唱。';
  break;}
 case 8:{
  const M=Math.max(...mc.types.map(t=>Math.max(...shapes[t])));
  q.base=randomBase(k,[0,M],lo,hi);
  q.type=pick(mc.types.slice());q.mode=mc.mode;
  q.indices=[1,3];q.opts=['三音','七音'];q.subs=['和弦的三音','和弦的七音'];q.answer=pick([1,3]);
  q.tag='根音 '+root+' · '+root+suffix[q.type]+' · '+qualities[q.type];
  q.title='单音在和弦里是什么角色？';q.hint='先听七和弦，再听单音。';
  q.info='这是 '+root+suffix[q.type]+' 的'+['','三音','','七音'][q.answer]+' '+spellChordTone(k,q.type,q.answer)+'，与根音相距 '+shapes[q.type][q.answer]+' 个半音。';
  break;}
 case 9:{
  q.indices=mc.types.slice();q.opts=q.indices.map(i=>cadenceNames[i]);q.subs=q.indices.map(i=>cadenceSyms[i]);
  q.answer=pick(q.indices);q.voicing=mc.voicing;q.tempo=mc.tempo;
  q.tag='主音 '+root+' · '+(q.voicing?'省略根音':'完整和弦')+' · '+['慢','中','快'][q.tempo]+'速';
  q.title='这组和弦属于哪种终止？';
  q.hint='留意二级的性质、属七是否解决，以及最后落在主和弦还是停在属和弦。';
  q.info=cadenceInfo[q.answer]+'（主音 '+root+'）';
  break;}
 case 10:{
  let M=10;for(const e of mc.exts)M=Math.max(M,extSemis[e]);
  q.base=randomBase(k,[0,M],lo,hi);
  q.indices=mc.exts.slice();q.opts=q.indices.map(i=>extNames[i]);q.subs=q.indices.map(i=>extSubs[i]);
  q.answer=pick(q.indices);
  q.tag='根音 '+root+' · 属七和弦';
  q.title='第二次多了哪个延伸音？';q.hint='先听基础属七和弦，再听加入色彩音的版本。';
  q.info='新增的是 '+extNames[q.answer]+'（'+extSubs[q.answer]+'），比根音高 '+extSemis[q.answer]+' 个半音。先哼出这个音，再听一遍完整和弦。';
  break;}
 case 11:{
  q.base=randomBase(k,mc.ctx?[0,4,7,10]:[0],lo,hi);
  q.indices=[0,1];q.opts=['平直','摇摆'];q.subs=['Straight','Swing'];q.answer=pick([0,1]);
  q.bpm=mc.bpm;q.swing=mc.swing;q.ctx=mc.ctx;q.ratio=swingFeel[q.swing];
  q.tag='4 拍 · '+q.bpm+' BPM · '+(q.ctx?'七和弦':'单音');
  q.title='每拍的两个音如何分配？';q.hint='手打四拍，留意每拍里第二个音出现的时间。';
  q.info=q.answer?('第二个音明显晚于半拍（本组示范为 '+swingFeelNames[q.swing]+'）。实际摇摆感随速度和演奏者变化。'):'每拍平分成两份，第二个音正好在拍子中间（1:1）。';
  break;}
 case 14:{
  q.base=randomBase(k,[0,12],lo,hi);
  q.indices=mc.scales.slice();q.opts=q.indices.map(i=>scales[i].name);q.answer=pick(q.indices);
  q.dir=mc.dir===2?pick([0,1]):mc.dir;
  q.tag='主音 '+root+' · '+(q.dir?'下行':'上行');
  q.title='这是哪一种音阶？';q.hint='先听三音分大小，再听六、七级和变化音。';
  q.info=scales[q.answer].info;
  break;}
 case 24:{
  q.base=randomBase(k,[0,12],lo,hi);
  q.indices=mc.types.slice();q.opts=q.indices.map(i=>bluesScales[i].name);q.answer=pick(q.indices);
  q.dir=mc.dir===2?pick([0,1]):mc.dir;
  q.tag='主音 '+root+' · '+(q.dir?'下行':'上行');
  q.title='这是哪一种蓝调或五声音阶？';q.hint='先听三音，再找蓝调音（♭5 或 ♭3）是否出现。';
  q.info=bluesScales[q.answer].info;
  break;}
 case 20:{
  const M=Math.max(...mc.types.map(t=>Math.max(...shapes[jazzChords[t].shape])));
  q.base=randomBase(k,[0,M],lo,hi);
  q.indices=mc.types.slice();q.opts=q.indices.map(i=>jazzChords[i].sym);q.subs=q.indices.map(i=>jazzChords[i].cn);
  q.answer=pick(q.indices);q.style=mc.style===2?pick([0,1]):mc.style;
  q.tag='根音 '+root+' · '+(['柱式','分解','随机'][mc.style]);
  q.title='这是哪一种爵士和弦？';q.hint='先听三音辨大小，再听五音是否变化、七音是大七还是小七。';
  q.info=jazzChords[q.answer].info;
  break;}
 case 21:{
  q.indices=mc.progs.slice();q.opts=q.indices.map(i=>jazzProgs[i].name);q.subs=q.indices.map(i=>jazzProgs[i].sym);
  q.answer=pick(q.indices);q.tempo=mc.tempo;
  q.tag='主音 '+root+' · '+['慢','中','快'][q.tempo]+'速';
  q.title='这组和弦是哪种爵士进行？';q.hint='先听低音走向，再留意最后是解决到主和弦，还是停在属七和弦。';
  q.info='和弦依次是 '+progChordNames(q)+'（主音 '+root+' 的大调音级拼写）。'+jazzProgs[q.answer].info;
  break;}
 case 23:{
  const M=Math.max(...mc.types.map(t=>Math.max(...shapes[jazzChords[t].shape])));
  q.jz=pick(mc.types);q.type=jazzChords[q.jz].shape;q.role=pick(mc.roles.slice());
  q.base=randomBase(k,[0,M],lo,hi);
  q.indices=[0,1];q.opts=['待巩固','已唱准'];q.answer=1;
  const ch=root+jazzChords[q.jz].sym,tone=spellChordTone(k,q.type,q.role),off=shapes[q.type][q.role];
  q.tag='和弦内音 · '+ch;
  q.title='唱出 '+ch+' 的'+['','三音','五音','七音'][q.role];
  q.hint='先听和弦，在心里找到这个和弦音，再开口唱。核对时钢琴会弹出分解和弦和目标音。';
  q.info='目标音是 '+tone+'（'+ch+' 的'+['','三音','五音','七音'][q.role]+'），与根音相距 '+off+' 个半音。';
  break;}
 case 16:case 17:case 18:case 19:case 22:return makeRhythm(q,mc);
 }
 return q;
}
function answerName(q,v){
 if(v==null)return '—';
 if(q.pitchMode)return midiName(v);
 if(isSeq(q))return v.map(x=>q.id===7?func[x]:q.opts[q.indices.indexOf(x)]).join(' · ');
 const i=q.indices.indexOf(v);
 return i>=0?q.opts[i]+(q.subs&&q.subs[i]?'（'+q.subs[i]+'）':''):String(v);
}
// Isolated chords can ring out. Progressions and rhythm drills keep their own beat.
function blockChord(pitches,duration=2.2,gap=.3){
 return {pitches,duration,gap,release:.42};
}
function drillSounds(q,variant='ask',answer=q.answer){
 if(q.findTonic)return tonicSounds(q,variant);
 const {id,k}=q,lo=q.lo,hi=q.hi;
 const tonic=id===25?dictationScales[q.scale].cue.map(n=>q.tb+n):chord(q.tb??rootPitch(k),0);
 const out=[];
 const add=(pitches,duration=.88,gap=.19)=>out.push({pitches,duration,gap});
 // The interval starts at the end of the entire cue. Leave the notes
 // inside an arpeggio and the rhythm of the following phrase unchanged.
 const endCue=()=>{if(q.cueGap!=null)out[out.length-1].gap=q.cueGap;};
 const ref=(slow=false)=>{
  if(q.singleNote||tonic.length===1)add([q.tb],slow?1.1:.75,.23);
  else out.push(variant==='tonic'?blockChord(tonic):blockChord(tonic,slow?1.8:1.45,.36));
  if(variant!=='tonic')endCue();
 };
 if(RHYTHM_IDS.includes(id))return rhythmSounds(q,variant,answer);
 const degPitch=d=>q.base+(q.offsets??diatonic)[d-1];
 const keyChord=(f,inv)=>{const shape=DEG_SHAPE[f],pc=((k+diatonic[f])%12+12)%12,b=nearestBase(pc,chordOffsets(shape,inv),lo,hi,q.tb+diatonic[f]);return b==null?null:chord(b,shape,inv);};
 switch(id){
  case 0:{
   const a=q.base,b=q.pitchMode?answer:a+(q.dir===1?-answer:answer),slow=variant==='slow';
   if(variant==='first'){add([a],.88,.2);return out;}
   if(q.dir===2&&variant!=='split'){
    if(q.pitchMode)add([a],.66,q.cueGap??.16);
    add([a,b],1.1,.3);
   }
   else{add([a],slow?.95:.66,q.cueGap??.11);add([b],slow?1.15:.95,.2);}
   return out;}
  case 13:{
   const a=q.base,b=a+(q.dir===1?-answer:answer);
   if(variant==='first'){add([a],1.0,.2);return out;}
   add([a],.62,q.cueGap??.11);add([b],.98,.2);return out;}
  case 1:{
   if(variant==='tonic'){ref();return out;}
   const slow=variant==='slow';
   ref(slow);add([degPitch(answer)],slow?1.15:.95,.2);return out;}
  case 2:case 25:{
   if(variant==='tonic'){ref();return out;}
   if(q.playTonic!==false&&(variant==='ask'||variant==='slowAsk'||(q.singleNote&&variant==='slow')))ref(variant!=='ask');
   if(q.singleNote){add([degPitch(answer)],variant==='slow'?1.15:.95,.2);return out;}
   const step=variant==='slow'||variant==='slowAsk'?.95:.62,seq=variant==='other'?answer:q.answer;
   for(const d of seq||[]){if(d==null)continue;add([degPitch(d)],step*.86,step*.14);}
   return out;}
  case 3:case 15:{
   if(id===3){
    const cue=sightPitch(q);
    if(variant==='first'){if(cue!=null)add([cue],1.0,.2);return out;}
    if(variant==='correct'&&cue!=null&&q.cueGap!=null)add([cue],1.0,q.cueGap);
   }
   const step=variant==='slow'?.95:.64,seq=variant==='other'?answer:q.answer;
   for(const d of seq||[]){if(d==null)continue;add([degPitch(d)],step*.86,step*.14);}
   return out;}
  case 4:{
   const inv=q.inv||0;let base=q.base;
   if(variant==='other'&&answer!==q.answer){const b2=nearestBase(k,chordOffsets(answer,inv),lo,hi,q.base);if(b2!=null)base=b2;}
   const tones=chord(base,answer,inv);
   if(variant==='bass'){add([tones[0]],.95,.15);return out;}
   if(variant==='split'){for(const p of tones)add([p],.55,.05);return out;}
   out.push(blockChord(tones));return out;}
  case 5:{
   const pos=Number.isInteger(answer)?answer:q.answer;
   if(variant==='root'){add([q.base],.85,.15);return out;}
   if([3,8].includes(q.type))add([q.base],.6,q.cueGap??.12);
   const tones=chord(q.base,q.type,pos);
   if(variant==='split'){for(const p of tones)add([p],.55,.06);return out;}
   if(variant==='bass'){add([tones[0]],1.0,.2);return out;}
   out.push(blockChord(tones));return out;}
  case 6:case 20:{
   const shape=id===20?jazzChords[answer].shape:answer,tones=chord(q.base,shape,0);
   if(variant==='bass'){add([tones[0]],.95,.15);return out;}
   if(variant==='split'||(id===20&&q.style===1)){for(const p of tones)add([p],.55,.05);return out;}
   out.push(blockChord(tones));return out;}
  case 7:{
   if(variant==='tonic'){ref();return out;}
   if(['ask','correct','slow'].includes(variant))ref(variant==='slow');
   const slow=variant==='slow',seq=variant==='other'?answer:q.answer,invs=q.invs||[];
   (seq||[]).forEach((f,j)=>{if(f==null)return;const tones=keyChord(f,invs[j]||0);if(!tones)return;add(variant==='bass'?[tones[0]]:tones,slow?1.15:.82,slow?.35:.22);});
   return out;}
  case 8:{
   if(variant==='root'){add([q.base],.9,.15);return out;}
   const tones=chord(q.base,q.type,0);
   if(q.mode===1){for(const p of tones)add([p],.5,.05);}else out.push(blockChord(tones));
   endCue();
   add([tones[answer]],1.0,.2);return out;}
  case 9:{
   const slow=variant==='slow',beat=[.96,.8,.66][q.tempo]*(slow?1.25:1);
   for(const [off,shape] of (cadenceBuild[answer]||cadenceBuild[0])){
    const offs=cadenceOffsets(shape,q.voicing),b=centerBase((k+off)%12,offs,lo,hi);
    if(b==null)continue;
    const tones=offs.map(o=>b+o).sort((x,y)=>x-y);
    add(variant==='bass'?[tones[0]]:tones,beat*.86,beat*.2);
   }
   return out;}
  case 10:{
   const shell=[q.base,q.base+4,q.base+10],target=q.base+extSemis[answer],slow=variant==='slow';
   if(variant==='split'){add([target],1.0,.2);return out;}
   out.push(blockChord(shell,slow?2.2:1.75,q.cueGap??(slow?.42:.32)),blockChord(shell.concat(target),slow?2.6:2.2));return out;}
  case 11:{
   const beat=60/q.bpm,ratio=answer===1?q.ratio:.5,pitches=q.ctx?chord(q.base,5,0):[q.base];
   for(let j=0;j<4;j++)for(const part of [ratio,1-ratio]){const len=beat*part;add(pitches,Math.max(.08,len*.8),Math.max(.012,len*.2));}
   return out;}
  case 14:case 24:{
   const notes=(id===14?scales[answer]:bluesScales[answer]).notes,list=q.dir===1?notes.slice().reverse():notes.slice(),step=variant==='slow'?.56:.34;
   for(const off of list)add([q.base+off],step*.9,step*.1);
   return out;}
  case 21:{
   const slow=variant==='slow',beat=[.92,.76,.62][q.tempo]*(slow?1.3:1);
   for(const [off,shape] of (jazzProgs[answer]||jazzProgs[0]).build){
    const b=centerBase((k+off)%12,shapes[shape],lo,hi);
    if(b==null)continue;
    const tones=chord(b,shape,0);
    add(variant==='bass'?[tones[0]]:tones,beat*.82,beat*.22);
   }
   return out;}
  case 23:{
   const tones=chord(q.base,q.type,0),target=tones[q.role];
   if(variant==='root'){add([q.base],1.0,.2);return out;}
   if(variant==='ask'||variant==='other'){out.push(blockChord(tones));return out;}
   for(const p of tones)add([p],variant==='slow'?.62:.42,variant==='slow'?.08:.04);
   endCue();
   add([target],1.05,.22);return out;}
 }
 return out;
}
let ac,take=0,playing=[],timer,bankCache=null,playingBtn=null;
let previewVoice=null,previewToken=0;
function audioContext(){
 if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();
 return ac;
}
// Piano voices share a stereo compressor. Short clicks bypass its attack time.
// Only playback enters this mix, so microphone analysis always sees the raw input.
const playbackBuses=new WeakMap();
function playbackOutputs(ctx){
 const cached=playbackBuses.get(ctx);
 if(cached)return cached;
 const mix=ctx.createDynamicsCompressor();
 mix.threshold.value=-6;
 mix.knee.value=3;
 mix.ratio.value=14;
 mix.attack.value=.001;
 mix.release.value=.09;
 // Leave normal samples linear and round off any transient peaks that get through.
 const guard=ctx.createWaveShaper();
 guard.curve=Float32Array.from({length:2049},(_,i)=>{
  const x=i/1024-1,magnitude=Math.abs(x);
  return magnitude<=.78?x:Math.sign(x)*(.78+.16*Math.tanh((magnitude-.78)/.16));
 });
 mix.connect(guard);guard.connect(ctx.destination);
 const outputs={piano:mix,direct:guard};
 playbackBuses.set(ctx,outputs);
 return outputs;
}
function releaseVoice({node,vol}){
 const now=ac.currentTime;
 try{
  if(vol.gain.cancelAndHoldAtTime)vol.gain.cancelAndHoldAtTime(now);
  else vol.gain.cancelScheduledValues(now);
  vol.gain.setTargetAtTime(0,now,.009);node.stop(now+.045);
 }catch(e){}
}
function releaseKey(){
 previewToken++;
 if(previewVoice)releaseVoice(previewVoice);
 previewVoice=null;
}
function hush(){
 reviewPiano?.stop();releaseKey();stopPlayback();
}
function showPlayback(button,on){
 if(button.classList.contains('player')){
  const motion=button.getAnimations?.({subtree:true})||[];
  if(on){
   for(const a of motion)if(a.id==='wave-release')a.cancel();
   button.setAttribute('aria-label','点击停止');
  }else{
   button.removeAttribute('aria-label');
   // Capture the current phase before removing .playing. Hidden and reduced-motion bars have no animation.
   const bars=motion.filter(a=>a.animationName==='vibe').map(a=>a.effect.target);
   const from=bars.map(bar=>getComputedStyle(bar).transform);
   bars.forEach((bar,i)=>bar.animate([{transform:from[i]},{transform:'scaleY(1)'}],
    {id:'wave-release',duration:340,easing:'cubic-bezier(.22,.65,.3,1)'}));
  }
 }else if(on){
  button.dataset.back=button.innerHTML;
  const spot=button.querySelector('.play');
  if(spot)spot.innerHTML=ic('stop',22);
  else button.innerHTML=ic('stop',16)+'停止';
 }else if(button.dataset.back){
  button.innerHTML=button.dataset.back;
  delete button.dataset.back;
 }
 button.classList.toggle('playing',on);
}
function stopPlayback(){
 take++;clearTimeout(timer);clearTimeout(autoTimer);autoTimer=null;
 if(playingBtn){showPlayback(playingBtn,false);playingBtn=null;}
 for(const voice of playing)releaseVoice(voice);
 playing=[];
}
function pianoSamples(){
 if(bankCache&&bankCache.src===pianoBank)return bankCache.list;
 const list=[];
 if(Array.isArray(pianoBank))for(const s of pianoBank){
  if(!s)continue;const key=Number(s.key),hz=Number(s.hz);
  if(Number.isFinite(key)&&Number.isFinite(hz)&&hz>0&&typeof s.b64==='string'&&s.b64.length)list.push({key,hz,b64:s.b64,p:null});
 }
 list.sort((a,b)=>a.key-b.key);bankCache={src:pianoBank,list};return list;
}
function nearestSample(list,pitch){
 let best=null,bd=Infinity;
 for(const s of list){const d=Math.abs(s.key-pitch);if(d<bd){bd=d;best=s;}}
 return best;
}
function decodeSample(ctx,s){
 const bin=atob(s.b64),arr=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
 return new Promise((resolve,reject)=>{
  let done=false;const ok=b=>{if(!done){done=true;resolve(b);}},bad=e=>{if(!done){done=true;reject(e);}};
  try{const p=ctx.decodeAudioData(arr.buffer,ok,bad);if(p&&typeof p.then==='function')p.then(ok,bad);}catch(e){bad(e);}
 });
}
function loadSample(ctx,s){
 if(!s.p)s.p=decodeSample(ctx,s).catch(e=>{s.p=null;throw e;});
 return s.p;
}
const PIANO_GAIN=1.2;
function pianoVoice(sample,buffer,pitch,t,duration,gain,release=.075){
 const node=ac.createBufferSource(),vol=ac.createGain();
 node.buffer=buffer;
 node.playbackRate.value=440*Math.pow(2,(pitch-69)/12)/sample.hz;
 const att=Math.min(.006,duration*.25),rel=Math.min(release,duration*.4);
 vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(gain,t+att);
 vol.gain.setValueAtTime(gain,t+duration-rel);vol.gain.linearRampToValueAtTime(0,t+duration);
 node.connect(vol);vol.connect(playbackOutputs(ac).piano);
 node.start(t);node.stop(t+duration+.02);
 const rec={node,vol};
 node.onended=()=>{
  node.disconnect();vol.disconnect();
  if(previewVoice===rec)previewVoice=null;
  const i=playing.indexOf(rec);if(i>=0)playing.splice(i,1);
 };
 return rec;
}
// Trying a key must never cancel the music that establishes the tonic.
async function previewKey(pitch){
 releaseKey();const token=previewToken;
 try{
  const ctx=audioContext();
  if(ctx.state!=='running')await ctx.resume();
  const sample=nearestSample(pianoSamples(),pitch);
  const buffer=await loadSample(ctx,sample);
  if(token===previewToken)previewVoice=pianoVoice(sample,buffer,pitch,ctx.currentTime,.6,PIANO_GAIN);
 }catch(e){if(token===previewToken)toast('无法试音，请再按一次琴键。');}
}
async function hear(events,button,onStart){
 if(!events||!events.length)return false;
 const wasPlaying=button&&button.classList.contains('playing');hush();
 if(wasPlaying)return false;
 const tag=take;
 try{
  audioContext();
  if(ac.state!=='running')await ac.resume();
  if(tag!==take)return false;
  const bank=pianoSamples();if(!bank.length)throw new Error('no samples');
  const need=new Map();
  for(const ev of events)for(const pitch of ev.pitches){const s=nearestSample(bank,pitch);if(s&&!need.has(s))need.set(s,null);}
  const keys=[...need.keys()];
  const bufs=await Promise.all(keys.map(s=>loadSample(ac,s)));
  if(tag!==take)return false;
  keys.forEach((s,i)=>need.set(s,bufs[i]));
  let start=ac.currentTime+.035;
  if(onStart)onStart(start);
  for(const {pitches,duration,gap,release} of events){
   const gain=PIANO_GAIN/Math.sqrt(Math.max(1,pitches.length));
   for(const pitch of pitches){
    const s=nearestSample(bank,pitch),buffer=s&&need.get(s);if(!buffer)continue;
    playing.push(pianoVoice(s,buffer,pitch,start,duration,gain,release));
   }
   start+=duration+gap;
  }
  if(button){playingBtn=button;showPlayback(button,true);}
  timer=setTimeout(()=>{if(tag===take)stopPlayback();},Math.max(20,(start-ac.currentTime-events[events.length-1].gap)*1000));
  return true;
 }catch(e){hush();toast('音频未能播放：请确认音源已打包，或更新系统 WebView / Chrome。');return false;}
}
