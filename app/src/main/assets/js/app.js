'use strict';

const app=document.getElementById('app'),overlay=document.getElementById('overlay');
const MODULE_IDS=[0,1,2,3,4,5,6,7,8,9,10,11,13,14,15,16,17,18,19,20,21,22,23,24,25];
const modules={
 0:['音程辨别','辨音程 · 辨音高'],1:['调内音级','听音级 · 找主音'],2:['旋律听写','听音组逐格填'],25:['调式旋律听写','调内单音与音组'],3:['看谱视唱','跟谱唱准音高'],
 4:['三和弦辨别','分辨三和弦性质'],5:['和弦转位','听最低音判转位'],6:['七和弦辨别','分清七和弦色彩'],7:['和声进行','听和弦填级数'],
 8:['导向音辨别','找和弦三音七音'],9:['爵士终止式','听终止与未解决'],10:['延伸音辨别','延伸音与变化音'],11:['摇摆节奏','辨平直与摇摆'],
 13:['音程构唱','给起音唱出音程'],14:['音阶辨别','辨大小调与调式'],15:['旋律模唱','先听后唱音组'],
 16:['节奏视读','看格跟速敲击'],17:['节奏模拍','听节奏再拍出来'],18:['节奏找错','找不同的一拍'],19:['节奏听写','听四拍填节奏型'],
 20:['爵士和弦辨别','听辨爵士七和弦'],21:['爵士进行听辨','听常见爵士进行'],22:['Swing 模拍','跟拍摇摆节奏型'],23:['和弦内音构唱','唱指定和弦音'],24:['蓝调音阶','布鲁斯五声听辨']
};
const GROUPS=[['音高',[0,13,14,24]],['旋律',[1,2,25,3,15]],['和弦',[4,5,6,7]],['节奏',[16,17,18,19]],['爵士',[8,9,10,11,20,21,22,23]]];
const ICONS={0:'i0',13:'i0',14:'i10',24:'i10',1:'i1',2:'i2',25:'modalTune',3:'i3',15:'i3',4:'i4',5:'i5',6:'i6',7:'i7',16:'book',17:'listen',18:'i8',19:'i2',8:'i8',9:'i9',10:'i10',11:'i11',20:'i4',21:'i6',22:'i11',23:'i3'};
const BPM_OPTS=[60,72,80,84,96,108,120];
const INTERVAL_ALL=[1,2,3,4,5,6,7,8,9,10,11,12];
const ALL=[0,1,2,3,4,5,6,7,8,9,10,11];
const singleSides=['就近','上行','下行','上下随机'];
const DEFAULTS={
 0:{intervals:[2,3,4,5,7,9,12],dir:3,root:-1,reference:-1,pitchMode:false},
 1:{tonic:0,rotateN:0,degrees:[1,2,3,4,5,6,7]},
 2:{tonic:0,rotateN:0,degrees:[1,2,3,4,5,6,7],length:4},
 3:{reference:-1,tonic:0,rotateN:0,degrees:[1,2,3,4,5,6,7],length:4},
 4:{types:[0,1,2,3],inversions:false,root:-1},
 5:{types:[0,1,2,3],positions:[0,1,2],root:-1},
 6:{types:[4,5,6,7,8],root:-1},
 7:{degrees:[0,1,3,4,5],length:3,inversions:false,root:-1},
 8:{types:[4,5,6,7,8,9,10,11],mode:0,root:-1},
 9:{types:[0,1,2,3],voicing:0,tempo:1,root:-1},
 10:{exts:[0,1,2,3,4,5],root:-1},
 11:{bpm:84,swing:1,ctx:0},
 13:{intervals:[3,4,5,7,12],dir:2,root:-1},
 14:{scales:[0,1,2,3,4,5,6],dir:0,root:-1},
 15:{tonic:0,rotateN:0,degrees:[1,2,3,4,5,6,7],length:4},
 16:{cells:[0,1,2,3,4,5,6],bpm:80,precision:1},
 17:{cells:[0,1,2,3,4],bpm:80,precision:1},
 18:{cells:[0,1,2,3],bpm:80},
 19:{cells:[0,1,2,3,4,5,6],bpm:80},
 20:{types:[0,1,2,3,4,5,6,7,8],style:0,root:-1},
 21:{progs:[0,1,2,3,4,5],tempo:1,root:-1},
 22:{bpm:84,swing:2,cells:[0,1,2,3],precision:1},
 23:{types:[0,1,2,3,4,5,6,7,8],roles:[1,3],root:-1},
 24:{types:[0,1,2,3],dir:0,root:-1},
 25:{tonic:0,rotateN:0,custom:[4,9],length:1,scale:0,side:0,octave:-1,playTonic:true}
};
const cueGapHelp={
 0:'从参考音结束到目标音开始。同时发声的双音保持同步。',
 1:'从主和弦结束到目标音开始。',
 2:'从主和弦结束到听写开始。音组内的节奏不变。',
 3:'默认直接播放示范。设置间隔后，示范前会先弹所选参考音。',
 5:'增三和弦、减七和弦先弹根音，再按此间隔播放和弦。',
 7:'从主和弦结束到第一个待听写的和弦开始。',
 8:'从和弦结束到目标音开始。分解和弦弹完后才计时。',
 10:'从基础和弦结束到加入延伸音的和弦开始。',
 13:'播放示范时，从起音结束到目标音开始。',
 23:'播放示范时，从分解和弦结束到目标音开始。',
 25:'从主音或主和弦结束到听写开始。音组内的节奏不变。'
};
// null preserves each exercise's original timing, including slow playback.
for(const id of Object.keys(cueGapHelp))DEFAULTS[id].cueGap=null;
const validCueGap=value=>value===null||(Number.isFinite(value)&&value>=0&&value<=10);
for(const id of MODULE_IDS){DEFAULTS[id].lo=DEF_LO;DEFAULTS[id].hi=DEF_HI;}
const RANGE_PRESETS=[['C3–C5',48,72],['C4–C6',60,84],['C3–C6',48,84],['C2–C6',36,84],['C4–C5',60,72],['C2–C7',36,96]];
function validArr(a,allowed){return Array.isArray(a)&&a.length>0&&a.every(x=>allowed.includes(x));}
function validateCfg(id,mc){
 if(!mc||typeof mc!=='object')return '设置数据无效';
 if(!Number.isInteger(mc.lo)||!Number.isInteger(mc.hi))return '音域无效：请重新选择最低音和最高音';
 if(mc.lo<RANGE_LO||mc.hi>RANGE_HI)return '音域须在 C2–C7 之间选择';
 if(mc.lo>=mc.hi)return '最高音必须高于最低音，请先调整音域';
 if(id in cueGapHelp&&!validCueGap(mc.cueGap))return '参考音播放间隔须为 0 到 10 秒';
 if(tap({id})&&(!Number.isInteger(mc.precision)||!tapLevels[mc.precision]))return '请选择判定精度';
 switch(id){
  case 0:
   if(!validArr(mc.intervals,INTERVAL_ALL)||mc.intervals.length<2)return '音程辨别至少选择 2 种音程';
   if(![0,1,2,3].includes(mc.dir))return '方向无效';
   if(mc.reference!==-1&&(!Number.isInteger(mc.reference)||mc.reference<RANGE_LO||mc.reference>RANGE_HI))return '参考音须在 C2–C7 之间';
   if(typeof mc.pitchMode!=='boolean')return '答题方式无效';
   break;
  case 13: if(!validArr(mc.intervals,INTERVAL_ALL))return '请至少选择 1 种音程'; if(![0,1,2].includes(mc.dir))return '方向无效'; break;
  case 1: if(!validArr(mc.degrees,[1,2,3,4,5,6,7]))return '请至少选择 1 个音级'; break;
  case 25:
   if(typeof mc.playTonic!=='boolean')return '请选择是否播放主音提示';
   if(!validArr(mc.custom,ALL)||new Set(mc.custom).size!==mc.custom.length)return '请至少自选 1 个音';
   if(!Number.isInteger(mc.length)||mc.length<1||mc.length>8)return '音组长度须为 1–8';
   if(!Number.isInteger(mc.scale)||!dictationScales[mc.scale])return '请选择调式';
   if(!Number.isInteger(mc.side)||!singleSides[mc.side])return '请选择单音方向';
   if(![-1,2,3,4,5,6,7].includes(mc.octave))return '请选择主音八度';
   break;
  case 2: case 3: case 15: if(!validArr(mc.degrees,[1,2,3,4,5,6,7]))return '请至少选择 1 个音级'; if(![3,4,5,6,7,8].includes(Number(mc.length)))return '音组长度须为 3–8'; break;
  case 4: if(!validArr(mc.types,[0,1,2,3])||mc.types.length<2)return '辨别题至少选择 2 种和弦'; if(typeof mc.inversions!=='boolean')return '转位开关无效'; break;
  case 5: {
   if(!validArr(mc.types,[0,1,2,3,4,5,6,7,8]))return '请至少选择 1 种和弦';
   if(!validArr(mc.positions,[0,1,2,3]))return '请至少选择 1 个低音位置';
   for(const t of mc.types)if(mc.positions.filter(p=>p<=shapes[t].length-1).length<2)return '每种所选和弦至少需要 2 个可用低音位置（三和弦没有第三转位）';
   break;}
  case 6: if(!validArr(mc.types,[4,5,6,7,8])||mc.types.length<2)return '七和弦辨别至少选择 2 种和弦'; break;
  case 7: if(!validArr(mc.degrees,[0,1,2,3,4,5,6]))return '请至少选择 1 个和弦级数'; if(![2,3,4,5,6].includes(Number(mc.length)))return '和弦个数须为 2–6'; if(typeof mc.inversions!=='boolean')return '转位开关无效'; break;
  case 8: if(!validArr(mc.types,[4,5,6,7,8,9,10,11]))return '请至少选择 1 种七和弦'; if(![0,1].includes(mc.mode))return '听法无效'; break;
  case 9: if(!validArr(mc.types,[0,1,2,3])||mc.types.length<2)return '终止式听辨至少选择 2 种类型'; if(![0,1].includes(mc.voicing)||![0,1,2].includes(mc.tempo))return '排列或速度无效'; break;
  case 10: if(!validArr(mc.exts,[0,1,2,3,4,5])||mc.exts.length<2)return '延伸音听辨至少选择 2 种延伸音'; break;
  case 11: if(!BPM_OPTS.includes(mc.bpm))return 'BPM 无效'; if(![0,1,2].includes(mc.swing)||![0,1].includes(mc.ctx))return '摇摆或语境设置无效'; break;
  case 14: if(!validArr(mc.scales,[0,1,2,3,4,5,6])||mc.scales.length<2)return '音阶辨别至少选择 2 种音阶'; if(![0,1,2].includes(mc.dir))return '方向无效'; break;
  case 16: case 17: case 19: if(!validArr(mc.cells,[0,1,2,3,4,5,6]))return '请至少选择 1 种节奏型'; if(!BPM_OPTS.includes(mc.bpm))return 'BPM 无效'; break;
  case 18: if(!validArr(mc.cells,[0,1,2,3,4,5,6])||mc.cells.length<2)return '节奏找错至少选择 2 种节奏型（需要备选）'; if(!BPM_OPTS.includes(mc.bpm))return 'BPM 无效'; break;
  case 20: if(!validArr(mc.types,[0,1,2,3,4,5,6,7,8])||mc.types.length<2)return '爵士和弦辨别至少选择 2 种和弦'; if(![0,1,2].includes(mc.style))return '排列无效'; break;
  case 21: if(!validArr(mc.progs,[0,1,2,3,4,5])||mc.progs.length<2)return '爵士进行听辨至少选择 2 种进行'; if(![0,1,2].includes(mc.tempo))return '速度无效'; break;
  case 22: if(!BPM_OPTS.includes(mc.bpm))return 'BPM 无效'; if(![0,1,2,3].includes(mc.swing))return '摇摆设置无效'; if(!validArr(mc.cells,[0,1,2,3]))return '请至少选择 1 种节奏型'; break;
  case 23: if(!validArr(mc.types,[0,1,2,3,4,5,6,7,8]))return '请至少选择 1 种和弦'; if(!validArr(mc.roles,[1,2,3]))return '请至少选择 1 个目标音'; break;
  case 24: if(!validArr(mc.types,[0,1,2,3])||mc.types.length<2)return '蓝调音阶至少选择 2 种音阶'; if(![0,1,2].includes(mc.dir))return '方向无效'; break;
 }
 if(id===3&&(!Number.isInteger(mc.reference)||(![-1,-2,-3].includes(mc.reference)&&(mc.reference<RANGE_LO||mc.reference>RANGE_HI))))return '请选择参考音';
 if(MELODY.includes(id)){
  if(mc.rotateN!==0){const n=Number(mc.rotateN);if(!Number.isInteger(n)||n<1)return '主音轮换的题数请填写正整数（如 1、3、5、7）';}
  if(!(ALL.includes(mc.tonic)||mc.tonic===-1))return '主音无效';
 }else if('root' in mc&&!(ALL.includes(mc.root)||mc.root===-1))return '根音无效';
 const rp=rangeProblem(id,mc);if(rp)return rp;
 if(MELODY.includes(id)&&Number(mc.rotateN)>0){
  const kk=feasibleKeys(id,mc);
  if(kk.length<2)return '当前音域只有 '+(kk.length?names[kk[0]]:'0 个')+' 一个可行主音，无法启用“每 N 题换”。请扩大音域，或把主音轮换改为“固定主音”。';
 }
 return '';
}
const STORE='tingjie.v2',clone=o=>JSON.parse(JSON.stringify(o));
function defaultConfig(){return {notation:0,keyLabels:1,autoNext:true,delay:1,warmupGap:0,finder:{enabled:false,melody:false,extra:false},m:clone(DEFAULTS)};}
function loadConfig(){
 const d=defaultConfig();
 try{
  const s=JSON.parse(localStorage.getItem(STORE));
  if(s&&typeof s==='object'){
   if([0,1,2].includes(s.notation))d.notation=s.notation;
   if([0,1,2].includes(s.keyLabels))d.keyLabels=s.keyLabels;
   if(Number.isFinite(s.delay)&&s.delay>=0&&s.delay<=30)d.delay=s.delay;
   if(validCueGap(s.warmupGap))d.warmupGap=s.warmupGap??0;
   if(typeof s.autoNext==='boolean')d.autoNext=s.autoNext;
   for(const k of Object.keys(d.finder))if(typeof s.finder?.[k]==='boolean')d.finder[k]=s.finder[k];
   if(s.m)for(const id of MODULE_IDS)if(s.m[id]&&typeof s.m[id]==='object')Object.assign(d.m[id],s.m[id]);
  }
 }catch(e){}
 // Preserve the pitches of a subset saved before presets determined their own notes.
 const modal=d.m[25];
 if(scales[modal.scale]&&validArr(modal.degrees,[1,2,3,4,5,6,7])&&modal.degrees.length<7){
  modal.custom=modal.degrees.map(d=>scales[modal.scale].notes[d-1]);
  modal.scale=CUSTOM_SCALE;
 }
 delete modal.degrees;
 if(typeof modal.playTonic!=='boolean')modal.playTonic=true;
 for(const id of MODULE_IDS){
  if(id in cueGapHelp&&!validCueGap(d.m[id].cueGap))d.m[id].cueGap=null;
  if(validateCfg(id,d.m[id]))d.m[id]=clone(DEFAULTS[id]);
  else if(MELODY.includes(id)&&d.m[id].rotateN!==0)d.m[id].rotateN=Number(d.m[id].rotateN);
 }
 return d;
}
let config=loadConfig();
function saveConfig(){try{localStorage.setItem(STORE,JSON.stringify(config));}catch(e){}}
let session=null,draft=null,draftId=null,toastTimer=null,autoTimer=null,backTop=0,originalScope=null,activeTool=null;
function toast(msg){const area=document.getElementById('toast');area.textContent=msg;area.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>area.style.display='none',Math.min(6500,Math.max(2600,msg.length*90)));}
function setView(html,top=true){app.innerHTML=html;if(top)window.scrollTo(0,0);}
function btn(a,label,c='',attr=''){return `<button type="button" data-act="${a}" class="${c}" ${attr}>${label}</button>`;}
function circle(a,icon,label,cls=''){return btn(a,ic(icon,21),'circle '+cls,'aria-label="'+label+'"');}
function pickTonic(cfgTonic,prev,ks=ALL){
 if(cfgTonic>=0&&cfgTonic<=11)return cfgTonic;
 const pool=ks.filter(x=>x!==prev);return pick(pool.length?pool:ks);
}
function rotateTonic(prev,id,mc){const ks=feasibleKeys(id,mc);const pool=ks.filter(x=>x!==prev);return pick(pool.length?pool:ks);}
function tonicText(mc){return `主音 ${mc.tonic<0?'每次随机':names[mc.tonic]}`+(mc.rotateN>0?` · 每 ${mc.rotateN} 题换`:' · 固定');}
function scopeText(id,mc){
 const rt=mc.root<0?'随机':names[mc.root],range=rangeText(mc);
 const direction=['上行','下行','随机'][mc.dir];
 const list=(items,label)=>items.length+' 种'+label;
 let text;
 switch(id){
  case 0: text=`参考音 ${mc.reference>=0?midiName(mc.reference):rt} · ${list(mc.intervals,'音程')} · ${['上行','下行','同时','随机'][mc.dir]}`;break;
  case 13: text=`起音 ${rt} · ${list(mc.intervals,'音程')} · ${direction}`;break;
  case 25:
   text=(mc.playTonic?'':'不弹主音 · ')+dictationPool(mc).map(d=>degreeLabel(mc.scale,d)).join(' ')+' · '+(mc.length===1?singleSides[mc.side]:mc.length+' 音');break;
  case 1:case 2:case 3:case 15:
   text=`音级 ${mc.degrees.join('')} · ${mc.rotateN>0?'每 '+mc.rotateN+' 题换主音':'固定主音'}`;break;
  case 4: text=list(mc.types,'三和弦')+(mc.inversions?' · 混入转位':' · 原位');break;
  case 5: text=list(mc.types,'和弦')+' · '+mc.positions.length+' 种低音位置';break;
  case 6: text=list(mc.types,'七和弦')+' · 根音 '+rt;break;
  case 7: text=mc.degrees.map(f=>func[f]).join(' ')+' · '+(mc.inversions?'混入转位':'原位');break;
  case 8: text=list(mc.types,'七和弦')+' · '+(mc.mode?'分解':'柱式');break;
  case 9: text=list(mc.types,'终止式')+' · '+(mc.voicing?'省根音':'完整')+' · '+['慢','中','快'][mc.tempo];break;
  case 10: text=list(mc.exts,'延伸音')+' · 根音 '+rt;break;
  case 11: text=mc.bpm+' BPM · '+swingFeelNames[mc.swing]+' · '+(mc.ctx?'七和弦':'单音');break;
  case 14:case 24: text=list(id===14?mc.scales:mc.types,'音阶')+' · '+direction+' · 主音 '+rt;break;
  case 16:case 17:case 19:case 18: text=list(mc.cells,'节奏型')+' · '+mc.bpm+' BPM';break;
  case 20: text=list(mc.types,'和弦')+' · '+['柱式','分解','随机'][mc.style]+' · 根音 '+rt;break;
  case 21: text=list(mc.progs,'进行')+' · '+['慢','中','快'][mc.tempo]+' · 主音 '+rt;break;
  case 22: text=mc.bpm+' BPM · '+swingTapNames[mc.swing]+' · '+list(mc.cells,'节奏型');break;
  case 23: text=list(mc.types,'和弦')+' · '+mc.roles.map(r=>['','三音','五音','七音'][r]).join('/');break;
 }
 return text+(tap({id})?' · '+tapLevels[mc.precision].name:'')+' · '+range;
}
function home(){
 return `<header class="between header"><div class="logo row">${brand()}听阶<small>视唱练耳</small></div>
 ${btn('appearance',ic('palette',18)+'<span>主题</span>','theme-trigger','aria-label="主题" aria-haspopup="dialog"')}
 </header>
 ${toolStrip()}
 <div class="catalog">${GROUPS.map(([name,ids])=>`<section class="group"><div class="ghead"><h2>${name}</h2></div><div class="grid2${ids.includes(25)?' melody-group':''}">${ids.map((id,i)=>`<button type="button" class="mcard" data-act="start:${id}"><span class="mi tones${i%4}">${ic(ICONS[id],19)}</span><span class="mt"><strong>${modules[id][0]}</strong><small>${modules[id][1]}</small></span></button>`).join('')}</div></section>`).join('')}</div>`;
}
function menu(top=true){closeReview();document.title='听阶 · 视唱练耳';app.className='home-page';overlay.innerHTML='';document.body.classList.remove('modal');setView(home(),top);}
function openTool(id){
 if(activeTool||session||draft||!toolList.some(t=>t.id===id))return;
 hush();backTop=window.scrollY;
 app.className='';
 history.pushState({tool:id},'');
 if(id==='piano')document.title='听阶 · 随身钢琴';
 if(id==='metronome'){
  app.classList.add('tool-page');
  setView('<div id="metronome"></div>');
  activeTool=mountMetronome(document.getElementById('metronome'),audioContext,()=>history.back());
 }else{
  setView('<section class="instrument"></section>');
  activeTool=mountInstrument(id,app.firstElementChild);
 }
}
function openAppearance(){
 if(session||activeTool||app.inert)return;
 history.pushState({appearance:true},'');
 document.body.classList.add('modal');
 app.inert=true;
 overlay.innerHTML=appearance.sheet();
 overlay.querySelector('[data-act="dismiss"]').focus({preventScroll:true});
}
function openSettings(){
 if(!session)return;
 stopVoice();
 hush();
 draft=clone(config);draftId=session.id;originalScope=clone(config.m[draftId]);
 history.pushState({sheet:true},'');
 document.body.classList.add('modal');sheet();
}
function sheet(){
 const mc=draft.m[draftId];
 if((draftId===25&&!mc.playTonic||draftId===3&&mc.reference===-3)&&!validCueGap(mc.cueGap)){
  mc.cueGap=config.m[draftId].cueGap;
 }
 const prev=overlay.querySelector('.sheet');
 const y=prev?.scrollTop||0,columns=prev?[...prev.querySelectorAll('.sheet-columns>div')].map(c=>c.scrollTop):[];
 overlay.innerHTML=moduleSheet(draftId);
 if(prev){
  syncSettings();
  const cur=overlay.querySelector('.sheet');
  cur.scrollTop=y;
  cur.querySelectorAll('.sheet-columns>div').forEach((col,i)=>col.scrollTop=columns[i]||0);
 }
}
// Keep incomplete edits in the sheet. Only persist values that can generate a question.
function syncSettings(){
 const id=draftId,mc=draft.m[id],delay=Number(draft.delay);
 const invalidDelay=draft.autoNext&&(draft.delay===''||!Number.isFinite(delay)||delay<0||delay>30);
 const scopeError=validateCfg(id,mc);
 const message=scopeError||(invalidDelay?'请输入 0 到 30 之间的秒数':'');
 overlay.querySelector('.settings-error').textContent=message;
 if(!scopeError){
  const valid=clone(mc);
  if(MELODY.includes(id))valid.rotateN=Number(valid.rotateN);
  config.m[id]=valid;
 }
 config.notation=draft.notation;
 config.keyLabels=draft.keyLabels;
 config.autoNext=draft.autoNext;
 if(draft.autoNext&&!invalidDelay)config.delay=Math.round(delay*10)/10;
 saveConfig();
}
function hideSheet(){
 clearTimeout(toastTimer);
 document.getElementById('toast').style.display='none';
 const invalid=overlay.querySelector('.settings-error')?.textContent;
 const id=draftId,before=originalScope,after=config.m[id];
 overlay.innerHTML='';document.body.classList.remove('modal');draft=null;draftId=null;originalScope=null;
 if(session){
  // Playback-only changes keep the question, partial input and tonic cycle.
  const q=session.q;
  const newCue=id===3&&before.reference!==after.reference;
  const newTonic=id===25&&before.playTonic!==after.playTonic;
  const newGap=before.cueGap!==after.cueGap;
  if(newCue)before.reference=after.reference;
  if(newTonic)before.playTonic=after.playTonic;
  if(newGap)before.cueGap=after.cueGap;
  if(!eq(before,after))applyAndRegenerate(MELODY.includes(id)&&(before.tonic!==after.tonic||before.rotateN!==after.rotateN));
  else{
   if(newCue)q.reference=after.reference;
   if(newTonic)setDictationCue(q,after.playTonic);
   if(newGap)q.cueGap=after.cueGap;
   render(false);
   if(!session.done&&(newCue||newTonic||(newGap&&!subjective(q))))autoPlay();else resumeAuto();
  }
 }else menu(false);
 if(invalid)toast('未完成的设置已沿用上一次有效值。');
}
function autoNextRow(){
 if(session&&subjective(session.q))return '';
 return `<h3>答对后</h3><div class="opts">
 ${chip('gset','自动下一题',draft.autoNext,'data-k="autoNext" data-v="1"')}
 ${chip('gset','手动下一题',!draft.autoNext,'data-k="autoNext" data-v="0"')}
 ${draft.autoNext?`<label class="rotlab">等待 <input type="number" class="numIn" id="next-delay" aria-label="自动换题等待秒数" min="0" max="30" step="0.1" inputmode="decimal" value="${draft.delay}"> 秒</label>`:''}
 </div><p class="note">适用于全部判分练习。答错后停在本题。${draft.autoNext?'可设 0 到 30 秒。':''}</p>`;
}
function chip(act,label,on,attrs=''){return `<button type="button" class="${on?'on':''}" data-act="${act}" ${attrs} aria-pressed="${on}">${label}</button>`;}
function togChip(id,key,v,label,on){return chip('tog',label,on,`data-id="${id}" data-key="${key}" data-val="${v}"`);}
function cfgChip(id,key,v,label,on){return chip('cfg',label,on,`data-id="${id}" data-key="${key}" data-val="${v}"`);}
function rootSelect(id,label,key,val){
 return `<h3>${label}</h3><select class="sel" data-sel="${key}" data-id="${id}"><option value="-1" ${val===-1?'selected':''}>${key==='tonic'?'随机（进入时抽取）':'每题随机'}</option>${names.map((n,i)=>`<option value="${i}" ${val===i?'selected':''}>${n}</option>`).join('')}</select>`;
}
function rotateRow(id,mc){
 const on=mc.rotateN!==0;
 return `<h3>主音轮换</h3><div class="opts">
  ${chip('rot','固定主音',!on,`data-id="${id}" data-val="0"`)}
  ${chip('rot','每 N 题换一次',on,`data-id="${id}" data-val="on"`)}
  ${on?`<label class="rotlab">N = <input class="numIn" type="number" inputmode="numeric" min="1" step="1" data-num="rotateN" data-id="${id}" value="${mc.rotateN}" placeholder="如 3"> 题</label>`:''}
 </div><p class="note">只统计已作答的题，答错也算。听音、看谱、改格和设置不计。第 N+1 题换成与前一主音不同的主音。每次进入或修改主音设置都会开始新周期。</p>`;
}
function presetRow(id,mc){
 const presets=[['全音级 (1–7)','1,2,3,4,5,6,7'],['大调五声音阶 (1 2 3 5 6)','1,2,3,5,6'],['和弦内音 (1 3 5)','1,3,5']];
 return `<h3>音级快捷选取</h3><div class="opts">${presets.map(([n,v])=>chip('preset',n,eq(mc.degrees,v.split(',').map(Number)),`data-id="${id}" data-key="degrees" data-val="${v}"`)).join('')}</div>`;
}
function midiOptions(sel){
 let out='';
 for(let m=RANGE_LO;m<=RANGE_HI;m++)out+=`<option value="${m}" ${m===sel?'selected':''}>${midiName(m)}${m===60?'（中央C）':''}</option>`;
 return out;
}
function referenceSelect(mc){
 const value=mc.reference>=0?mc.reference:mc.root;
 return `<h3>参考音</h3><select class="sel" data-sel="reference" data-id="0" aria-label="参考音">
 <option value="-1" ${value===-1?'selected':''}>每题随机</option>
 <optgroup label="固定音高">${midiOptions(value)}</optgroup>
 <optgroup label="只固定音名">${names.map((n,i)=>`<option value="${i}" ${value===i?'selected':''}>${n}（八度随机）</option>`).join('')}</optgroup>
 </select>`;
}
function rangeRow(id,mc){
 const [lo,hi]=rawRange(mc),bad=lo>=hi;
 return `<h3>音域（最低音 / 最高音）</h3>
 <div class="rng2"><label><small>最低音</small><select class="sel" data-rng="lo" data-id="${id}" aria-label="最低音">${midiOptions(lo)}</select></label><label><small>最高音</small><select class="sel" data-rng="hi" data-id="${id}" aria-label="最高音">${midiOptions(hi)}</select></label></div>
 <div class="opts" style="margin-top:8px">${RANGE_PRESETS.map(([n,a,b])=>chip('rngpre',n,lo===a&&hi===b,`data-id="${id}" data-lo="${a}" data-hi="${b}"`)).join('')}</div>
 <p class="note"${bad?' style="color:var(--red)"':''}>${bad?'最高音必须高于最低音，请先调整音域。':'中央 C 为 C4。'+(id===3?'此音域用于谱面，参考音可另选。':'所有播放均在所选音域内。')}</p>`;
}
function sec(title,body,note=''){return `<h3>${title}</h3><div class="opts">${body}</div>${note?`<p class="note">${note}</p>`:''}`;}
function dualChip(act,top,bottom,on,attrs=''){return `<button type="button" class="dual ${on?'on':''}" data-act="${act}" ${attrs} aria-pressed="${on}"><b>${top}</b><small>${bottom}</small></button>`;}
function cueSettings(id,mc){
 if(!(id in cueGapHelp))return '';
 const finder=session?.q?.findTonic;
 if((finder&&!session.q.extra)||(id===3&&mc.reference===-3))return '';
 const intro=id===25?sec('开头提示',
  chip('bool',mc.length===1||mc.scale===CUSTOM_SCALE?'弹主音':'弹主和弦',mc.playTonic,'data-id="25" data-key="playTonic" data-val="1"')+
  chip('bool','不弹主音',!mc.playTonic,'data-id="25" data-key="playTonic" data-val="0"'),
  mc.playTonic?'':'直接播放题目。仍可手动听主音或主和弦。'):'';
 if(id===25&&!mc.playTonic)return intro;
 const help=finder?'从定调材料结束到第一个干扰音开始。':cueGapHelp[id];
 const presets=[null,0.5,1].map(v=>chip('cue-gap',v===null?'默认':v+' 秒',mc.cueGap===v,`data-val="${v??''}"`)).join('');
 return intro+`<h3 class="between">${finder?'干扰音播放间隔':'参考音播放间隔'}<small>0–10 秒</small></h3>
  <div class="opts cue-gap">${presets}<label class="rotlab"><input type="number" class="numIn" id="cue-gap"
   aria-label="自定播放间隔秒数" placeholder="自定" inputmode="decimal" min="0" max="10" step="0.01" value="${mc.cueGap??''}"> 秒</label></div>
  <p class="note">${help}</p>`;
}
function dictationSettings(mc){
 const single=mc.length===1;
 const selected=mc.scale===CUSTOM_SCALE;
 const shortcuts=[['三级与六级',[4,9]],['大三和弦',[0,4,7]],['小三和弦',[0,3,7]],['全选',ALL]];
 const custom=selected?`<div class="custom-scale">
  <div class="between"><h3>自选音阶</h3><small>已选 ${mc.custom.length} 音</small></div>
  <div class="opts chromatic">${ALL.map(n=>togChip(25,'custom',n,degreeLabel(CUSTOM_SCALE,n+1),mc.custom.includes(n))).join('')}</div>
  <div class="opts shortcuts">${shortcuts.map(([name,values])=>chip('preset',name,eq(mc.custom,values),`data-id="25" data-key="custom" data-val="${values}"`)).join('')}</div>
  <p class="note">听写只用勾选的音级。</p>
 </div>`:`<p class="scale-preview">${dictationPool(mc).map(d=>degreeLabel(mc.scale,d)).join('　')}</p>`;
 const sideHelp=[
  '每个音级取离主音最近的音。例如 C 大调中，Mi 在 C 上方，La 在 C 下方。',
  '在主音上方一个八度内出题。','在主音下方一个八度内出题。',
  '在主音上下各一个八度内随机出题，只判断音级。'
 ];
 return `<h3>调式</h3><div class="opts scales">${dictationScales.map((s,i)=>cfgChip(25,'scale',i,s.name,mc.scale===i)).join('')}</div>`+custom
  +sec('音组长度（音数）',numberRange(1,8).map(n=>cfgChip(25,'length',n,n+' 音',mc.length===n)).join(''),
  single?'辨认一个调内音。只判断音级。':'选择 1 音可练习主音上方或下方的单音。')
  +rootSelect(25,'主音','tonic',mc.tonic)
  +(single?sec('主音八度',[-1,2,3,4,5,6,7].map(n=>cfgChip(25,'octave',n,n===-1?'自动':n,mc.octave===n)).join(''),'自动选择音域内靠近中央 C 的主音。')
    +sec('目标音方向',singleSides.map((name,i)=>cfgChip(25,'side',i,name,mc.side===i)).join(''),sideHelp[mc.side]):'');
}
function precisionSettings(id,mc){
 const level=tapLevels[mc.precision];
 return sec('判定精度',tapLevels.map((l,i)=>dualChip('cfg',l.name,l.mean+' 毫秒',mc.precision===i,
  `data-id="${id}" data-key="precision" data-val="${i}"`)).join(''),
  `从第一下开始计时。相邻两次拍击的间隔平均偏差不超过 ${level.mean} 毫秒，单次最大偏差不超过 ${level.max} 毫秒。`);
}
function moduleSheet(id){
 const mc=draft.m[id];
 const labels=reviewModules.includes(id)?sec('琴键音名',keyLabelOptions.map((label,i)=>
  chip('gset',label,draft.keyLabels===i,'data-k="keyLabels" data-v="'+i+'"')).join(''),'与随身钢琴和其他练习共用。'):'';
 if(session?.q.findTonic)return `<section class="sheet" role="dialog" aria-modal="true" aria-label="寻找主音设置">
 <div class="between"><h2>寻找主音</h2>${circle('dismiss','close','关闭')}</div>
 <p class="note">每题随机选择主音。和声与旋律使用 C3–C6，试音键盘可跨八度作答。切换材料会保留本题的主音。</p>
 ${cueSettings(id,mc)}${labels}${autoNextRow()}<div class="settings-error" role="status"></div></section>`;
 let body='';
 switch(id){
  case 0: case 13:{
   const dirs=id===0?['上行','下行','同时','随机']:['上行','下行','随机'];
   body=(id===0?referenceSelect(mc):'')
    +sec('音程（可多选）',INTERVAL_ALL.map(i=>togChip(id,'intervals',i,intervals[i],mc.intervals.includes(i))).join(''),id===0?'辨别题至少选 2 种音程。':'构唱可只选 1 种音程，也可多选。')
    +sec('方向',dirs.map((d,i)=>cfgChip(id,'dir',i,d,mc.dir===i)).join(''),id===0?'音程按半音数计算，可出现调外音。只练调内音可到「调式旋律听写」选择 1 音。':'')
    +(id===13?rootSelect(id,'起音（第一个音）','root',mc.root):'');
   break;}
  case 25:body=dictationSettings(mc)+rotateRow(id,mc);break;
  case 1: case 2: case 3: case 15:{
   const lenRow=[2,3,15].includes(id)?sec('音组长度（音数）',[3,4,5,6,7,8].map(n=>cfgChip(id,'length',n,n+' 音',mc.length===n)).join('')):'';
   body=(id===3?'<h3>视唱参考音</h3>'+sightSelect(mc.reference,'sel'):'')+presetRow(id,mc)
    +sec('可用音级（可多选）',[1,2,3,4,5,6,7].map(d=>togChip(id,'degrees',d,d+' '+degreeNames[d-1],mc.degrees.includes(d))).join(''),'至少保留 1 个音级。只选一个时该音级会重复出现。')
    +lenRow
    +rootSelect(id,'主音','tonic',mc.tonic)
    +rotateRow(id,mc);
   break;}
  case 4:{
   body=sec('和弦性质（可多选）',[0,1,2,3].map(t=>togChip(id,'types',t,qualities[t],mc.types.includes(t))).join(''),'辨别题至少选 2 种和弦。')
    +sec('转位',chip('bool','全原位',!mc.inversions,`data-id="${id}" data-key="inversions" data-val="0"`)+chip('bool','混入转位',!!mc.inversions,`data-id="${id}" data-key="inversions" data-val="1"`),'开启后混合原位、一转、二转；只判性质，作答后显示实际转位。')
    +rootSelect(id,'根音','root',mc.root);
   break;}
  case 5:{
   body=sec('和弦类型（可多选）',[0,1,2,3,4,5,6,7,8].map(t=>togChip(id,'types',t,qualities[t],mc.types.includes(t))).join(''),'增三和弦和减七和弦会先给出根音，并标出和弦名称。')
    +sec('可用低音位置（可多选）',['原位（根音）','第一转位（三音）','第二转位（五音）','第三转位（七音）'].map((l,i)=>togChip(id,'positions',i,l,mc.positions.includes(i))).join(''),'三和弦没有第三转位。每种所选和弦至少要保留 2 个可用低音位置。')
    +rootSelect(id,'根音','root',mc.root);
   break;}
  case 6:{
   body=sec('七和弦类型（可多选）',[4,5,6,7,8].map(t=>togChip(id,'types',t,qualities[t],mc.types.includes(t))).join(''),'辨别题至少选 2 种和弦。')
    +rootSelect(id,'根音','root',mc.root);
   break;}
  case 7:{
   body=sec('可用和弦级数（可多选）',[0,1,2,3,4,5,6].map(f=>togChip(id,'degrees',f,`${func[f]}·${fnCN[f]}`,mc.degrees.includes(f))).join(''),'至少保留 1 个级数；开头定调的主和弦不计入个数。')
    +sec('和弦个数',[2,3,4,5,6].map(n=>cfgChip(id,'length',n,n+' 个',mc.length===n)).join(''))
    +sec('转位',chip('bool','全原位',!mc.inversions,`data-id="${id}" data-key="inversions" data-val="0"`)+chip('bool','混入转位',!!mc.inversions,`data-id="${id}" data-key="inversions" data-val="1"`),'开启后逐和弦随机原位、一转、二转；定调主和弦仍原位，只判级数。')
    +rootSelect(id,'调主音','root',mc.root);
   break;}
  case 8:{
   body=sec('七和弦类型（可多选）',[4,5,6,7,8,9,10,11].map(t=>togChip(id,'types',t,qualities[t],mc.types.includes(t))).join(''),'每题随机考三音或七音，只选一种和弦也可以练。')
    +sec('听法',['柱式和弦 → 单音','分解和弦 → 单音'].map((l,i)=>cfgChip(id,'mode',i,l,mc.mode===i)).join(''))
    +rootSelect(id,'根音','root',mc.root);
   break;}
  case 9:{
   body=sec('终止类型（可多选）',[0,1,2,3].map(i=>dualChip('tog',cadenceNames[i],cadenceSyms[i],mc.types.includes(i),`data-id="${id}" data-key="types" data-val="${i}"`)).join(''),'大调终止 ii7–V7–Imaj7，小调终止 iiø7–V7–i7，未解决停在属七和弦。至少选 2 种。')
    +sec('排列',['完整和弦（根三五七）','省略根音（三五七九）'].map((l,i)=>cfgChip(id,'voicing',i,l,mc.voicing===i)).join(''))
    +sec('速度',['慢','中','快'].map((l,i)=>cfgChip(id,'tempo',i,l,mc.tempo===i)).join(''))
    +rootSelect(id,'主音','root',mc.root);
   break;}
  case 10:{
   body=sec('延伸音（可多选）',extNames.map((n,i)=>togChip(id,'exts',i,n+' '+extSubs[i],mc.exts.includes(i))).join(''),'先听属七和弦的基础音，再听加入延伸音的和弦。至少选 2 种。')
    +rootSelect(id,'根音','root',mc.root);
   break;}
  case 11:{
   body=sec('速度（BPM）',BPM_OPTS.map(b=>cfgChip(id,'bpm',b,b,mc.bpm===b)).join(''))
    +sec('摇摆程度（用于“摇摆”答案）',swingFeelNames.map((n,i)=>cfgChip(id,'swing',i,n,mc.swing===i)).join(''),'摇摆答案按所选长短比例播放，平直答案固定为 1:1。')
    +sec('和弦语境',['单音','七和弦（属七）'].map((l,i)=>cfgChip(id,'ctx',i,l,mc.ctx===i)).join(''));
   break;}
  case 14: case 24:{
   const list=id===14?scales.map((s,i)=>[i,s.name]):bluesScales.map((s,i)=>[i,s.name]);
   const key=id===14?'scales':'types',cur=id===14?mc.scales:mc.types;
   body=sec(id===14?'调式（可多选）':'音阶类型（可多选）',list.map(([i,n])=>togChip(id,key,i,n,cur.includes(i))).join(''),'至少选 2 种音阶。')
    +sec('方向',['上行','下行','随机'].map((l,i)=>cfgChip(id,'dir',i,l,mc.dir===i)).join(''))
    +rootSelect(id,'主音','root',mc.root);
   break;}
  case 16: case 17: case 18: case 19:{
   const choices=id===19
    ?rhythmPalette(rhythmCells.map((_,i)=>i),i=>chip('tog',rhythmIcon(i),mc.cells.includes(i),`data-id="19" data-key="cells" data-val="${i}" aria-label="${rhythmLabels[i]}"`))
    :rhythmCells.map((c,i)=>togChip(id,'cells',i,`${c[0]}·${c[1]}`,mc.cells.includes(i))).join('');
   body=sec('节奏型池（可多选）',choices,id===18?'找错只在所选节奏型池内出题，至少选 2 种。':'只从所选节奏型中出题，至少保留 1 种。')
    +sec('速度（BPM）',BPM_OPTS.map(b=>cfgChip(id,'bpm',b,b,mc.bpm===b)).join(''));
   break;}
  case 20:{
   body=sec('和弦类型（可多选）',jazzChords.map((c,i)=>dualChip('tog',c.sym,c.cn,mc.types.includes(i),`data-id="${id}" data-key="types" data-val="${i}"`)).join(''),'至少选 2 种和弦。')
    +sec('排列',['柱式','分解','随机'].map((l,i)=>cfgChip(id,'style',i,l,mc.style===i)).join(''))
    +rootSelect(id,'根音','root',mc.root);
   break;}
  case 21:{
   body=sec('爵士进行类型（可多选）',jazzProgs.map((p,i)=>dualChip('tog',p.name,p.sym,mc.progs.includes(i),`data-id="${id}" data-key="progs" data-val="${i}"`)).join(''),'至少选 2 种进行，和弦音名按主音的大调音级拼写。')
    +sec('速度',['慢','中','快'].map((l,i)=>cfgChip(id,'tempo',i,l,mc.tempo===i)).join(''))
    +rootSelect(id,'主音','root',mc.root);
   break;}
  case 22:{
   body=sec('速度（BPM）',BPM_OPTS.map(b=>cfgChip(id,'bpm',b,b,mc.bpm===b)).join(''))
    +sec('摇摆长短',swingTapNames.map((n,i)=>cfgChip(id,'swing',i,n,mc.swing===i)).join(''),'平直为 1:1，摇摆时拍头长音占 6:4、2:1 或 7:3。')
    +sec('节奏型（可多选）',swingCells.map((c,i)=>dualChip('tog',c.name,c.desc,mc.cells.includes(i),`data-id="${id}" data-key="cells" data-val="${i}"`)).join(''),'至少选 1 种，播放与评分使用同一组起音间隔。');
   break;}
  case 23:{
   body=sec('和弦类型（可多选）',jazzChords.map((c,i)=>dualChip('tog',c.sym,c.cn,mc.types.includes(i),`data-id="${id}" data-key="types" data-val="${i}"`)).join(''),'至少选 1 种和弦。')
    +sec('目标音（可多选）',['三音','五音','七音'].map((l,i)=>togChip(id,'roles',i+1,l,mc.roles.includes(i+1))).join(''),'听和弦后唱出目标音，按「播放正确答案」可听分解和弦与目标音。')
    +rootSelect(id,'根音','root',mc.root);
   break;}
 }
 if(tap({id}))body+=precisionSettings(id,mc);
 const cue=cueSettings(id,mc);
 return `<section class="sheet" role="dialog" aria-modal="true" aria-label="${modules[id][0]}范围设置">
 <div class="between"><h2>${modules[id][0]} · 范围设置</h2>${btn('reset:'+id,'恢复默认','text reset-scope')}${circle('dismiss','close','关闭')}</div>
 <div class="sheet-columns"><div>${body}</div><div>${cue?'<div class="cue-options">'+cue+'</div>':''}${rangeRow(id,mc)}
 ${[2,3,15,25].includes(id)?sec('旋律谱面',displays.map((name,i)=>chip('gset',name,draft.notation===i,'data-k="notation" data-v="'+i+'"')).join('')):''}
 ${labels}${autoNextRow()}</div></div>
 <div class="settings-error" role="status"></div></section>`;
}
function startModule(id){
 app.className="practice-page";
 hush();backTop=window.scrollY;
 history.pushState({train:true},'');
 const mc=config.m[id];
 session={id,tonic:MELODY.includes(id)?pickTonic(mc.tonic,null,feasibleKeys(id,mc)):null,cycleCount:0,answered:0,correct:0,prevK:null,q:null,done:false};
 nextQuestion(true);
}
function rootFor(s,mc){
 const fixed=fixedKeyOf(s.id,mc);
 if(fixed>=0)return fixed;
 const ks=feasibleKeys(s.id,mc),pool=ks.filter(x=>x!==s.prevK);return pick(pool.length?pool:ks);
}
function nextQuestion(play=true){
 const s=session;if(!s)return;
 const id=s.id,mc=config.m[id];let q;
 if(id===1&&config.finder.enabled){
  q=newTonicTask(s.lastTonic,config.finder,mc.cueGap);s.lastTonic=q.k;
  s.tonicNumber=(s.tonicNumber||0)+1;
 }else{
  let k;
  if(MELODY.includes(id)){
   if(mc.rotateN>0&&s.cycleCount>=mc.rotateN){s.tonic=rotateTonic(s.tonic,id,mc);s.cycleCount=0;}
   k=s.tonic;
  }else{k=rootFor(s,mc);s.prevK=k;}
  q=newTask(id,k,mc);
 }
 q.uid=Date.now().toString(36)+Math.random().toString(36).slice(2,7);
 s.q=q;s.done=false;s.ok=false;s.reviewIndex=null;s.reviewMode=null;s.revealed=false;s.detail='';s.plays=0;s.seen=false;s.undo=[];s.cursor=0;
 s.choice=isSeq(q)?q.answer.map(()=>null):null;
 render();
 if(play)autoPlay();
}
function autoPlay(){
 const s=session;if(!s||s.done)return;
 const q=s.q,id=s.id;
 if(id===16){
  const btn=document.querySelector('.rh-pace');
  const ev=Array.from({length:4},()=>({pitches:[q.beat||60],duration:.145,gap:60/q.bpm-.145}));
  hear(ev,btn).then(ok=>{if(ok&&session===s&&s.q===q&&!s.done){s.seen=true;s.plays++;}});
  return;
 }
 if(id===3&&q.reference===-3){s.seen=true;return;}
 const v=(id===3||id===13)?'first':'ask',b=app.querySelector('.exercise .player,.exercise .cue-play');
 if(b)playFor(v,b);
}
async function playFor(v,b){
 const s=session;if(!s)return;
 const q=s.q,ans=v==='other'?s.choice:q.answer;
 if(!s.done&&v==='slow'&&[2,25].includes(q.id)&&!q.singleNote&&q.cueGap!=null)v='slowAsk';
 const events=drillSounds(q,v,ans);if(!events.length)return;
 if(subjective(q)){
  if(v==='correct'&&q.id===15&&!s.revealed){
   s.revealed=true;app.querySelector('.recall-score').innerHTML=score(q);
  }
  voiceMonitor?.suspend();
 }
 const ok=await hear(events,b,start=>{
  if(v==='correct'&&subjective(q))voiceMonitor?.compare(start,events);
  else reviewPiano?.follow(start,events);
 });
 if(ok&&session===s&&q===s.q&&!s.done){s.seen=true;if(['ask','slowAsk','first','correct'].includes(v))s.plays++;}
}
function render(top=true){
 closeReview();
 const s=session,q=s.q,id=q.id,mc=config.m[id];
 const acc=s.answered?Math.round(100*s.correct/s.answered)+'%':'—';
 const stat=subjective(q)?`第 ${s.answered+1} 题`:`正确率 ${acc} · ${s.correct}/${s.answered}`;
 app.className='practice-page'+(subjective(q)?' singing-page':'')+(s.done?' review-page':'');
 const bar=`<div class="between bar">${circle('leave','back','返回练习列表')}<h2>${modules[id][0]}</h2>${circle('settings','sliders',q.findTonic?'寻找主音设置':'本项目范围设置')}</div>`;
 const modes=id===0?switcher('interval-mode',['辨音程','辨音高'],q.pitchMode,'答题方式'):
  id===1?switcher('degree-mode',['听辨音级','寻找主音'],q.findTonic,'练习方式'):'';
 if(q.findTonic){
  setView(bar+'<div class="practice-meta">'+modes+finderView(s,stat),top);splitExercise();
  return;
 }
 const keyName=id===25?(q.singleNote?midiName(q.base):names[q.k])+' '+dictationScales[q.scale].name:'当前主音 '+names[q.k];
 const tbadge=MELODY.includes(id)?`<span class="badge">${keyName}${mc.rotateN>0?' · 每 '+mc.rotateN+' 题换':''}</span>`:'';
 setView(`${bar}<div class="practice-meta">${modes}
 <div class="statbar"><span class="stats">${stat}</span>${tbadge}<span class="tagv">${q.tag}</span></div>
 <button type="button" class="scope" data-act="settings">${ic('sliders',14)}<span>${scopeText(id,mc)}</span>${ic('next',13)}</button>
 </div><section class="exercise${isSeq(q)?' sequence':''}" data-module="${id}">${s.done?result(q):ask(q)}</section>`,top);
 if(subjective(q))mountVoice(q);
 else{
  splitExercise();
  const keyboard=app.querySelector('.review-piano');
  if(keyboard)reviewPiano=mountReview(s,keyboard);
 }
}
function splitExercise(){
 const area=app.querySelector('.pitch-task')||app.querySelector('.exercise');
 const split=(session.done&&area.querySelector(':scope > .comparison,:scope > .rh-board,:scope > .review-piano'))||
  area.querySelector(':scope > .piano-keys,:scope > #answers,:scope > .rh-panel,:scope > .score,:scope > .comparison,:scope > .swing-board')||
  area.querySelector(':scope > .result + .audio-strip');
 if(!split)return;
 const question=document.createElement('div'),response=document.createElement('div');
 question.className='prompt';response.className='response';
 while(area.firstChild&&area.firstChild!==split)question.append(area.firstChild);
 while(area.firstChild)response.append(area.firstChild);
 area.append(question,response);
 if(session.done&&question.querySelector('.result')){
  area.classList.add('graded');
  if(response.querySelector('.review-piano'))area.classList.add('with-piano');
  reviewModes(response);
  const actions=response.querySelector('.dock');
  if(actions&&!split.matches('.audio-strip'))area.append(actions);
  const notice=response.querySelector('.pending-next');
  if(notice)question.querySelector('.result').append(notice);
 }
}
// Short screens show one review aid at a time, keeping both answer rows in view.
function reviewModes(response){
 const panels=[['keys','琴键','.review-piano'],['score','谱面','.score']]
  .map(([key,label,selector])=>[key,label,response.querySelector(selector)]).filter(([, ,node])=>node);
 if(panels.length<2)return;
 const modes=document.createElement('div');
 modes.className='review-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label','查看订正');
 const select=key=>{
  session.reviewMode=key;
  panels.forEach(([value,,node],i)=>{
   const selected=key===value;
   modes.children[i].setAttribute('aria-pressed',selected);
   node.classList.toggle('alternate-review',!selected);
  });
 };
 for(const [key,label] of panels){
  const button=document.createElement('button');
  button.type='button';button.textContent=label;button.onclick=()=>select(key);
  modes.append(button);
 }
 panels[0][2].before(modes);
 select(session.reviewMode||panels[0][0]);
}
function switcher(action,labels,second,title){
 return `<div class="tabs mode-switch" role="group" aria-label="${title}">${labels.map((label,i)=>{
  const on=i===Number(!!second);
  return btn(action+':'+i,label,on?'chosen':'','aria-pressed="'+on+'"');
 }).join('')}</div>`;
}
function pianoKeyboard(s){
 return keyboardLayout(60,72,'试音并选择主音',(midi,color,offset)=>{
  const chosen=midi===s.choice;
  const result=s.done?(s.ok?chosen:midi===60+s.q.answer)?'good':chosen?'miss':'':chosen?'selected':'';
  const pressed=s.done?'':'aria-pressed="'+chosen+'"';
  return btn('piano-key:'+midi,keyLabel(midi),color+result,`aria-label="${midiName(midi)}" ${offset} ${pressed}`);
 });
}
function pitchKeyboard(s){
 const q=s.q,down=q.dir===1;
 const lo=down?Math.max(q.lo,q.base-12):q.base,hi=down?q.base:Math.min(q.hi,q.base+12);
 const start=isBlackKey(lo)?lo-1:lo,end=isBlackKey(hi)?hi+1:hi;
 return keyboardLayout(start,end,s.done?'试听琴键':'选择目标音',(midi,color,offset)=>{
  const ref=midi===q.base,edge=midi<lo||midi>hi;
  const state=ref?'reference-key':!s.done?'':midi===q.answer?'good':midi===s.choice?'miss':'';
  const action=ref||s.done||edge?'pitch-preview:':'choose:';
  const label=midiName(midi);
  return btn(action+midi,keyLabel(midi,true),color+state,`aria-label="${ref?'参考音 ':''}${label}" ${offset} ${edge?'disabled':''}`);
 });
}
function pitchView(s){
 const q=s.q,parts=[mini('first','听参考音 '+midiName(q.base))];
 if(q.dir===2)parts.push(mini('split','分开听'));
 if(s.done&&!s.ok)parts.push(mini('other','听我的答案'));
 const title=s.done?(s.ok?'答对了，目标音是 '+midiName(q.answer):'你选了 '+midiName(s.choice)+'，应为 '+midiName(q.answer)):q.title;
 return `<div class="pitch-task">
 <div role="status"><h1>${title}</h1><p class="helper">${s.done?q.info:q.hint}</p></div>
 ${player(s.done?'correct':'ask',s.done?'听正确答案':'播放题目')}
 <div class="tools">${parts.join('')}</div>
 ${pitchKeyboard(s)}
 ${s.done?dock(btn('advance','下一题'+ic('arrow'),'big')):''}
 </div>`;
}
function finderView(s,stat){
 const q=s.q,answer=names[q.answer],selected=s.choice!==null;
 const title=s.done?(s.ok?'答对了，主音是 '+answer:'你选了 '+midiName(s.choice)+'，主音是 '+answer)
  :selected?'已选 '+midiName(s.choice):'这段音乐的主音是哪个音？';
 const hint=s.done?'可以继续弹琴，也可以听主音作对照。':selected?'可继续试音，提交最后按下的键。':
  q.extra?'末尾有 3 个干扰音。试弹找回 Do。':'自由试弹琴键，找到 Do 后再提交。';
 const check=s.done?mini('correct','听主音'):btn('tonic-submit','提交答案','big',selected?'':'disabled');
 return `<div class="statbar"><span class="stats">${stat}</span><span class="tagv">第 ${s.tonicNumber} 题</span></div>
 <div class="row finder-controls">${switcher('material',['和声','旋律'],q.melody,'定调材料')}
 ${btn('noise','<i aria-hidden="true"></i>插入干扰音','pale','aria-pressed="'+q.extra+'"')}</div>
 </div><section class="exercise finder">${player('ask',(q.melody?'听旋律':'听和声')+(q.extra?' + 干扰音':''))}
 <div class="piano-status" role="status"><strong>${title}</strong><small>${hint}</small></div>
 ${pianoKeyboard(s)}
 ${dock(check+btn('tonic-next','下一题'+ic('arrow'),s.done?'big':'pale'))}</section>`;
}
function tryKey(midi){
 const s=session;
 if(!s?.q.findTonic||draft)return;
 if(s.done){clearTimeout(autoTimer);autoTimer=null;}
 else{
  s.choice=midi;
  const status=app.querySelector('.piano-status');
  status.querySelector('strong').textContent='已选 '+midiName(midi);
  status.querySelector('small').textContent='可继续试音，提交最后按下的键。';
  for(const b of app.querySelectorAll('.piano-keys button')){
   const selected=b.dataset.act==='piano-key:'+midi;
   b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected);
  }
  app.querySelector('[data-act="tonic-submit"]').disabled=false;
 }
 previewKey(midi);
}
// Send on contact, before sample decoding. The pocket piano's narrow seams
// belong to the nearest white key. Slides, playback and clicks never retrigger.
app.addEventListener('pointerdown',e=>{
 if(e.button!==0||!['touch','pen'].includes(e.pointerType))return;
 if(!e.target.closest('.piano-keys button:enabled')&&!e.target.matches('#pocket .piano-keys'))return;
 try{
  if(androidPort)androidPort.postMessage('piano:down');
  else if(!document.documentElement.dataset.android)navigator.vibrate?.(8);
 }catch{} // A missing haptic device must never interrupt a note.
},{capture:true,passive:true});
app.addEventListener('pointerdown',e=>{
 const key=e.target.closest('[data-act^="piano-key:"]');
 if(key&&e.button===0)tryKey(Number(key.dataset.act.split(':')[1]));
});
app.addEventListener('contextmenu',e=>{
 if(e.target.closest('.piano-keys'))e.preventDefault();
});
function score(q,wrong=[]){
 const diff=q.base!=null?Math.round((q.base-oct[q.k])/12):0;
 const octave=q.singleNote?Math.floor(q.offsets[q.answer-1]/12):0;
 const octHint=config.notation!==1&&diff?`<div class="scoreOct">${ic('info',13)}<span>${subjective(q)?'':'谱面为常规谱位；实际'}主音 ${names[q.k]}${Math.floor(q.base/12)-1}，比谱面${diff>0?'高':'低'}${Math.abs(diff)===1?'八度':Math.abs(diff)+' 个八度'}</span></div>`:'';
 const heading=q.id===3
  ?`<div class="sight-label"><strong>首音 ${midiName(singingTargets(q)[0])}</strong><small>${q.answer[0]} · ${degreeNames[q.answer[0]-1]}</small></div><small>1 = ${names[q.k]}</small>`
  :`<small>1 = ${names[q.k]} · ${wrong.length?'红色为订正音':'首调'}</small>`;
 return `<div class="score"><div class="between">${heading}${btn('notation',displays[config.notation]+' '+ic('again',14),'text','aria-label="切换谱面，当前'+displays[config.notation]+'"')}</div>${scoreSVG(q.singleNote?[q.answer]:q.answer,q.k,config.notation,wrong,q.scale,octave)}${octHint}</div>`;
}
function player(variant,label){
 const wave=[8,18,13,27,39,24,16,30,47,30,14,22,30,15,9].map((h,i)=>`<i style="height:${h}px;animation-delay:-${i*.11}s"></i>`).join('');
 return btn('hear:'+variant,`<span class="row"><span class="wave">${wave}</span>
  <span class="play">${ic('play',25)}${ic('stop',22)}</span><span class="wave flip">${wave}</span></span>
  <span class="caption"><span>${label}</span><span aria-hidden="true">点击停止</span></span>`,'player');
}
const mini=(v,t)=>btn('hear:'+v,ic('listen',16)+t,'pale');
function toolsFor(q,after=false){
 const s=session,id=q.id,parts=[];
 if(!after){
  if(id===0&&q.dir===2)parts.push(mini('split','分开听'));
  if([1,2,7,25].includes(id))parts.push(mini('tonic',q.singleNote||q.scale===CUSTOM_SCALE?'听主音':'听主和弦'));
  if(id===5||id===8)parts.push(mini('root','听根音'));
  if([2,9,14,21,24,25].includes(id))parts.push(mini('slow','放慢听'));
  return parts.length?'<div class="tools">'+parts.join('')+'</div>':'';
 }
 if(!subjective(q)&&!tap(q)&&!s.ok)parts.push(mini('other',id===18?'听谱面':isSeq(q)?'听我的':'听我的答案'));
 if([4,5,6,8].includes(id))parts.push(mini('split','分解听'));
 if([2,7,9,14,21,24,25].includes(id))parts.push(mini('slow','放慢听'));
 if(id===10)parts.push(mini('split','只听新增音'));
 if(id===0&&q.dir===2)parts.push(mini('split','分开听'));
 if(id===7||id===21||(id===9&&q.voicing===0))parts.push(mini('bass',id===7?'听低音':'只听低音'));
 return parts.length?'<div class="tools">'+parts.join('')+'</div>':'';
}
function cellName(q,x){
 if(x==null)return '·';
 if(q.id===25)return degreeLabel(q.scale,x);
 if(q.id===7)return func[x];
 if(q.id===19)return rhythmLabels[x];
 return x;
}
function cellContent(q,x){
 return q.id===19&&x!=null?rhythmIcon(x):cellName(q,x);
}
function chordLabel(k,d){return keySpell(k,d)+['','m','m','','','m','dim'][d];}
function options(q){
 const s=session,seq=isSeq(q);
 const cells=seq?`<div class="between slot-head"><span class="label">点格子可修改</span>${btn('erase',ic('erase',17)+' 撤回','text')}</div>
 <div class="slots" style="--n:${q.answer.length};--cols:${q.answer.length>5?4:q.answer.length}">${s.choice.map((x,i)=>btn('cursor:'+i,cellContent(q,x),'slot '+(x!=null?'full ':'')+(s.cursor===i?'selected':''),'aria-label="第'+(i+1)+'格 '+(x==null?'空':cellName(q,x))+'"')).join('')}</div>`:'';
 if(q.id===19){
  const choices=rhythmPalette(q.indices,v=>btn('choose:'+v,rhythmIcon(v),'',`aria-label="${rhythmLabels[v]}"`));
  return cells+`<div class="options">${choices}</div>`;
 }
 const cls=[1,2,25].includes(q.id)?' notes':(q.opts.length>4&&q.id!==21?' dense':'');
 return cells+`<div class="options${cls}" data-count="${q.opts.length}">${q.opts.map((x,i)=>{
  const v=q.indices[i],active=!seq&&s.choice===v;
  return btn('choose:'+v,x+(q.subs&&q.subs[i]?'<small>'+q.subs[i]+'</small>':''),active?'selected':'','aria-pressed="'+active+'"');
 }).join('')}</div>`;
}
function dock(content){return '<div class="dock">'+content+'</div>';}
function askLabel(id){
 return id===17?'播放题目节奏':id===18?'播放听到的节奏':id===19?'播放四拍节奏':id===22?'播放摇摆节奏':id===7||id===21?'播放进行':id===9?'播放终止式':'播放题目';
}
function ask(q){
 const id=q.id,s=session,manual=subjective(q);
 if(q.pitchMode)return pitchView(s);
 let html=`<h1>${q.title}</h1><p class="helper">${q.hint}</p>`;
 if(manual)return singingView(q,s);
 if(id===16||id===18)html+=rhythmBoard(q,false);
 if(id!==16)html+='<div class="audio-strip">'+player('ask',askLabel(id))+toolsFor(q)+'</div>';
 if(tap(q))return html+tappingPanel(q);
 html+='<div id="answers">'+options(q)+'</div>';
 if(id===7)html+='<p class="hint">'+ic('bulb',16)+'I、IV、V 是大三和弦，ii、iii、vi 是小三和弦，vii° 是减三和弦。</p>';
 if(isSeq(q))html+=dock(btn('submit','提交答案','big',s.choice.every(x=>x!==null)?'':'disabled'));
 return html;
}
function compare(q){
 const s=session,n=q.answer.length,withPiano=!s.ok&&hasReviewPiano(q);
 function cell(item,j,row,label){
  const inv=q.id===7&&q.mixInv?invFull(q.invs[j]):'';
  const sub=q.id===7?chordLabel(q.k,item)+(inv&&!withPiano?'·'+['原','一转','二转'][q.invs[j]]:''):'';
  const content=cellContent(q,item)+(sub?`<small>${sub}</small>`:'');
  return btn(`solo:${row}:${j}`,content,!row&&item!==q.answer[j]?'miss':'',
   `aria-label="听${label}的第${j+1}格，${cellName(q,item)}${inv}"`);
 }
 const rows=[['我的',s.choice],['正确',q.answer]].map(([label,values],i)=>
  `<div class="compare${n>=5?' many':''}" style="--n:${n}"><span>${label}</span>${values.map((item,j)=>cell(item,j,i,label)).join('')}</div>`).join('');
 const help=withPiano?'点按格子，单独听这一格并查看琴键':'点任意格子单独听那一格';
 return `<div class="comparison" style="margin:5px 0 13px"><small class="row">${ic('listen',14)}${help}</small>${rows}</div>`;
}
function soloListen(q,correct,index,b){
 const ans=correct?q.answer:session.choice,v=ans&&ans[index];
 if(v==null)return;
 let events;
 if(q.id===19)events=rhythmSounds(q,'correct',[v]);
 else if([2,7,25].includes(q.id)){
  const seq=drillSounds(q,correct?'correct':'other',ans).slice(-ans.length);
  const pitches=seq[index]?.pitches;
  if(!pitches)return;
  events=[q.id===7?blockChord(pitches):{pitches,duration:.72,gap:.16}];
 }else return;
 reviewPiano?.focus(index);
 hear(events,b,start=>reviewPiano?.follow(start,events,index));
}
function result(q){
 const s=session,seq=isSeq(q),hit=s.ok,id=q.id,withPiano=!hit&&hasReviewPiano(q);
 if(q.pitchMode)return pitchView(s);
 let title=hit?'答对了':(tap(q)?'再练一次节奏':'再听听差别');
 let details='';
 if(!tap(q)){
  if(q.singleNote){
   const label=d=>degreeLabel(q.scale,d)+' '+degreeLabel(q.scale,d,true)+'（'+dictationPitchName(q,d)+'）';
   details='目标音　'+label(q.answer)+(hit?'':'<br>你的选择　'+label(s.choice));
  }
  else if(seq){
   const count=s.choice.filter((x,i)=>q.answer[i]===x).length;
   details='答对 '+count+' / '+q.answer.length+' 格';
   if(id!==19&&!withPiano){
    const inversions=id===7&&q.mixInv&&hit?'<br>实际排列　'+q.invs.map((v,j)=>func[q.answer[j]]+' '+invFull(v)).join('、'):'';
    details+='<span class="sequence-answer"><br>正确答案　'+answerName(q,q.answer)+inversions+'</span>';
   }
  }
  else details='正确答案　'+answerName(q,q.answer)+(hit?'':'<br>你的选择　'+answerName(q,s.choice));
 }else details=s.detail;
 if(id===4&&q.mixInv)details+='<br>实际转位　'+invFull(q.inv)+'（'+INV_BASS[q.inv]+'在最低处）';

 const wrong=seq?s.choice.map((x,i)=>x!==q.answer[i]?i:-1).filter(i=>i>=0):q.singleNote&&!hit?[0]:[];
 const scoreBlock=[2,25].includes(id)?score(q,wrong):[16,17,18].includes(id)?rhythmBoard(q,true):id===22?swingBoard(q):'';
 const pending=hit&&config.autoNext;
 const piano=withPiano?`<section class="review-piano" aria-label="错题键盘">
  <div class="review-head"><strong></strong><output></output></div>
  <div class="review-keys"></div>
 </section>`:'';
 return `<div class="result ${hit?'':'bad'}" role="status"><h2>${ic(hit?'check':'again',23)}${title}</h2><p>${details}</p></div>
 <div class="audio-strip">${player('correct',tap(q)?'再听目标节奏':seq?'听答案':'听正确答案')}${toolsFor(q,true)}</div>
 ${seq?compare(q):''}${piano}${scoreBlock}
 ${pending?'<p class="pending-next">'+config.delay+' 秒后进入下一题</p>':''}
 ${dock(btn('advance','下一题'+ic('arrow'),'big'))}`;
}
function grade(ok,detail=''){
 const s=session;if(!s||s.done)return;
 const q=s.q;
 hush();
 s.ok=ok;s.done=true;s.detail=detail;s.answered++;if(ok)s.correct++;
 if(!q.findTonic)s.cycleCount++;
 render();
 resumeAuto();
}
function advance(){
 const s=session;if(!s||!s.done)return;
 hush();s.done=false;s.ok=false;s.detail='';
 nextQuestion(true);
}
function submitTap(ok,detail){
 const s=session;if(!s||s.done||!tap(s.q))return;
 if([17,22].includes(s.q.id)&&!s.seen){toast('先听一遍题目，再开始拍。');return;}
 grade(ok,detail);
}
function refreshAnswers(){
 const s=session,seq=isSeq(s.q),box=document.getElementById('answers');if(!box)return;
 box.innerHTML=options(s.q);
 const sub=document.querySelector('[data-act="submit"]');if(sub)sub.disabled=seq?s.choice.includes(null):s.choice===null;
}
function choose(n){
 const s=session;if(!s||s.done)return;
 if(isSeq(s.q)){
  const i=s.cursor;
  s.undo=s.undo||[];s.undo.push([i,s.choice[i]]);
  s.choice[i]=n;
  const next=s.choice.findIndex((x,j)=>j>i&&x===null);
  s.cursor=next>=0?next:s.choice.includes(null)?s.choice.indexOf(null):Math.min(s.choice.length-1,i+1);
  refreshAnswers();
 }else{s.choice=n;grade(eq(n,s.q.answer));}
}
function submitChoice(){
 const s=session;if(!s||s.done||!isSeq(s.q)||s.choice.some(x=>x===null))return;
 grade(eq(s.choice,s.q.answer));
}
function applyAndRegenerate(tonicChanged){
 const s=session;if(!s)return;
 hush();
 const id=s.id,mc=config.m[id];
 if(MELODY.includes(id)){
  const ks=feasibleKeys(id,mc);
  if(tonicChanged||!ks.includes(s.tonic)){s.tonic=pickTonic(mc.tonic,s.tonic,ks);s.cycleCount=0;}
 }
 nextQuestion(true);
}
function resumeAuto(){
 const s=session;if(!s||!s.done||!s.ok||!config.autoNext)return;
 clearTimeout(autoTimer);const q=s.q;
 autoTimer=setTimeout(()=>{autoTimer=null;if(session===s&&s.done&&s.ok&&s.q===q)advance();},config.delay*1000);
}
window.addEventListener('popstate',()=>{
 if(app.inert){
  overlay.innerHTML='';
  document.body.classList.remove('modal');
  app.inert=false;
  app.querySelector('.theme-trigger').focus({preventScroll:true});
  return;
 }
 if(activeTool){
  if(activeTool.dismissPanel?.())return;
  activeTool.destroy();activeTool=null;app.classList.remove('tool-page');
  menu();window.scrollTo(0,backTop);return;
 }
 if(draft){hideSheet();return;}
 if(session){stopVoice();hush();session=null;menu();window.scrollTo(0,backTop);}
});
function pausePage(){stopVoice();activeTool?.suspend?.();hush();}
function resumePage(){
 if(document.hidden||draft)return;
 if(activeTool){activeTool.resume?.();return;}
 if(!session)return;
 if(subjective(session.q)&&!voiceMonitor)mountVoice(session.q);
 else resumeAuto();
}
window.addEventListener('pagehide',pausePage);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pausePage();else resumePage();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(app.inert||session||draft||activeTool?.suspend))history.back();});
app.addEventListener('change',e=>{
 if(!e.target.matches('[data-sight]')||session?.id!==3)return;
 const q=session.q;
 q.reference=config.m[3].reference=Number(e.target.value);saveConfig();
 hush();render(false);autoPlay();
});
overlay.addEventListener('change',e=>{
 if(e.target.matches('[data-sight]')&&draft){draft.m[3].reference=Number(e.target.value);sheet();return;}
 if(!draft)return;
 const r=e.target.closest('select[data-rng]');
 if(r){draft.m[+r.dataset.id][r.dataset.rng]=Number(r.value);sheet();return;}
 const t=e.target.closest('select[data-sel]');if(!t)return;
 const mc=draft.m[+t.dataset.id],value=Number(t.value);
 if(t.dataset.sel==='reference'){
  mc.reference=value>=RANGE_LO?value:-1;
  mc.root=value>=RANGE_LO?-1:value;
 }else mc[t.dataset.sel]=value;
 syncSettings();
});
overlay.addEventListener('input',e=>{
 if(draft&&e.target.id==='cue-gap'){
  const gap=e.target.value===''?null:e.target.valueAsNumber;
  draft.m[draftId].cueGap=gap;
  for(const button of overlay.querySelectorAll('[data-act="cue-gap"]')){
   const active=button.dataset.val===String(gap??'');
   button.classList.toggle('on',active);button.setAttribute('aria-pressed',active);
  }
  syncSettings();return;
 }
 if(draft&&e.target.id==='next-delay'){draft.delay=e.target.value;syncSettings();return;}
 const t=e.target.closest('input[data-num]');if(!t||!draft)return;
 draft.m[+t.dataset.id][t.dataset.num]=t.value;syncSettings();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');
 if(!b){if(e.target===overlay&&(draft||app.inert))history.back();return;}
 if(!b.isConnected||b.disabled)return;
 const [act,a,c]=b.dataset.act.split(':'),n=Number(a),s=session,ds=b.dataset;
 switch(act){
  case 'appearance': openAppearance();break;
  case 'theme': if(app.inert)appearance.select(a);break;
  case 'tool': openTool(a);break;
  case 'interval-mode':
   if(s?.id===0&&s.q.pitchMode!==Boolean(n)){
    hush();const mc=config.m[0];mc.pitchMode=Boolean(n);saveConfig();
    if(s.done)nextQuestion();
    else{setIntervalMode(s.q,mc);render(false);autoPlay();}
   }
   break;
  case 'degree-mode':
   if(s?.id===1&&config.finder.enabled!==Boolean(n)){
    hush();config.finder.enabled=Boolean(n);saveConfig();nextQuestion();
   }
   break;
  case 'material': case 'noise':
   if(s?.q.findTonic){
    const prop=act==='material'?'melody':'extra';
    const value=act==='material'?Boolean(n):!s.q.extra;
    if(s.q[prop]!==value){
     hush();s.q[prop]=config.finder[prop]=value;saveConfig();render(false);
    }
   }
   break;
  case 'piano-key': if(!window.PointerEvent||e.detail===0)tryKey(n);break;
  case 'tonic-submit': if(s?.q.findTonic&&s.choice!==null)grade(s.choice%12===s.q.answer);break;
  case 'tonic-next': if(s?.q.findTonic){hush();nextQuestion();}break;
  case 'start': if(!session&&!draft)startModule(Number(a)); break;
  case 'settings': if(!draft)openSettings(); break;
  case 'leave': case 'dismiss': history.back(); break;
  case 'notation':
   if(s){
    config.notation=(config.notation+1)%3;saveConfig();
    if(subjective(s.q))b.closest('.score').outerHTML=score(s.q);
    else render(false);
   }
   break;
  case 'hear': if(s)playFor(a,b); break;
  case 'sing-next':
   if(s&&subjective(s.q)){hush();s.answered++;s.cycleCount++;nextQuestion();}
   break;
  case 'pitch-preview':
   if(s?.q.pitchMode){clearTimeout(autoTimer);autoTimer=null;previewKey(n);}
   break;
  case 'choose':
   choose(n);
   if(s?.q.pitchMode)previewKey(n);
   break;
  case 'cursor': if(s&&!s.done&&isSeq(s.q)){s.cursor=n;refreshAnswers();} break;
  case 'erase': if(s&&!s.done&&s.undo&&s.undo.length){const [i,v]=s.undo.pop();s.cursor=i;s.choice[i]=v;refreshAnswers();} break;
  case 'submit': submitChoice(); break;
  case 'advance': advance(); break;
  case 'solo': if(s&&s.done)soloListen(s.q,n===1,+c,b); break;
  case 'tog': {
   const id=+ds.id,arr=draft.m[id][ds.key];if(!Array.isArray(arr))break;
   const v=Number(ds.val);draft.m[id][ds.key]=arr.includes(v)?arr.filter(x=>x!==v):arr.concat(v).sort((x,y)=>x-y);
   sheet();break;}
  case 'cfg': {
   const mc=draft.m[+ds.id];
   if(+ds.id===25&&ds.key==='scale'&&!mc.custom.length)mc.custom=config.m[25].custom.slice();
   mc[ds.key]=Number(ds.val);sheet();
   if(+ds.id===25&&ds.key==='scale'&&mc.scale===CUSTOM_SCALE)
    overlay.querySelector('.custom-scale').scrollIntoView({block:'nearest'});
   break;}
  case 'cue-gap': draft.m[draftId].cueGap=ds.val===''?null:Number(ds.val);sheet();break;
  case 'bool': draft.m[+ds.id][ds.key]=ds.val==='1';sheet();break;
  case 'preset': draft.m[+ds.id][ds.key]=ds.val.split(',').map(Number);sheet();break;
  case 'rngpre': {const m=draft.m[+ds.id];m.lo=Number(ds.lo);m.hi=Number(ds.hi);sheet();break;}
  case 'rot': {
   const id=+ds.id,mc=draft.m[id];
   if(ds.val==='0')mc.rotateN=0;
   else{const cur=Number(mc.rotateN);mc.rotateN=(Number.isInteger(cur)&&cur>=1)?cur:3;}
   sheet();break;}
  case 'reset': {const id=+a;draft.m[id]=clone(DEFAULTS[id]);sheet();break;}
  case 'gset': draft[ds.k]=ds.k==='autoNext'?ds.v==='1':Number(ds.v);sheet();break;
 }
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
history.replaceState({},'');
menu();
