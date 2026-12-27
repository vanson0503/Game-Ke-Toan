import assert from 'node:assert/strict';
import {withBrowser} from './browser.mjs';
await withBrowser(async({evaluate,wait,errors})=>{
  await evaluate(`assetLab.setMode('prop');document.getElementById('prop-category').value='tet';
    document.getElementById('prop-category').dispatchEvent(new Event('change'))`);
  await wait("document.querySelectorAll('#props button[data-prop^=extra_tet_]').length===30",'Tết gallery');
  await evaluate("document.querySelector('#props button[data-prop=extra_tet_mai_tree]').click()");
  await wait("document.getElementById('stage-title').textContent==='Cây mai vàng đại sảnh'",'Tết model');
  assert.deepEqual(errors,[]);console.log('Tết gallery: 30 models verified.');
});
