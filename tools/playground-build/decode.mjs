import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder':MeshoptDecoder});
const document=await io.read(process.argv[2]);
const here=dirname(fileURLToPath(import.meta.url));
const basisDir=join(here,'node_modules/three/examples/jsm/libs/basis');
const wrapper=await readFile(join(basisDir,'basis_transcoder.js'),'utf8');
const module={exports:{}};
new Function('module','exports','require','__dirname','__filename',wrapper)(module,module.exports,createRequire(import.meta.url),basisDir,join(basisDir,'basis_transcoder.js'));
const basis=await module.exports({wasmBinary:await readFile(join(basisDir,'basis_transcoder.wasm'))});
basis.initializeBasis();
const texture=document.getRoot().listMaterials().find(m=>m.getBaseColorTexture())?.getBaseColorTexture();
if(texture?.getMimeType()==='image/ktx2') {
  const file=new basis.KTX2File(texture.getImage());
  if(!file.startTranscoding())throw Error('Cannot transcode texture');
  const width=file.getWidth(),height=file.getHeight(),format=13;
  const rgba=new Uint8Array(file.getImageTranscodedSizeInBytes(0,0,0,format));
  if(!file.transcodeImage(rgba,0,0,0,format,0,-1,-1))throw Error('Cannot decode texture');
  await writeFile(process.argv[3]+'.rgba',rgba);
  await writeFile(process.argv[3]+'.texture.json',JSON.stringify({width,height}));
  file.close();file.delete();
}
document.getRoot().listExtensionsUsed().find(e=>e.extensionName==='EXT_meshopt_compression')?.dispose();
await io.write(process.argv[3],document);
