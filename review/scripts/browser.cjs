const { chromium } = require('../../frontend/node_modules/playwright-core');
const assert = require('node:assert/strict');
const api = 'http://127.0.0.1:18409';
const origin = 'http://localhost:18410';
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    page.setDefaultTimeout(8000);
    await page.route('http://127.0.0.1:8008/**', async route => {
      const response = await route.fetch({url:route.request().url().replace('http://127.0.0.1:8008',api)});
      await route.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':origin}});
    });
    const record = await (await fetch(api+'/api/forms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'Certification fixture',questions:[{id:'first',type:'short_text',title:'First question',required:true},{id:'second',type:'short_text',title:'Second question',required:true}]})})).json();
    const fetchRecord = async () => (await fetch(api+'/api/forms/'+record.id)).json();
    await page.goto(origin+'/builder/'+record.id);
    await page.getByRole('button',{name:'Switch to dark mode'}).click();
    await page.reload();
    await page.getByRole('button',{name:'Switch to light mode'}).click();
    console.log('PASS dark theme selection survives reload');
    const input=page.getByLabel('Question title',{exact:true});
    let rejectSave = true;
    await page.route('**/api/forms/'+record.id, async route => {
      if (rejectSave && route.request().method()==='PUT') {
        await route.fulfill({status:503,contentType:'application/json',body:'{"detail":"Test service unavailable"}'});
      } else await route.fallback();
    });
    await input.fill('Unsaved test edit');
    await Promise.all([page.waitForResponse(r=>r.status()===503),page.getByRole('link',{name:'Forms',exact:true}).click()]);
    await page.waitForTimeout(250);
    assert.equal(new URL(page.url()).pathname,'/builder/'+record.id);
    assert.equal(await input.inputValue(),'Unsaved test edit');
    console.log('PASS failed save retains editor and draft');
    rejectSave=false;
    await input.fill('Updated first question');
    await page.waitForResponse(r=>r.url().endsWith('/api/forms/'+record.id)&&r.request().method()==='PUT');
    assert.equal((await fetchRecord()).questions[0].title,'Updated first question');
    console.log('PASS inline editing and persisted autosave');
    const handles=page.getByLabel(/Reorder question/);
    const a=await handles.nth(0).boundingBox(), b=await handles.nth(1).boundingBox();
    await page.mouse.move(a.x+4,a.y+6);await page.mouse.down();await page.mouse.move(b.x+4,b.y+9,{steps:14});await page.waitForTimeout(160);await page.mouse.up();await page.waitForTimeout(1100);
    assert.equal((await fetchRecord()).questions[0].id,'second');console.log('PASS pointer reorder persisted');
    await page.getByLabel('Preview form',{exact:true}).click();await page.getByLabel('Close preview').click();console.log('PASS editor preview');
    await page.getByRole('button',{name:'Publish',exact:true}).click();await page.waitForTimeout(600);
    assert.equal((await fetchRecord()).status,'published');console.log('PASS builder publication');
    await page.goto(origin+'/f/'+record.slug);
    for(let index=0;index<2;index++){
      await page.locator('input:visible,textarea:visible').first().fill('Sample answer '+index);
      await page.getByRole('button',{name:index?'Submit':'OK',exact:true}).click();
    }
    await page.waitForTimeout(600);
    const result=await (await fetch(api+'/api/forms/'+record.id+'/responses')).json();
    assert.equal(result.responses.filter(r=>!r.isPartial).length,1);console.log('PASS anonymous submission through public form');
    await page.goto(origin+'/results/'+record.id);await page.getByText('Question Summary',{exact:true}).waitFor();console.log('PASS results view');
    await page.locator('tbody tr').first().click();
    await page.getByLabel('Individual response details').waitFor();
    console.log('PASS individual response detail');

    const types=['short_text','long_text','multiple_choice','dropdown','email','number','yes_no','rating'];
    const values=['Hello','A longer answer','Alpha','Beta','example@example.com','42','Yes','4'];
    const questions=types.map((type,i)=>({id:'q'+i,type:type==='dropdown'?'multiple_choice':type,title:'Certification question '+i,
      required:true,variant:type==='dropdown'?'dropdown':undefined,options:type==='yes_no'?['Yes','No']:['multiple_choice','dropdown'].includes(type)?['Alpha','Beta']:[]}));
    const post=async(path,body)=>(await fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
    const full=await post('/api/forms',{title:'Question type fixture',questions});
    await post('/api/forms/'+full.id+'/publish',{});
    await page.goto(origin+'/f/'+full.slug);
    for(const [i,type] of types.entries()){
      await page.getByText(questions[i].title,{exact:true}).first().waitFor();
      if(type==='dropdown')await page.locator('select:visible').selectOption(values[i]);
      else if(type==='rating')await page.getByRole('button',{name:'Rate 4 out of 5',exact:true}).click();
      else if(type==='multiple_choice'||type==='yes_no')await page.getByRole('button',{name:new RegExp(values[i])}).first().click();
      else await page.locator('textarea:visible,input:visible').first().fill(values[i]);
      await page.getByRole('button',{name:i===7?'Submit':'OK',exact:true}).click();
    }
    await page.waitForTimeout(600);
    const fullResults=await (await fetch(api+'/api/forms/'+full.id+'/responses')).json();
    const answers=fullResults.responses.find(r=>!r.isPartial).answers;
    for(const [i,value] of values.entries())assert.equal(answers['q'+i],value);
    console.log('PASS eight public question controls and stored answers');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
