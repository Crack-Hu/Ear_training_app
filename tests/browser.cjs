const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
fs.mkdirSync(__dirname+'/build',{recursive:true});
const assets=__dirname+'/../app/src/main/assets/';
module.exports=async function run(test,options={}){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--mute-audio','--no-first-run']});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'zh-CN',...options});
 const page=await context.newPage();
 const errors=[],outgoing=[],origin='https://appassets.androidplatform.net/index.html',local=pathToFileURL(assets+'index.html').href;
 page.on('pageerror',err=>errors.push(String(err)));
 await page.route('**/*',async route=>{
  const url=route.request().url();
  const resource=new URL(url);
  if(resource.origin===new URL(origin).origin && /^\/(index\.html|styles\.css|(?:js|audio)\/[a-z]+\.js)$/.test(resource.pathname)){
   return route.fulfill({path:assets+resource.pathname.slice(1)});
  }
  if(url.startsWith('file:')||url.startsWith('data:')||url.startsWith('blob:'))return route.continue();
  if(url.endsWith('/favicon.ico'))return route.fulfill({status:204});
  outgoing.push(url.slice(0,80));return route.abort();
 });
 await page.addInitScript(()=>{
  window.audit=[];
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:undefined});
  const keys=new WeakMap();
  const decode=BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData=function(bytes,...rest){
   let text=''; const arr=new Uint8Array(bytes);
   for(let i=0;i<arr.length;i+=16384)text+=String.fromCharCode(...arr.subarray(i,i+16384));
   const b64=btoa(text), entry=pianoBank.find(c=>c.b64===b64);
   if(!entry)throw Error('unknown sample');
   const promise=decode.call(this,bytes,...rest);promise.then(buf=>keys.set(buf,entry));
   return promise;
  }
  const fn=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(t,...rest){
   const source=keys.get(this.buffer);
   if(!source&&document.querySelector('#metronome'))return fn.call(this,t,...rest);
   if(!source)throw Error("Missing sample");
   const note=69+12*Math.log2(this.playbackRate.value*source.hz/440);
   const n=Math.round(note);
   if(Math.abs(note-n)>.01||Math.abs(n-source.key)>1)throw Error("wrong closest sample or rate "+n+' '+source.key+' '+note);
   window.audit.push({n,key:source.key,at:Math.round(t*1000),len:this.buffer.duration});
   return fn.call(this,t,...rest)
  }
 });
 page.setDefaultTimeout(5500);
 const snap=async(name,extra={})=>{await page.screenshot({path:__dirname+'/build/'+name+'.png',animations:'disabled',...extra})};
 const text=async()=>await page.locator('body').innerText();
 const resize=async(width=390,height=844)=>{await page.setViewportSize({width,height});await page.waitForTimeout(100)};
 const checkWidth=async label=>{let dims=await page.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);assert.ok(dims[1]<=dims[0]+1,label+' horizontal overflow '+dims)};
 const act=async a=>page.locator('[data-act="'+a+'"]').first().tap();
 const click=async match=>page.getByText(match,{exact:true}).first().tap();
 const wait=ms=>page.waitForTimeout(ms);
 const fn=(f,a)=>page.evaluate(f,a);
 const historyBack=async()=>{await page.goBack();await wait(80)};
 const inspect=async()=>await fn(()=>[...document.querySelectorAll('button,input,select')].map(b=>[b.dataset.act||b.id||b.className,b.textContent.trim().slice(0,18),b.value]).slice(0,80));
 try{
   await page.goto(origin);
   await test({origin,local,page,fn,act,click,wait,historyBack,resize,snap,checkWidth,inspect,text,assert,errors});
   assert.deepEqual(errors,[]);assert.deepEqual(outgoing,[]);
   console.log('No runtime errors or requests for external resources');
 }catch(e){
   console.error(e.message,e.stack,errors);
   console.error((await text()).slice(-550));await snap('problem');process.exitCode=1;
 }finally{await browser.close()}
}
