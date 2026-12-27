const fs=require('node:fs');
require('./browser.cjs')(async({page,fn,act,historyBack,assert,wait,local})=>{
 await page.goto(local);
 await act('start:4');await page.waitForFunction(()=>session?.seen);
 await historyBack();
 const report=await fn(async()=>{
     audit.length=0;
     const play=ps=>hear([{pitches:ps,duration:.7,gap:.1}],null);
     let supersede=await Promise.all([play([36]),play([60,64,67]),play([96])]);
     if(!supersede[2]||supersede[0]||supersede[1])throw Error("play cancellation failed");
     hush();audit.length=0;
     let keys=Array.from({length:61},(_,i)=>i+36);
     for(let n of keys){
       if(!await play([n]))throw Error("did not play "+n);
       hush();
     }
     return {keys,notes:audit.map(x=>x.n),samples:[...new Set(audit.map(x=>x.key))]};
 });
 assert.deepEqual(report.keys,report.notes);
 assert.equal(report.samples.length,21);
 console.log('Pitch/nearest sample and rapid cancel checks passed for 61 chromatic notes, '+report.samples.length+' independent recordings.');
 const decay=await fn(async()=>{
    hush();
    const sampleRate=44100,ctx=ac=new OfflineAudioContext(2,sampleRate*2.4,sampleRate);
    Object.defineProperty(ac,'state',{value:'running'});
    const events=drillSounds({id:4,k:0,base:60,answer:0,inv:0});
    if(!await hear(events))throw Error('chord failed');
    const chord=await ctx.startRendering();
    return [0,1].map(ch=>{
      const data=chord.getChannelData(ch);
      const rms=(a,b)=>{
       const clip=data.slice(Math.round(sampleRate*a),Math.round(sampleRate*b));
       return Math.sqrt(clip.reduce((sum,v)=>sum+v*v,0)/clip.length);
      };
      return [rms(.08,.2),rms(1.7,1.92),rms(2.25,2.39)];
    });
 });
 for(const [attack,tail,silence] of decay){
   assert(attack>.02&&tail>.001&&tail<attack&&silence<.00001);
 }
 assert.notDeepEqual(decay[0],decay[1]);
 console.log('Stereo chord sustain, release and silence passed');
 // Render a normal exercise, then ten concurrent keys at the pocket piano's full level.
 const levels=await fn(async()=>{
    hush();
    const rate=48000,ctx=ac=new OfflineAudioContext(2,rate*3,rate);
    Object.defineProperty(ctx,'state',{value:'running'});
    const events=[[60],[60,64,67]].map(pitches=>({pitches,duration:.8,gap:.2}));
    if(!await hear(events))throw Error('exercise output failed');
    for(const pitch of [48,52,55,59,60,64,67,69,71,72]){
     const sample=nearestSample(pianoSamples(),pitch);
     pianoVoice(sample,await loadSample(ctx,sample),pitch,2,.8,PIANO_GAIN);
    }
    const out=await ctx.startRendering();
    return [0,1,2].map(t=>{
     let sum=0,peak=0;
     for(let ch=0;ch<2;ch++){
      const data=out.getChannelData(ch);
      for(let i=t*rate;i<(t+1)*rate;i++){
       sum+=data[i]*data[i];peak=Math.max(peak,Math.abs(data[i]));
      }
     }
     return {rms:Math.sqrt(sum/(2*rate)),peak};
    });
 });
 for(const {rms,peak} of levels){
   assert(rms>.105&&peak<.94,'unexpected output level '+JSON.stringify({rms,peak}));
 }
 console.log('Single notes, chords and ten-key peak protection passed');
 const pcm=await fn(async()=>{
    hush();
    const ctx=ac=new OfflineAudioContext(1,22050*3.4,22050);
    Object.defineProperty(ac,'state',{value:'running'});
    const ok=await hear([[60,64,67],[64,67,72],[67,72,76]].map(pitches=>({pitches,duration:.88,gap:.22})));
    if(!ok)throw Error('offline failed');
    const audio=await ctx.startRendering();
    return Array.from(audio.getChannelData(0),v=>Math.round(v*32767));
 });
 const peak=Math.max(...pcm.map(Math.abs));console.log('Offline playback peak',peak);assert(peak>2500&&peak<32760);
 const b=Buffer.alloc(44+pcm.length*2);
 b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(22050,24);b.writeUInt32LE(44100,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(pcm.length*2,40);
 pcm.forEach((n,i)=>b.writeInt16LE(n,i*2+44));
 fs.writeFileSync(__dirname+'/build/piano.wav',b);
});
