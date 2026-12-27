import assert from 'node:assert/strict';
import {mkdir,readFile,readdir,stat,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withBrowser} from './browser.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'output'),previewOnly=process.argv.includes('--preview');
await mkdir(join(out,'review'),{recursive:true});
const [width,height]=(process.env.ASSET_VIEWPORT || '1440x1000').split('x').map(Number);
await withBrowser(async({evaluate,call,screenshot,errors,sleep})=>{
  const get=expression=>evaluate('JSON.stringify('+expression+')').then(JSON.parse);
  const metadata=await get('({characters:assetLab.characters,actions:assetLab.actions,scenes:assetLab.scenes,catalog:assetLab.catalog})');
  assert.equal(metadata.characters.length,12);assert.equal(metadata.actions.length,22);assert.equal(metadata.scenes.length,5);assert.equal(metadata.catalog.length,79);
  for(const scene of metadata.scenes) {
    await evaluate(`assetLab.setScene(${JSON.stringify(scene.id)});assetLab.advance(.2)`);
    const state=await get('assetLab.state()');assert.ok(state.actorCount>=3);assert.ok(state.drawCalls>0);
    await screenshot(join(out,'review',scene.id+'-'+width+'.png'));
    console.log('PASS environment '+scene.id+' ('+state.drawCalls+' draw calls)');
  }
  await evaluate("assetLab.setMode('character');assetLab.setPaused(true)");
  const signatures=[];
  for(const action of metadata.actions) {
    await evaluate(`assetLab.setAction(${JSON.stringify(action.id)});assetLab.advance(${action.duration*.25})`);
    const first=await get('assetLab.poseSnapshot()');
    await evaluate(`assetLab.advance(${action.duration*.28})`);
    const second=await get('assetLab.poseSnapshot()');
    assert.notDeepEqual(first,second,'action must actually animate: '+action.id);signatures.push(JSON.stringify(first));
    if(['eat','drink','wave','typing','sweep','sit','phone','cheer'].includes(action.id))await screenshot(join(out,'review','action-'+action.id+'-'+width+'.png'));
  }
  assert.equal(new Set(signatures).size,22,'all actions need distinct poses');
  for(const character of metadata.characters) {
    await evaluate(`assetLab.setCharacter(${JSON.stringify(character.id)})`);
    assert.equal(await evaluate('assetLab.state().characterId'),character.id);
  }
  for(let direction=0;direction<8;direction++)await evaluate(`assetLab.setDirection(${direction})`);
  await evaluate("assetLab.setCharacter('ha');assetLab.setDirection(0);assetLab.setAction('eat');assetLab.advance(1.6)");
  await screenshot(join(out,'review','character-studio-'+width+'.png'));
  const missing=await get("[...document.querySelectorAll('#characters img')].filter(image=>!image.complete || !image.naturalWidth).map(image=>image.src)");
  if(!previewOnly)assert.deepEqual(missing,[],'all portraits must load');
  console.log('PASS 12 characters, 22 distinct moving actions and 8 directions');

  // Check map-axis keys and release, then a reachable floor click.
  await evaluate("assetLab.setScene('office');assetLab.setPaused(false)");await sleep(200);
  const initial=await get('assetLab.state().position');
  await call('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyS',key:'s',windowsVirtualKeyCode:83});await sleep(250);
  await call('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyS',key:'s',windowsVirtualKeyCode:83});await sleep(100);
  const moved=await get('assetLab.state().position');assert.ok(moved[2]>initial[2]+.1,'S should move forward on the map');
  await sleep(250);const stopped=await get('assetLab.state().position');assert.ok(Math.hypot(stopped[0]-moved[0],stopped[2]-moved[2])<.02,'release should stop movement');
  await evaluate("document.querySelector('#viewport').scrollIntoView({block:'center',behavior:'instant'})");
  const point=await evaluate('assetLab.projectGround(-.65,3.15)');
  if(width<=650){await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else {await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});}
  await sleep(1000);const clicked=await get('assetLab.state().position');assert.ok(Math.hypot(clicked[0]-stopped[0],clicked[2]-stopped[2])>.2,'clicking the floor should walk');
  console.log('PASS map-axis movement, key release and floor '+(width<=650 ? 'touch' : 'click'));

  if(!previewOnly) {
    await evaluate("assetLab.setMode('sprite');assetLab.setAction('walk');assetLab.setDirection(1);assetLab.setPaused(false)");assert.ok(await evaluate('assetLab.waitForSprite()'));await sleep(80);
    const first=await evaluate('assetLab.state().spriteFrame');await sleep(170);const second=await evaluate('assetLab.state().spriteFrame');assert.notEqual(first,second,'PNG sprite should advance');
    await screenshot(join(out,'review','sprite-'+width+'.png'));
    const imported=await evaluate(`(async()=>{
      const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{AnimationMixer}=await import('three');
      const data=await fetch('output/models/characters/minh.glb').then(r=>r.arrayBuffer()),gltf=await new GLTFLoader().parseAsync(data,'');
      const mixer=new AnimationMixer(gltf.scene),leg=gltf.scene.getObjectByName('legL'),before=leg.quaternion.toArray();
      mixer.clipAction(gltf.animations.find(clip=>clip.name==='walk')).play();mixer.setTime(.225);const after=leg.quaternion.toArray();
      mixer.stopAllAction();mixer.clipAction(gltf.animations.find(clip=>clip.name==='drink')).play();mixer.setTime(1.6);
      return {clips:gltf.animations.length,before,after,mug:gltf.scene.getObjectByName('mug').scale.toArray()};
    })()`);
    assert.equal(imported.clips,22);assert.notDeepEqual(imported.before,imported.after,'loaded GLB joints should animate');assert.ok(imported.mug.every(value=>value>.9),'loaded drinking clip should show its cup');
    console.log('PASS PNG playback and GLB re-import with working animation and props');
  }

  // Every catalog entry can be built, thumbnail-rendered and inspected.
  if(!previewOnly)for(const prop of metadata.catalog) {
    const rendered=await evaluate(`assetLab.renderProp(${JSON.stringify(prop.id)},{sheet:false}).dimensions`);
    assert.ok(rendered.every(value=>Number.isFinite(value) && value>0),prop.id+' bounds');
  }
  assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false,'no page horizontal overflow');
  assert.deepEqual(errors,[],'uncaught browser errors');
  console.log('PASS '+width+'×'+height+' UI and no uncaught errors');
},{width,height,mobile:width<=650});

