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
