'use strict';

// Shared with the piano. Only the packaged Android page receives a port.
let androidPort;

// Apply before the bundled audio loads. Appearance is independent of exercise settings.
const appearance=(()=>{
 const colors={mint:'薄荷绿',blue:'晴空蓝',purple:'鸢尾紫',orange:'杏子橙'};
 const modes={light:['sun','浅色'],dark:['moon','深色'],auto:['system','跟随系统']};
 const key='tingjie.appearance',root=document.documentElement;
 const media=window.matchMedia('(prefers-color-scheme: dark)');
 const [system,theme,setting]=(root.dataset.android||'').split(':');
 let color='mint',mode='auto',androidNight=system?system==='dark':undefined;
 try{
  const saved=theme?{color:theme,mode:setting}:JSON.parse(localStorage.getItem(key));
  if(Object.keys(colors).includes(saved?.color))color=saved.color;
  if(Object.keys(modes).includes(saved?.mode))mode=saved.mode;
 }catch{}

 function apply(){
  const dark=mode==='auto'?(androidNight??media.matches):mode==='dark';
  root.dataset.theme=color;
  root.dataset.mode=dark?'dark':'light';
  const surface=getComputedStyle(root).getPropertyValue('--bg').trim();
  document.querySelector('meta[name="theme-color"]').content=surface;
  document.querySelector('meta[name="color-scheme"]').content=root.dataset.mode;
  androidPort?.postMessage(color+':'+mode+':'+surface);
 }
 function select(choice){
  if(Object.keys(colors).includes(choice))color=choice;
  else if(Object.keys(modes).includes(choice))mode=choice;
  else return;
  apply();
  if(!system)try{localStorage.setItem(key,JSON.stringify({color,mode}));}catch{}
  overlay.querySelectorAll('[data-act^="theme:"]').forEach(b=>{
   const value=b.dataset.act.slice(6);
   b.setAttribute('aria-pressed',value===color||value===mode);
  });
 }
 function sheet(){
  const option=(id,content)=>btn('theme:'+id,content,'','aria-pressed="'+(id===color||id===mode)+'"');
  return `<section class="sheet theme-sheet" role="dialog" aria-modal="true" aria-label="主题设置">
   <div class="between"><h2>主题设置</h2>${circle('dismiss','close','关闭主题设置')}</div>
   <h3>外观</h3><div class="scheme" role="group" aria-label="外观">
   ${Object.entries(modes).map(([id,[icon,label]])=>option(id,ic(icon,17)+label)).join('')}</div>
   <h3>主题色</h3><div class="swatches" role="group" aria-label="主题色">
   ${Object.entries(colors).map(([id,label])=>option(id,'<span class="swatch" data-theme="'+id+'">'+ic('check',20)+'</span>'+label)).join('')}</div>
  </section>`;
 }
 // The offline Android host sends its actual UI mode, even on light-only WebViews.
 window.addEventListener('message',event=>{
  if(!system||androidPort||!['tingjie:light','tingjie:dark'].includes(event.data)||!event.ports.length)return;
  androidNight=event.data==='tingjie:dark';
  androidPort=event.ports[0];
  androidPort.onmessage=e=>{androidNight=e.data==='dark';apply();};
  apply();
 });
 if(media.addEventListener)media.addEventListener('change',apply);
 else media.addListener(apply);
 apply();
 return {select,sheet};
})();
