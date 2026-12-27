import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withBrowser} from './browser.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'output/review');await mkdir(out,{recursive:true});
const [width,height]=(process.env.ASSET_VIEWPORT || '1440x1000').split('x').map(Number),report={profiles:[],viewport:[width,height]};
await withBrowser(async({evaluate,call,screenshot,errors,sleep})=>{
  const profiles=await evaluate('assetLab.interactions');assert.equal(profiles.length,9);
  await evaluate('assetLab.setPaused(true)');
  for(const profile of profiles) {
    await evaluate(`assetLab.setFurniture(${JSON.stringify(profile.id)})`);const frames=[];
    for(const advance of [0,.45,.55,.6,.7]) {
      await evaluate(`assetLab.advance(${advance})`);const state=await evaluate('assetLab.interactionState()');
      assert.equal(state.player.profile,profile.id);assert.ok(state.player.contactError<1e-5,profile.id+' contact');
      assert.ok(state.player.gripErrors.every(error=>error<.045),profile.id+' hand grip '+JSON.stringify(state.player.gripErrors));
      if(profile.id==='seesaw'){assert.equal(state.companions.length,1);assert.ok(state.companions[0].contactError<1e-5);assert.ok(state.companions[0].gripErrors.every(error=>error<.045));}
      frames.push(state.player.socket);
    }
    await screenshot(join(out,'interaction-'+profile.id+'-'+width+'.png'));
    if(['swings','seesaw'].includes(profile.id))assert.notDeepEqual(frames[0],frames[2],profile.id+' must move');
    if(profile.seats.length>1){const before=await evaluate('assetLab.interactionState().player.seat');await evaluate('assetLab.swapSeat();assetLab.advance(.15)');assert.notEqual(await evaluate('assetLab.interactionState().player.seat'),before);}
    await evaluate('assetLab.leaveFurniture()');assert.equal(await evaluate('assetLab.interactionState().player'),null,profile.id+' leave');
    await evaluate("document.querySelector('#use-furniture').click();assetLab.advance(.1)");assert.ok(await evaluate('assetLab.interactionState().player'),profile.id+' mount again');
    report.profiles.push({id:profile.id,frames:5,seatContact:true,grips:true,leaveAndRemount:true});console.log('PASS '+profile.id+' seat, grip, motion, swap, leave/remount');
  }
  await evaluate("assetLab.setScene('park');assetLab.advance(.4)");
  const park=await evaluate('assetLab.sceneInteractionState()');assert.ok(park.some(n=>n.profile==='swings'));assert.equal(park.filter(n=>n.profile==='seesaw').length,2);assert.ok(park.every(n=>n.contactError<1e-5));
  await screenshot(join(out,'park-v2-'+width+'.png'));
  for(const id of ['swings','seesaw']) {
    const glb=await evaluate(`assetLab.exportInteraction(${JSON.stringify(id)},'minh')`);await writeFile(join(out,'coupled-'+id+'.glb'),Buffer.from(glb,'base64'));
    const imported=await evaluate(`(async()=>{
      const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{AnimationMixer,Vector3}=await import('three');
      const data=await fetch('output/review/coupled-${id}.glb').then(r=>r.arrayBuffer()),gltf=await new GLTFLoader().parseAsync(data,''),mixer=new AnimationMixer(gltf.scene);mixer.clipAction(gltf.animations[0]).play();
      const errors=[],positions=[];let skin=null;gltf.scene.traverse(n=>{if(n.isSkinnedMesh && !skin)skin=n;});
      for(const time of [.15,.6,1.1,1.7,2.2]) {
        mixer.setTime(time);gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(n=>{if(n.isSkinnedMesh)n.skeleton.update();});
        const body=gltf.scene.getObjectByName('minh__body'),socket=gltf.scene.getObjectByName('seat_${id}_0'),contact=body.localToWorld(new Vector3(0,.53,0));
        errors.push(contact.distanceTo(socket.getWorldPosition(new Vector3())));positions.push(skin.getVertexPosition(40,new Vector3()).applyMatrix4(skin.matrixWorld).toArray());
      }
      return {errors,positions,skins:!!skin};
    })()`);
    assert.ok(imported.skins);assert.ok(imported.errors.every(error=>error<.0001),id+' exported seat contact');assert.ok(imported.positions.flat().every(Number.isFinite));assert.notDeepEqual(imported.positions[0],imported.positions[2],id+' exported skin motion');
  }
  assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth+1'),false);assert.deepEqual(errors,[]);
  console.log('PASS park NPCs use swings and seesaw, paired GLB export and '+width+'×'+height+' UI');
},{width,height,mobile:width<=650});
await writeFile(join(out,'interaction-audit-'+width+'.json'),JSON.stringify(report,null,2));
