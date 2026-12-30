const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const assets=__dirname+'/../app/src/main/assets/';
const ROOT=assets+'js/';
const page=fs.readFileSync(assets+'index.html','utf8');
const files=Array.from(page.matchAll(/<(?:script|link) [^>]*?(?:src|href)="([^"]+)"/g),m=>m[1]);
assert.deepEqual(files,['styles.css','js/theme.js','audio/piano.js','js/score.js','js/icons.js','js/engine.js','js/chords.js','js/rhythm.js','js/metronome.js','js/instruments.js','js/review.js','js/singing.js','js/app.js']);
for(const file of files)assert.ok(fs.existsSync(assets+file),file);
const bank=vm.runInNewContext(fs.readFileSync(assets+'audio/piano.js','utf8')+'\npianoBank');
assert.equal(bank.length,21);
bank.forEach(({key,b64,hz},index)=>{
 assert.equal(key,36+index*3);
 const bytes=Buffer.from(b64,'base64');
 assert.equal(bytes.toString('ascii',0,4),'fLaC');
 assert.equal(bytes[4]&127,0); // First metadata block must be STREAMINFO.
 assert.equal(bytes.readUIntBE(18,3)>>>4,44100);
 assert.equal((bytes[20]>>>1)&7,1); // Two channels.
 assert.equal(((bytes.readUInt16BE(20)>>>4)&31)+1,16);
 assert(bytes.readUInt32BE(22)>44100*3);
 assert(Math.abs(69+12*Math.log2(hz/440)-key)<.5);
});
const js=['theme','score','icons','engine','chords','rhythm','metronome','instruments','review','singing','app'].map(file=>fs.readFileSync(ROOT+file+'.js','utf8')).join('\n');
assert.doesNotMatch(page+js,/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|eval)\s*\(|<iframe|https:\/\//);
const noop=()=>{};
const el={innerHTML:'',addEventListener:noop,querySelector:noop};
const context={
 console,assert,getComputedStyle:()=>({getPropertyValue:()=>'#f7f8f5'}),
 document:{documentElement:{dataset:{}},addEventListener:noop,getElementById:()=>el,
  body:{classList:{remove:noop,add:noop}},querySelectorAll:()=>[],querySelector:()=>el},
 window:{matchMedia:()=>({matches:false,addEventListener:noop}),addEventListener:noop,removeEventListener:noop,scrollTo:noop},
 localStorage:{getItem:()=>null},history:{replaceState:noop,pushState:noop},clearTimeout:noop
};
// A process restart can happen before WebView has flushed its localStorage.
// The Android host supplies the last choice before the first paint.
for(const [android,theme,mode] of [
 ['dark:blue:auto','blue','dark'],['dark:orange:light','orange','light'],
 ['light:purple:dark','purple','dark'],['light:deleted:auto','mint','light']
]){
 const dataset={android};
 vm.runInNewContext(fs.readFileSync(ROOT+'theme.js','utf8'),{
  ...context,document:{...context.document,documentElement:{dataset}},
  localStorage:{getItem:()=>'{"color":"mint","mode":"light"}'}
 });
 assert.equal(dataset.theme,theme);
 assert.equal(dataset.mode,mode);
}
function run(){
 render=autoPlay=hush=()=>{};
 const menuHtml=home();
 assert(!menuHtml.includes('data-act="settings"'));
 assert(menuHtml.includes('data-act="appearance"'));
 assert.equal(document.documentElement.dataset.theme,'mint');
 assert.equal(document.documentElement.dataset.mode,'light');
 const dialog=appearance.sheet();
 assert.deepEqual(Array.from(dialog.matchAll(/data-theme="([a-z]+)"/g),m=>m[1]),['mint','blue','purple','orange']);
 assert.equal(menuHtml.match(/data-act="start:/g).length,25);
 assert.equal(menuHtml.match(/data-act="tool:/g).length,4);
 for(const id of ['piano','metronome','vocal','tuner'])assert(menuHtml.includes('data-act="tool:'+id+'"'));
 const keys=instrumentKeys(48,72,[48,52,55],48);
 assert.equal(keys.match(/data-note=/g).length,25);
 assert.equal(keys.match(/marked/g).length,3);
 assert.equal(keys.match(/root-note/g).length,1);
 assert.equal(config.keyLabels,1);
 assert.equal(keyLabel(60),'C4');assert.equal(keyLabel(61),'');
 for(let root=48;root<60;root++){
  for(let i=0;i<shapes.length;i++){
   const notes=chord(root,i);
   const match=identifyChord([...notes,root+12].reverse());
   assert.equal(match.symbol,names[root%12]+suffix[i]);
   assert.equal(match.quality,qualities[i]);
  }
 }
 for(const [notes,symbol] of [
  [[64,67,72],'C/E'],[[55,60,64,72],'C/G'],[[66,69,74],'D/F♯'],
  [[60,64,71],'Cmaj7(no5)'],[[60,64,70],'C7(no5)'],
  [[60,62,67],'Csus2'],[[60,65,67],'Csus4'],[[60,64,67,74],'Cadd9'],
  [[60,64,67,69],'C6'],[[57,60,64,67],'Am7'],[[60,64,67,70,74],'C9']
 ])assert.equal(identifyChord(notes).symbol,symbol);
 for(const notes of [[],[60],[60,64],[60,67,72],[60,61,62]])assert.equal(identifyChord(notes),null);
 const warmup={root:60,pattern:'1 3058',direction:'back',steps:2,rest:3,bpm:120,cue:true};
 const practice=buildWarmup(warmup);
 assert.equal(practice.groups,5);
 assert.equal(practice.range,'C4 – D5');
 assert.deepEqual(practice.events.filter(e=>e.index===-1).map(e=>e.key),[60,61,62,61,60]);
 assert.deepEqual(practice.events[0].pitches,[60,64,67]);
 assert.equal(practice.events[0].duration,1);
 assert.deepEqual(practice.events[3].pitches,[]);
 assert.equal(practice.events.filter(e=>e.index===-2&&e.duration===1.5).length,4);
 assert.equal(practice.events.at(-1).index,4);
 assert.equal(buildWarmup({...warmup,direction:'down'}).range,'B♭3 – C5');
 assert.equal(buildWarmup({...warmup,steps:0,cue:false}).events.length,5);
 const paused=buildWarmup({...warmup,cueGap:.35}).events;
 assert.deepEqual(paused,practice.events.map(e=>e.index===-1?{...e,gap:.35}:e));
 assert(buildWarmup({...warmup,cueGap:-1}).error);
 assert(buildWarmup({...warmup,cue:false,cueGap:1}).events.every(e=>!e.gap));
 for(const pattern of ['00','9','<b>','1'.repeat(33)])assert(buildWarmup({...warmup,pattern}).error);
 assert(buildWarmup({...warmup,root:84}).error);
 for(const [_,pattern] of warmupPatterns.slice(0,-1))assert(buildWarmup({...warmup,pattern}).events.length);

 assert.equal(estimatePitch(new Float32Array(4096),48000),null);
 for(const rate of [44100,48000,96000])for(const note of numberRange(36,96))for(const cents of [-33,0,28]){
  const f=hzFor(note,442)*2**(cents/1200);
  const samples=Float32Array.from({length:rate>64000?8192:4096},(_,i)=>{
   const phase=2*Math.PI*f*i/rate;
   return .25*Math.sin(phase)+.10*Math.sin(phase*2)+.07*Math.sin(phase*3);
  });
  const reading=tuningFor(estimatePitch(samples,rate),442);
  assert.equal(reading.note,note);
  assert(Math.abs(reading.cents-cents)<=3,JSON.stringify({rate,note,cents,reading}));
 }
 console.log('Passed tool menu, piano, vocal warmup and tuner checks');
 const {parseRhythm,quarter,duration,toggleMark,restore,total:beatTicks,beats,examples}=metronomeNotation;
 for(const ticks of [480,240,120,60,30,15])for(const tone of [0,1,2,3])for(const mark of [null,3,5]){
   const original=mark?[ticks,tone,mark]:[ticks,tone],note=original.slice();
   toggleMark(note,'.');
   assert.equal(duration(note),duration(original)*1.5);
   assert.equal(note[1],tone);
   assert.equal(note[2],mark??undefined);
   assert.deepEqual(restore(clone({bpm:96,notes:[note]})).notes,[note]);
   toggleMark(note,'.');
   assert.deepEqual(note,original);
 }
 assert.equal(beats(beatTicks(parseRhythm('32.'))),'3/16 拍');
 assert.deepEqual(parseRhythm('♩ ♪ ♪ ♩ ♩'),parseRhythm('4 8 8 4 4'));
 assert.deepEqual(parseRhythm('4 3 .'),parseRhythm('4. 3'));
 assert.equal(beatTicks(parseRhythm('4. 3')),quarter);
 assert.equal(beatTicks(parseRhythm('4 3 5')),quarter*4/5);
 assert.deepEqual(parseRhythm('r8 5 5 . .'),[[60,3]]);
 assert.throws(()=>parseRhythm('.'));
 assert.deepEqual(restore({bpm:90,notes:[[40,2],[24,3]]}).notes,[[60,2,3],[30,3,5]]);
 for(const [,notes] of examples)assert.equal(beatTicks(notes),4*quarter);
 const previousConfig=config;
 config=defaultConfig();config.autoNext=false;
 const pitch={...DEFAULTS[0],lo:36,hi:96,intervals:INTERVAL_ALL.slice(),pitchMode:true};
 assert.match(validateCfg(0,{...pitch,reference:69,hi:68}),/超出/);
 assert.match(validateCfg(0,{...pitch,reference:36,dir:1}),/方向/);
 assert.match(validateCfg(0,{...pitch,reference:96,dir:2}),/方向/);
 assert.match(validateCfg(0,{...pitch,reference:97}),/参考音/);
 for(const reference of [-1,...numberRange(36,96)])for(const dir of [0,1,2,3]){
   const mc=config.m[0]={...pitch,dir,reference};
   const valid=reference===-1||dir===3||(dir===1?reference>=48:reference<=84);
   assert.equal(!validateCfg(0,mc),valid);
   if(!valid)continue;
   startModule(0);
   const q=session.q,sign=q.dir===1?-1:1;
   if(reference>=0)assert.equal(q.base,reference);
   assert.equal(q.base%12,q.k);
   assert.equal(q.answer,q.base+sign*q.interval);
   assert.deepEqual(drillSounds(q,'first').map(e=>e.pitches),[[q.base]]);
   const pair=[q.base,q.answer];
   assert.deepEqual(drillSounds(q,'split').flatMap(e=>e.pitches),pair);
   assert.deepEqual(drillSounds(q).map(e=>e.pitches),q.dir===2?[[q.base],pair]:[[q.base],[q.answer]]);
   const keys=pitchKeyboard(session);
   for(const target of q.indices){
    assert(target>=mc.lo&&target<=mc.hi);
    assert(keys.includes('data-act="choose:'+target+'"'));
    assert.deepEqual(drillSounds(q,'other',target).flatMap(e=>e.pitches).slice(-2),[q.base,target]);
   }
   assert(!keys.includes('data-act="choose:'+q.base+'"'));
   setIntervalMode(q,{...mc,pitchMode:false});
   assert.equal(q.answer,q.interval);
   assert.deepEqual(drillSounds(q).flatMap(e=>e.pitches),pair);
   setIntervalMode(q,mc);
   assert.equal(q.answer,pair[1]);
   choose(q.indices.find(n=>n!==q.answer));
   assert(session.done&&!session.ok&&session.answered===1);
   assert.match(pitchKeyboard(session),/miss/);
   assert.match(pitchKeyboard(session),/good/);
   advance();choose(session.q.answer);
   assert(session.done&&session.ok&&session.answered===2&&session.correct===1);
 }
 console.log('Passed piano answers, fixed and random references, direction, switching and grading checks');
 config=defaultConfig();config.finder.enabled=true;config.autoNext=false;
 startModule(1);
 for(let i=0;i<120;i++){
   const q=session.q;
   assert(q.findTonic);
   assert.equal(q.base%12,q.answer);
   for(const melody of [true,false]){
     q.melody=melody;q.extra=false;
     const plain=drillSounds(q);
     q.extra=true;
     const withNoise=drillSounds(q);
     assert.equal(withNoise.length,plain.length+3);
     assert.deepEqual(withNoise.slice(0,-3).map(e=>e.pitches),plain.map(e=>e.pitches));
     assert.deepEqual(drillSounds(q),withNoise);
     assert(withNoise.every(e=>e.pitches.every(p=>p>=q.lo&&p<=q.hi)));
     assert(withNoise.slice(-3).every(e=>e.pitches.length===1&&e.pitches[0]%12!==q.answer));
   }
   assert.deepEqual(drillSounds(q,'correct')[0].pitches,[q.base]);
   assert(!finderView(session,'').includes('主音是 '+names[q.answer]));
   grade(true);grade(true);
   assert.equal(session.answered,i+1);
   assert.equal(session.cycleCount,0);
   nextQuestion(false);
   assert.notEqual(session.q.answer,q.answer);
 }
 session=null;config=previousConfig;
 for(const mark of [3,5]){
   const notes=[[60,1],[180,2,mark]];
   for(const [cursor,expected] of [[2,[[60,1],[180,2]]],[2,[[60,1],[120,2]]],[1,[[60,1]]]]){
     assert.equal(metronomeNotation.eraseBefore(notes,2),cursor);
     assert.deepEqual(notes,expected);
   }
 }
 assert.equal(octaveShift(60,72),-12);
 assert.equal(octaveShift(72.2,60),12);
 console.log('Passed tonic, metronome, dot and tuplet checks');
 const modal={...DEFAULTS[25],octave:4};
 assert.equal(validateCfg(25,modal),'');
 assert(validateCfg(2,{...DEFAULTS[2],length:1}));
 for(const invalid of [{scale:-1},{scale:12},{custom:[]},{custom:[0,12]},{custom:[0,0]},{side:4},{octave:1},{length:0},{length:9},{lo:60,side:2}]){
  assert(validateCfg(25,{...modal,...invalid}));
 }
 const single=newTask(25,0,modal);
 for(const bad of [-1,10.01,NaN,'1',false])assert(validateCfg(25,{...modal,cueGap:bad}));
 assert(validateCfg(25,{...modal,playTonic:0}));
 for(const scale of dictationScales.keys())for(const length of [1,2,8]){
  const q=newTask(25,0,{...modal,scale,length,playTonic:false,cueGap:1.25});
  const targets=drillSounds(q,'correct');
  assert.equal(targets.length,length);
  assert.deepEqual(drillSounds(q),targets);
  for(const variant of ['slow','slowAsk']){
   assert.deepEqual(drillSounds(q,variant).map(e=>e.pitches),targets.map(e=>e.pitches));
  }
  const manual=drillSounds(q,'tonic');
  assert.equal(manual.length,1);
  assert.equal(manual[0].pitches.length,length===1||scale===CUSTOM_SCALE?1:3);
  assert.doesNotMatch(q.title+q.hint,/第二个音|先听/);
  setDictationCue(q,true);
  assert.equal(drillSounds(q)[0].gap,1.25);
  assert.deepEqual(drillSounds(q).slice(1),targets);
 }
 // Only the boundary after the reference may move, even in a broken chord.
 for(const [id,settings,v,index] of [
  [0,{dir:0},'ask',0],[0,{dir:1},'other',0],[0,{dir:2},'split',0],[0,{dir:2,pitchMode:true},'ask',0],
  [1,{},'ask',0],[2,{},'ask',0],[2,{},'slowAsk',0],[5,{types:[3]},'ask',0],[5,{types:[8]},'split',0],
  [7,{},'ask',0],[7,{},'slow',0],[8,{mode:0},'ask',0],[8,{mode:1},'ask',3],
  [10,{},'ask',0],[13,{},'correct',0],[23,{types:[0]},'correct',3],[23,{types:[8]},'correct',4],
  [25,{},'ask',0],[25,{},'slow',0]
 ]){
  const q=newTask(id,0,{...DEFAULTS[id],...settings});
  const original=drillSounds(q,v);
  assert(original.length>index+1);
  for(const cueGap of [0,.25,1.35,10]){
   const changed=drillSounds({...q,cueGap},v);
   assert.deepEqual(changed,original.map((e,i)=>i===index?{...e,gap:cueGap}:e),id+' '+v);
  }
 }
 const both=newTask(0,0,{...DEFAULTS[0],dir:2,cueGap:1});
 assert.equal(drillSounds(both).length,1);
 const sight=newTask(3,0,{...DEFAULTS[3],reference:69});
 const demo=drillSounds(sight,'correct');
 assert.equal(demo.length,sight.answer.length);
 assert.deepEqual(drillSounds({...sight,cueGap:.4},'correct'),[{pitches:[69],duration:1,gap:.4},...demo]);
 assert.deepEqual(drillSounds({...sight,cueGap:.4,reference:-3},'correct'),demo);
 const finder=newTonicTask(null,{extra:true,melody:true},.65);
 assert.equal(drillSounds(finder).at(-4).gap,.65);
 console.log('Passed automatic and manual cues, silent starts and reference timing');
 assert.deepEqual(drillSounds(single,'tonic')[0].pitches,[60]);
 assert.deepEqual([3,6].map(d=>drillSounds(single,'other',d)[0].pitches[0]),[64,57]);
 assert.equal(dictationPitchName(single,6),'A3');
 assert.deepEqual(singleNotePool(0,{...modal,side:3}).choices[5],[9,-3]);
 assert.equal(singleNotePool(0,{...modal,octave:-1,lo:60,hi:84}).base,72);
 const minor=newTask(25,0,{...modal,scale:1});
 assert.deepEqual(minor.opts,['1','2','♭3','4','5','♭6','♭7']);
 assert.equal(dictationPitchName(minor,6),'A♭3');
 assert.deepEqual(drillSounds(minor,'other',6)[0].pitches,[56]);
 assert.match(scoreSVG([6],0,0,[],1,-1),/低音♭6/);
 assert.match(scoreSVG([7],0,2,[],2),/>♮<\/text>/);
 assert.match(scoreSVG([4],0,1,[],5),/>♯4<\/text>/);
 for(const id of [16,17,22]){
  assert(validateCfg(id,{...DEFAULTS[id],precision:4}));
  for(const [i,level] of tapLevels.entries()){
   const q=newTask(id,0,{...DEFAULTS[id],precision:i});
   assert.equal(q.precision,i);
   assert(judgeTaps([level.mean,-level.mean,level.mean],i).ok);
   assert(!judgeTaps([level.mean+1,-level.mean-1,level.mean+1],i).ok);
   assert(judgeTaps([0,-level.max,0],i).ok);
   assert(!judgeTaps([0,level.max+1,0],i).ok);
  }
 }
 assert.deepEqual(tapLevels.map((_,i)=>judgeTaps([70,-70,70],i).ok),[true,true,false,false]);
 console.log('Passed modal direction, scale spelling, register and tap tolerance boundaries');
 for(const [scale,options] of [[7,'1 2 3 5 6'],[8,'1 ♭3 4 5 ♭7'],[9,'1 2 ♭3 3 5 6'],[10,'1 ♭3 4 ♭5 5 ♭7'],[CUSTOM_SCALE,'3 6']]){
  const q=newTask(25,0,{...modal,scale});
  assert.equal(q.opts.join(' '),options);
  const pitches=q.indices.map(d=>drillSounds(q,'other',d)[0].pitches[0]);
  if(scale===CUSTOM_SCALE)assert.deepEqual(pitches,[64,57]);
  else assert.deepEqual(pitches.map(n=>n%12),bluesScales[10-scale].notes.slice(0,-1));
 }
 const alternating=scoreSVG([3,4,3,4],0,2,[],9);
 assert.equal(alternating.match(/>♮<[/]text>/g).length,2);
 assert.equal(alternating.match(/>♭<[/]text>/g).length,2);
 const pc=p=>((p%12)+12)%12;
 const triad=(p,k,t,i)=>{
    const shape=[[0,4,7],[0,3,7],[0,3,6],[0,4,8]][t];
    assert.equal(p.length,3);
    assert(p[0]<p[1]&&p[1]<p[2]);
    assert.equal(p.map(x=>pc(x-k)).sort((a,b)=>a-b).join(),shape.join());
    const pos=shape.indexOf(pc(p[0]-k));
    if(i!=null)assert.equal(pos,i);
    return pos;
 };
 const shapesD=[0,1,1,0,0,1,2],digits=[0,2,4,5,7,9,11];
 let total=0,checks=0,rejected=[],failed=[],valid=0;
 const invStat={4:[0,0,0],7:[0,0,0]};
 function verify(id,mc){
    const q=session.q,k=q.k,ans=q.answer;
    assert(q&&q.title&&q.hint&&q.info&&q.tag,'text');
    const check=(v='ask',a=ans)=>{
       const ev=drillSounds(q,v,a);
       assert(ev&&ev.length,'empty '+v);
       const rows=ev.map((e,i)=>{
        const p=e.pitches;
        assert(p.length&&p.every(x=>Number.isInteger(x)&&x>=mc.lo&&x<=mc.hi),'bad '+v+' '+[a,p,'in',mc.lo,mc.hi]);
        assert(e.duration>0&&e.gap>=0,'timing');
        if(p.length>=3&&([4,5,6,8,10,20,23].includes(id)||v==='tonic')){
         assert(e.duration>=1.7&&e.release>=.35,'short isolated chord in '+id);
        }
        if([9,11,21].includes(id)||(id===7&&i>0))assert(!e.release,'do not stretch progressions or rhythm');
        return p;
       });
       checks++;
       return rows;
    };
    const events=check(),p=events.flat();
    assert.equal(JSON.stringify(events),JSON.stringify(check()),'changed on replay');
    check('correct');check('slow');
    if(!subjective(q)&&!tap(q)){
     if(isSeq(q)){
       for(const n of q.indices)check('other',ans.map(()=>n));
     }else for(const n of q.indices)check('other',n);
    }
    if(mc.root>=0)assert.equal(k,mc.root,'key');
    if(id===0||id===13){assert.equal(p.length,2);assert.equal(pc(p[0]),k);assert.equal(p[1]-p[0],q.dir===1?-ans:ans);assert(mc.intervals.includes(ans));}
    if([1,2,3,15].includes(id)){
        const aa=[ans].flat(),m=p.slice(-aa.length);
        assert(m.every((x,j)=>x-digits[aa[j]-1]===m[0]-digits[aa[0]-1]&&pc(x-digits[aa[j]-1])===k),'melody');
        if([1,2].includes(id))assert.equal(check('tonic').flat().join(),events[0].join());
        if(id===3)assert.equal(check('first').flat().join(),String(m[0]));
    }
    if(id===25){
      const {notes:steps,cue}=dictationScales[mc.scale],seq=[ans].flat();
      assert.equal(seq.length,mc.length);
      assert.equal(events.length,seq.length+1);
      assert.equal(pc(q.base),k);
      assert.deepEqual(events[0],q.singleNote?[q.base]:cue.map(n=>n+q.tb));
      assert.deepEqual(check('tonic')[0],events[0]);
      assert.deepEqual(check('correct'),events.slice(1));
      assert.deepEqual(check('slow').slice(-seq.length),events.slice(1));
      for(const [i,d] of seq.entries()){
       assert(dictationPool(mc).includes(d));
       const offset=events[i+1][0]-q.base;
       assert.equal(pc(offset),steps[d-1]);
       if(!q.singleNote)assert.equal(offset,steps[d-1]);
       else if(mc.side===1)assert(offset>0);
       else if(mc.side===2)assert(offset<0);
      }
      assert.doesNotMatch(score(q),/undefined|NaN/);
    }
    if(id===4){
       const inv=triad(p,k,ans,mc.inversions?null:0);
       assert.equal(check('split').flat().join(),p.join());assert.equal(check('bass').flat().join(),String(p[0]));
       if(mc.inversions)invStat[4][inv]++;
    }
    if(id===5){
     const pos=shapes[q.type].indexOf(pc(events.at(-1)[0]-k));assert.equal(pos,ans);
     assert.equal(pc(check('root')[0][0]),k)
    }
    if(id===7){
       assert.equal(ans.length,mc.length);
       assert.equal(events.length,mc.length+1);
       triad(events[0],k,0,0);
       const chords=events.slice(1),bass=check('bass').flat();
       assert.equal(bass.join(),chords.map(c=>c[0]).join());
       assert.equal(JSON.stringify(check('slow')),JSON.stringify(events));
       assert.equal(JSON.stringify(check('other',ans).slice(-ans.length)),JSON.stringify(chords));
       chords.forEach((c,i)=>{
         const inv=triad(c,k+digits[ans[i]],shapesD[ans[i]],mc.inversions?null:0);
         if(mc.inversions)invStat[7][inv]++;
       });
    }
    if(id===14||id===24)assert.equal(p.at(-1)-p[0],q.dir===1?-12:12);
    if([16,17,18,19,22].includes(id))assert(p.every(x=>x===p[0]));
    if(hasReviewPiano(q)&&q.indices.length>1){
     const other=x=>q.indices.find(v=>v!==x);
     const choice=isSeq(q)?ans.map(other):other(ans);
     const frames=reviewFrames(q,choice);
     const [first,last]=reviewRange(frames);
     assert(first>=RANGE_LO&&last<=RANGE_HI&&!isBlackKey(first)&&!isBlackKey(last));
     assert.equal(frames.length,isSeq(q)?ans.length:1);
     const mine=check('other',choice);
     const samePitches=(a,b)=>assert.equal([...new Set(a)].sort().join(),[...new Set(b)].sort().join());
     frames.forEach(({shared,good,miss},i)=>{
      const keys=shared.concat(good,miss);
      assert(keys.every(n=>n>=first&&n<=last));
      assert.equal(new Set(keys).size,keys.length);
      const target=rows=>isSeq(q)?rows.slice(-ans.length)[i]:[1,5,8,10].includes(id)||q.singleNote?rows.at(-1):rows.flat();
      const context=[1,8].includes(id)||q.singleNote?[]:shared;
      samePitches(context.concat(good),target(events));
      samePitches(context.concat(miss),target(mine));
     });
    }
    if(id===23)check('root');
    if([10,20].includes(id))check('split');
    total++;
 }
 function group(id,lo,hi,overrides,rounds,required){
    const mc=config.m[id]={...clone(DEFAULTS[id]),lo,hi,...overrides};
    try{
      const err=validateCfg(id,mc);
      if(err){if(required)rejected.push([id,lo,hi,overrides,err]);return;}
      valid++;
      session=null;startModule(id);
      for(let n=0;n<rounds;n++){
        if(n){session.cycleCount++;nextQuestion(false)}
        verify(id,mc);
      }
    }catch(e){if(failed.length<8)console.log(id,lo,hi,JSON.stringify(overrides),String(e),e.stack.split('\n').slice(1,4),JSON.stringify(session?.q)?.slice(-650));failed.push(id);}
 }
 for(const id of MODULE_IDS){
   assert(!validateCfg(id,config.m[id]),'default '+id);
   for(const [lo,hi] of [[36,72],[48,84],[60,96],[48,72],[60,84],[39,68],[65,95],[36,96]]){
    group(id,lo,hi,{},30,true);
    if([4,7].includes(id))for(const len of (id===7?[2,3,4,5,6]:[3]))group(id,lo,hi,{inversions:true,...(id===7?{length:len}:{})},30,true);
    if(MELODY.includes(id))group(id,lo,hi,{tonic:-1,rotateN:2},30,false);
    if(id===9)group(id,lo,hi,{voicing:1},30,true);
    if(id===11)group(id,lo,hi,{ctx:1},30,true);
   }
   for(const lo of [36,52,60,72,84])for(const hi of [lo+5,lo+11,lo+12,lo+17,lo+20]){
     if(hi>96)continue;
     group(id,lo,hi,{},8,false);
     if([4,7].includes(id))group(id,lo,hi,{inversions:true},10,false);
   }
 }
 for(const id of [0,1,2,3,4,13,14,15,24])group(id,60,72,MELODY.includes(id)?{tonic:0}:{root:0,...([0,13].includes(id)?{dir:0}:{})},20,true);
 for(let k=0;k<12;k++)for(const id of MODULE_IDS)group(id,48,84,MELODY.includes(id)?{tonic:k}:{root:k},8,true);
 for(const custom of [ALL,[0],[1,3,4,6,7],[2,8,9,11]])group(25,48,72,{scale:CUSTOM_SCALE,custom,length:8},12,true);
 for(let tonic=0;tonic<12;tonic++)for(let scale=0;scale<dictationScales.length;scale++){
  for(let side=0;side<4;side++)group(25,48,84,{tonic,scale,side},3,true);
  for(let length=2;length<=8;length++)group(25,48,84,{tonic,scale,length},2,true);
 }
 console.log({total,checks,valid,invStat,rejected:rejected.slice(0,9),rejects:rejected.length,failed:failed.length,modules:[...new Set(failed)]});
 assert(invStat[4].every(v=>v>10)&&invStat[7].every(v=>v>10));
 assert.equal(failed.length,0);
 assert.equal(rejected.length,0);
}
vm.runInNewContext(js+'\n('+run.toString()+')()',context,{timeout:25000});

// Stub the device and clock. These tests never access a real microphone.
async function tunerLifecycle(){
 const fields={},node=id=>fields[id]??={classList:{add(){},remove(){}},style:{},disabled:false};
 node('#standard').value='440';node('#reference').value='69';
 let requested=0,stopped=0,resolve;
 const track={stop(){stopped++}},input={getTracks:()=>[track],getAudioTracks:()=>[track]};
 navigator.mediaDevices={getUserMedia:({video})=>{
  assert.equal(video,false);requested++;
  return new Promise(done=>{resolve=done});
 }};
 ac={state:'running',sampleRate:48000,
  createMediaStreamSource:()=>({connect(){},disconnect(){}}),
  createAnalyser:()=>({disconnect(){},getFloatTimeDomainData(buf){
   for(let i=0;i<buf.length;i++)buf[i]=.4*Math.sin(i*440*2*Math.PI/48000);
  }})};
 const body={querySelector:node};
 const suspend=mountTuner(body);
 assert.doesNotMatch(body.innerHTML,/mic-dock|listen-msg|松开保留读数|声音仅在本机分析/);
 assert.equal(requested,1);
 await suspend.resume();
 assert.equal(requested,1);
 suspend();resolve(input);await Promise.resolve();
 assert.equal(stopped,1);
 document.hidden=true;await suspend.resume();assert.equal(requested,1);
 document.hidden=false;
 const current=suspend.resume();
 resolve(input);await current;
 assert.equal(node('#tune-note').textContent,'A4');
 assert.equal(node('#play-ref').disabled,false);
 suspend();suspend();assert.equal(stopped,2);
 const next=suspend.resume();
 resolve(input);await next;track.onended();assert.equal(stopped,3);
 assert.match(node('#tune-hint').textContent,/麦克风已断开/);
 // Only the singing exercises still use hold-to-record controls.
 const listen=node('#mic-toggle');
 const stopHold=mountMicrophone(listen,40,()=>{},()=>{});
 const pointer={pointerId:7,button:0,preventDefault(){}};
 const press=()=>listen.onpointerdown(pointer),release=()=>listen.onpointerup(pointer);
 assert.equal(requested,3);
 const late=press();release();resolve(input);await late;
 assert.equal(stopped,4);
 const held=press();resolve(input);await held;
 listen.onpointerup({pointerId:8});assert.equal(stopped,4);
 release();stopHold();assert.equal(stopped,5);
 for(const event of ['onpointercancel','onlostpointercapture']){
  const active=press();resolve(input);await active;listen[event](pointer);release();
 }
 assert.equal(stopped,7);
 navigator.mediaDevices.getUserMedia=async()=>{throw {name:'NotAllowedError'}};
 await suspend.resume();assert.match(node('#tune-hint').textContent,/未获麦克风权限/);
 assert.equal(node('#play-ref').disabled,false);
 navigator.mediaDevices=null;
 await suspend.resume();assert.match(node('#tune-hint').textContent,/无法使用麦克风/);
 console.log('Passed automatic tuner capture, suspend, late permission, disconnection, denied and manual singing checks');
}
vm.runInNewContext(js+'\n('+tunerLifecycle.toString()+')()',{
 ...context,performance,navigator:{},requestAnimationFrame:noop,cancelAnimationFrame:noop
},{timeout:5000}).catch(e=>{console.error(e);process.exitCode=1;});
