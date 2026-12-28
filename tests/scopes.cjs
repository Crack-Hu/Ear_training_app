require('./browser.cjs')(async({page,fn,resize,snap,checkWidth,act,wait,historyBack,assert,text})=>{
 await resize(390,844);await snap('menu');
 const ids=await fn(()=>MODULE_IDS);
 assert.equal(ids.length,25);assert.equal(await page.locator('.mcard').count(),25);
 const scoped=[];
 for(const id of ids){
  await act('start:'+id);
  await page.waitForFunction(()=>window.audit.length>0);
  await wait(60);
  const question=await fn(()=>[session.id,session.q.k,audit.length,session.q.tag,session.q.title,!!session.done]);
  assert.equal(question[0],id);
  assert.ok(!question[5]&&question[2]>0);
  await checkWidth('question '+id);
  if([0,2,3,5,7,8,9,10,11,19,20,21,22,23,24,25].includes(id))await snap('entry'+id);
  await act('settings');
  await page.waitForSelector('.sheet');
  await checkWidth('sheet '+id);
  const stats=await fn(()=>[document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth,document.querySelectorAll('[data-act=tog],[data-act=cfg]').length,Array.from(document.querySelectorAll('.sheet h3')).map(b=>b.innerText).join('、')]);
  assert.ok(stats[1]>0&&stats[0]<2,'missing range '+id+' '+stats);
  assert.doesNotMatch(await text(),/undefined|NaN|难度|入门|题数设置|今日练习|音程比较/);
  for(const k of ["lo","hi"])assert.equal(await page.locator('select[data-rng="'+k+'"] option').count(),61,"range "+id+" "+k);
  if(id===0)assert.equal(await page.locator('[data-key="intervals"]').count(),12);
  if([1,2,3,15,25].includes(id))assert.equal(await page.locator('[data-act="rot"]').count(),2);
  if([0,2,6,11,20,21,22,25].includes(id))await snap('sheet'+id);
  scoped.push(id+' '+stats[1]);
  await historyBack();
  assert.equal(await fn(()=>draft),null);
  await fn(()=>{audit.length=0});
  await historyBack();
  await page.waitForSelector('.mcard');
 }
 console.log('each module with range options and back navigation',scoped);
 await resize(320,640);
 for(const id of ids){
  await act('start:'+id);
  await checkWidth('small '+id);
  await act('settings');await checkWidth('small settings '+id);
  const diff=await fn(()=>document.querySelector('.sheet').scrollWidth-document.querySelector('.sheet').clientWidth);
  if(diff>1)throw Error('overflow '+id+' '+diff);
  await historyBack();await historyBack();
 }
 console.log('320 px check for all 25 tasks and their settings passed');
})
