import {mkdir,writeFile,copyFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withBrowser} from './browser.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'output');
const save=async(path,data)=>{await mkdir(dirname(path),{recursive:true});await writeFile(path,data);};
const savePng=(path,data)=>save(path,Buffer.from(data.split(',')[1],'base64'));
const quick=process.argv.includes('--quick');
await withBrowser(async({evaluate,screenshot})=>{
  const data=await evaluate('({characters:assetLab.characters,actions:assetLab.actions,scenes:assetLab.scenes,catalog:assetLab.catalog,render:assetLab.exportInfo(),palette:assetLab.palette,interactions:assetLab.interactions,spriteHD:assetLab.spriteSettings})');
  const manifest={name:'Kế toán chill · Jade & Honey',version:'0.3.0-demo',hairStyle:'V1',rig:'sculpted skinned v3',preferredSpriteIndex:'sprites-hd/index.json',status:'preview-awaiting-review',units:'metres',source:'../src',...data,characterAssets:{},propAssets:{},sceneAssets:{},interactionAssets:{}};
  console.log('Rendering '+data.characters.length+' characters, '+data.actions.length+' actions, '+data.catalog.length+' props and '+data.scenes.length+' environments.');
  for(const character of data.characters) {
    await savePng(join(out,'portraits',character.id+'.png'),await evaluate(`assetLab.renderPortrait(${JSON.stringify(character.id)})`));
    if(!quick) {
      await save(join(out,'models','characters',character.id+'.glb'),Buffer.from(await evaluate(`assetLab.exportCharacter(${JSON.stringify(character.id)})`),'base64'));
      const clips={};
      for(const action of data.actions) {
        const src='sprites/characters/'+character.id+'/'+action.id+'.png';
        await savePng(join(out,src),await evaluate(`assetLab.renderCharacterSheet(${JSON.stringify(character.id)},${JSON.stringify(action.id)})`));
        clips[action.id]={src,frames:8,fps:8/action.duration,duration:action.duration};
      }
      manifest.characterAssets[character.id]={model:'models/characters/'+character.id+'.glb',portrait:'portraits/'+character.id+'.png',frame:data.render.frame,anchor:data.render.anchor,rows:data.render.rows,clips};
    }
    console.log('Character '+character.id+' done');
  }
  for(const prop of data.catalog) {
    const result=await evaluate(`assetLab.renderProp(${JSON.stringify(prop.id)},{sheet:false})`);await savePng(join(out,'thumbnails',prop.id+'.png'),result.png);
    if(!quick) {
      const sheet=await evaluate(`assetLab.renderProp(${JSON.stringify(prop.id)})`);await savePng(join(out,'sprites','props',prop.id+'.png'),sheet.png);
      await save(join(out,'models','props',prop.id+'.glb'),Buffer.from(await evaluate(`assetLab.exportProp(${JSON.stringify(prop.id)})`),'base64'));
      manifest.propAssets[prop.id]={model:'models/props/'+prop.id+'.glb',src:'sprites/props/'+prop.id+'.png',thumbnail:'thumbnails/'+prop.id+'.png',frame:sheet.frame,anchor:sheet.anchor,views:[0,90,180,270],dimensions:sheet.dimensions};
    }
  }
  console.log('Props done');
  for(const profile of data.interactions) {
    await evaluate(`assetLab.setFurniture(${JSON.stringify(profile.id)});assetLab.advance(.5)`);await mkdir(join(out,'previews'),{recursive:true});await screenshot(join(out,'previews','interact-'+profile.id+'.png'));
    if(!quick) {
      await save(join(out,'models','interactions',profile.id+'.glb'),Buffer.from(await evaluate(`assetLab.exportInteraction(${JSON.stringify(profile.id)},'minh')`),'base64'));
      const sheet=await evaluate(`assetLab.renderInteractionSheet(${JSON.stringify(profile.id)},'minh')`);await savePng(join(out,'sprites','interactions',profile.id+'.png'),sheet.png);
      manifest.interactionAssets[profile.id]={model:'models/interactions/'+profile.id+'.glb',src:'sprites/interactions/'+profile.id+'.png',character:'minh',frame:sheet.frame,frames:sheet.frames,rows:sheet.rows,duration:sheet.duration,preview:'previews/interact-'+profile.id+'.png'};
    }
    console.log('Interaction '+profile.id+' done');
  }
  for(const scene of data.scenes) {
    await evaluate(`assetLab.setScene(${JSON.stringify(scene.id)})`);await evaluate('assetLab.advance(.1)');
    await mkdir(join(out,'previews'),{recursive:true});await screenshot(join(out,'previews',scene.id+'.png'));
    const layout=await evaluate(`assetLab.inspectScene(${JSON.stringify(scene.id)})`);
    await save(join(out,'layouts',scene.id+'.json'),JSON.stringify(layout,null,2));
    if(!quick)await save(join(out,'models','scenes',scene.id+'.glb'),Buffer.from(await evaluate(`assetLab.exportEnvironment(${JSON.stringify(scene.id)})`),'base64'));
    manifest.sceneAssets[scene.id]={model:'models/scenes/'+scene.id+'.glb',layout:'layouts/'+scene.id+'.json',preview:'previews/'+scene.id+'.png'};
    console.log('Scene '+scene.id+' done');
  }
  await evaluate("assetLab.setMode('character');assetLab.setAction('wave')");await evaluate('assetLab.advance(.3)');await screenshot(join(out,'previews','character-studio.png'));
  if(!quick)await save(join(out,'manifest.json'),JSON.stringify(manifest,null,2));
  console.log('Asset pack v3 / classic V1 hair saved to '+out+(quick ? ' (portraits/thumbnails preview only)' : ''));
});
