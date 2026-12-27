import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withBrowser} from './browser.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'output/review');await mkdir(out,{recursive:true});
const [width,height]=(process.env.ASSET_VIEWPORT || '1440x1000').split('x').map(Number);
await withBrowser(async({evaluate,screenshot,errors,sleep})=>{
  await evaluate("assetLab.setMode('sprite');assetLab.setCharacter('minh');assetLab.setAction('walk');assetLab.setDirection(1);assetLab.setPaused(false)");
  assert.ok(await evaluate('assetLab.waitForSprite()'));await sleep(100);
  const meta=await evaluate('assetLab.spriteStats()');assert.ok(meta.frame.w>=288);assert.ok(meta.targetFps===24);assert.ok(meta.frames>=21);assert.ok(meta.nativeUpscaleRatio<=1.01,'must not stretch a small frame');
  const performance=await evaluate(`new Promise(resolve=>{
    const samples=[],frames=new Set(),start=performance.now(),mainFrame=assetLab.state().mainRenderFrame;
    const tick=()=>{samples.push(assetLab.spriteStats().drawMs);frames.add(assetLab.state().spriteFrame);if(performance.now()-start<1500)return requestAnimationFrame(tick);
      samples.sort((a,b)=>a-b);resolve({frames:frames.size,p95:samples[Math.floor(samples.length*.95)],count:samples.length,mainBefore:mainFrame,mainAfter:assetLab.state().mainRenderFrame,decoded:assetLab.spriteStats().decodedPages});};requestAnimationFrame(tick);
  })`);
  assert.ok(performance.frames>=20,'walk needs more than eight distinct playback frames');assert.ok(performance.p95<12,'sprite drawing must fit the frame budget');assert.equal(performance.mainBefore,performance.mainAfter,'no background 3D rendering during sprite playback');assert.ok(performance.decoded<=2);
  await screenshot(join(out,'sprite-hd-'+width+'.png'));
  await evaluate("assetLab.setAction('idle')");assert.ok(await evaluate('assetLab.waitForSprite()'));
  const idle=await evaluate(`new Promise(resolve=>{const frames=new Set(),samples=[],start=performance.now();const tick=()=>{frames.add(assetLab.state().spriteFrame);samples.push(assetLab.spriteStats().drawMs);if(performance.now()-start<3500)return requestAnimationFrame(tick);samples.sort((a,b)=>a-b);resolve({frames:frames.size,p95:samples[Math.floor(samples.length*.95)],decoded:assetLab.spriteStats().decodedPages});};requestAnimationFrame(tick);})`);
  assert.ok(idle.frames>=70,'long clips should not freeze at page boundaries');assert.ok(idle.p95<12);assert.ok(idle.decoded<=2);
  // Rapid selection changes must discard the old build instead of showing another character/clip.
  await evaluate("assetLab.setDirection(2);assetLab.setAction('eat');assetLab.setCharacter('ha');assetLab.setDirection(0);assetLab.setAction('wave')");assert.ok(await evaluate('assetLab.waitForSprite()'));await sleep(80);
  const current=await evaluate('assetLab.spriteStats()');assert.equal(current.character,'ha');assert.equal(current.action,'wave');assert.equal(current.direction,'S');assert.ok(current.cacheEntries<=2);assert.ok(current.nativeUpscaleRatio<=1.01);
  await screenshot(join(out,'sprite-face-hd-'+width+'.png'));
  assert.deepEqual(errors,[]);const report={viewport:[width,height],metadata:meta,performance,idle,rapidChanges:true};await writeFile(join(out,'sprite-hd-audit-'+width+'.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
},{width,height,mobile:width<=650,dpr:Number(process.env.ASSET_DPR || 1)});