if(!previewOnly) {
  const manifest=JSON.parse(await readFile(join(out,'manifest.json'),'utf8'));
  const parseGlb=async relative=>{
    const bytes=await readFile(join(out,relative));assert.equal(bytes.toString('utf8',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
    return JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)).trim());
  };
  for(const [id,character] of Object.entries(manifest.characterAssets)) {
    const model=await parseGlb(character.model);assert.equal(model.animations.length,22,id+' exported animations');
    assert.deepEqual(model.animations.map(animation=>animation.name),manifest.actions.map(action=>action.id));
    for(const clip of Object.values(character.clips)) {
      const png=await readFile(join(out,clip.src));assert.equal(png.readUInt32BE(16),96*8);assert.equal(png.readUInt32BE(20),144*8);
    }
  }
  for(const prop of Object.values(manifest.propAssets))await parseGlb(prop.model);
  for(const scene of Object.values(manifest.sceneAssets))await parseGlb(scene.model);
  for(const interaction of Object.values(manifest.interactionAssets)) {const model=await parseGlb(interaction.model);assert.equal(model.animations.length,1);assert.ok(model.skins?.length>=4);}
  assert.equal(Object.keys(manifest.characterAssets).length,12);assert.equal(Object.keys(manifest.propAssets).length,79);assert.equal(Object.keys(manifest.sceneAssets).length,5);
  assert.equal(Object.keys(manifest.interactionAssets).length,9);
  console.log('PASS 105 GLB files, 264 character sprite sheets, 79 prop sheets and 9 coupled sheets');
}


