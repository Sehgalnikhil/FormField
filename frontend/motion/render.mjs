// Run from any directory with Chrome and ffmpeg installed: node motion/render.mjs [scene ...]
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
const scenes = process.argv.slice(2);
if(!scenes.length) scenes.push('forms','growth','research','feature-forms','feature-growth','feature-research','closing');
const browser = await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
async function render(scene) {
  const width = scene.startsWith('feature') ? 840 : 1200;
  const height = scene === 'closing' ? 600 : 560;
  const page = await browser.newPage({viewport:{width,height}});
  page.on('pageerror', e=>console.error(scene,e));
  await page.goto(new URL('./stage.html?scene='+scene, import.meta.url).href);
  await page.waitForFunction(()=>window.drawFrame);
  const duration = await page.evaluate(()=>window.sceneDuration);
  const output = fileURLToPath(new URL('../public/showcase/'+scene,import.meta.url));
  const encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','25','-i','-','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',output+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const finished=once(encoder,'close');
  const posterTime={forms:8.45,growth:13,research:20.78}[scene] ?? .12;
  await page.evaluate(t=>window.drawFrame(t),posterTime);
  await writeFile(output+'.jpg',await page.screenshot({type:'jpeg',quality:88}));
  const cdp = await page.context().newCDPSession(page);
  for(let i=0;i<Math.round(duration*25);i++){
    await page.evaluate(t=>window.drawFrame(t),i/25);
    const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true});
    if(!encoder.stdin.write(Buffer.from(data,'base64'))) await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  const [code]=await finished;if(code) throw Error('Encoder exited with '+code);
  await page.close();
  console.log(scene,duration+'s');
}
try {
  while(scenes.length) await Promise.all(scenes.splice(0,3).map(render));
} finally {await browser.close();}
