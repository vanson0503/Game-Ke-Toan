import * as THREE from '../vendor/three.module.js?v=c774f00b1bbea479';
import {box,ball,cylinder,rod,ring,curve,mesh,group,label} from './shapes.js?v=c774f00b1bbea479';
import {collectionCatalog} from './collection-data.js?v=c774f00b1bbea479';

export {collectionCatalog};
const wood='#ad7952', honey='#d5a96e', dark='#395a50', jade='#648d74', cream='#f1dfbd',
  metal='#9ca9a0', gold='#cba55d', red='#c16d52', ink='#40565b', blue='#76a4ad', paper='#f6ebd6';
const feet=(g,w,d,y=.08)=>{for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])cylinder(g,.035,.035,y,ink,x,y/2,z,10);};
const wheels=(g,w,d)=>{for(const x of [-w/2,w/2])for(const z of [-d/2,d/2]){
  const wheel=cylinder(g,.075,.075,.045,ink,x,.075,z,12);wheel.rotation.z=Math.PI/2;
}};
const tray=(g,w,d,y,c=wood)=>{box(g,w,.055,d,c,0,y,0);for(const z of [-d/2,d/2])box(g,w,.09,.025,c,0,y+.04,z);};
const binders=(g,w,d,y)=>{for(let i=0;i<5;i++){
  const x=-w*.38+i*w*.19,h=.23+(i%3)*.035;
  box(g,w*.14,h,d*.7,[jade,red,ink,cream,gold][i],x,y+h/2,0);
  box(g,w*.09,.035,.015,paper,x,y+h*.65,d*.36);
}};
const stand=(g,w,d,h,c=wood)=>{feet(g,w*.78,d*.78);for(const x of [-w*.4,w*.4])for(const z of [-d*.4,d*.4])
  box(g,.045,h,.045,c,x,h/2+.05,z);box(g,w,.07,d,c,0,h+.05,0);};
const leaf=(g,x,y,z,s,c=jade)=>{const m=ball(g,s*.42,s,s*.18,c,x,y,z);m.rotation.z=.65*Math.sin(x*9+z*5+1);m.rotation.y=x*5;};
const blossom=(g,x,y,z,c=red)=>{for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ball(g,.065,.045,.065,c,x+Math.cos(a)*.055,y,z+Math.sin(a)*.055);}
  ball(g,.034,.032,.034,gold,x,y+.025,z);};
function foliage(g,kind) {
  const basket=kind==='fern_basket',top=kind==='topiary',bamboo=kind==='bamboo_pot'||kind==='lucky_bamboo';
  cylinder(g,basket?.31:.24,.19,.30,basket?honey:red,0,.15,0);
  cylinder(g,.22,.22,.025,'#715d43',0,.31,0);
  if(bamboo) {
    for(let i=0;i<5;i++){
      const x=Math.sin(i*2.4)*.12,z=Math.cos(i*2.4)*.12,h=.62+i*.14;
      cylinder(g,.025,.031,h,jade,x,.32+h/2,z);
      for(let j=1;j<4;j++)cylinder(g,.033,.033,.016,gold,x,.32+h*j/4,z);
      leaf(g,x+.08,.32+h,z,.20);leaf(g,x-.06,.27+h,z,.17);
    }
  }else if(top) {
    rod(g,[0,.3,0],[0,1.34,0],.045,wood);
    for(let i=0;i<14;i++){const a=i*2.4;ball(g,.20,.20,.20,i%2?jade:dark,Math.sin(a)*.21,1.34+Math.cos(a*1.7)*.17,Math.cos(a)*.21);}
  }else for(let i=0;i<12;i++){
    const a=i*2.4,x=Math.cos(a)*(.10+i*.012),z=Math.sin(a)*(.10+i*.012),y=.48+(i%4)*.11;
    rod(g,[0,.31,0],[x,y,z],.009,jade);leaf(g,x,y,z,.18,i%2?jade:dark);
  }
}
function fruit(g,scale=1) {
  cylinder(g,.30*scale,.19*scale,.09*scale,gold,0,.05*scale,0,24);
  for(let i=0;i<7;i++){const a=i*2.4,x=Math.sin(a)*.16*scale,z=Math.cos(a)*.16*scale;
    ball(g,.09*scale,.10*scale,.09*scale,[red,gold,jade,'#d5a151'][i%4],x,.15*scale+(i===6?.09*scale:0),z);
  }
}
function cart(g,kind) {
  wheels(g,.85,.46);stand(g,1.0,.60,.68,wood);tray(g,.9,.52,.30,honey);
  rod(g,[-.53,.72,-.23],[-.65,.95,-.23],.025,metal);
  rod(g,[-.65,.95,-.23],[-.65,.95,.23],.025,metal);
  if(kind==='archive_cart'||kind==='books_trolley'){binders(g,.86,.45,.77);binders(g,.86,.45,.34);}
  else if(kind==='espresso_cart'){box(g,.52,.38,.38,ink,-.12,.94,0);box(g,.43,.05,.035,metal,-.12,.91,.20);
    for(const x of [.20,.36])cylinder(g,.06,.06,.12,cream,x,.84,.10);}
  else if(kind==='flower_cart'){for(const x of [-.31,0,.31]){cylinder(g,.11,.08,.16,red,x,.80,0);
    for(let i=0;i<3;i++){rod(g,[x,.85,0],[x+(i-1)*.06,1.10,0],.009,jade);blossom(g,x+(i-1)*.06,1.1,0);}}}
  else {cylinder(g,.14,.12,.35,blue,-.25,.49,0);box(g,.42,.24,.34,cream,.18,.49,0);
    rod(g,[.35,.76,0],[.46,1.15,0],.025,wood);}
}
function cabinet(g,kind) {
  const wide=kind==='trophy_case'||kind==='parcel_locker';
  const w=wide?1.24:.70,h=kind==='first_aid'?.76:1.45;
  feet(g,w*.8,.36);box(g,w,h,.46,dark,0,h/2+.08,0);
  if(kind==='trophy_case'){
    box(g,w-.10,h-.14,.025,ink,0,h/2+.08,-.23);
    for(const x of [-w/2,w/2])box(g,.055,h,.48,wood,x,h/2+.08,0);
    for(let r=0;r<3;r++){box(g,w-.10,.035,.40,honey,0,.24+r*.43,.10);
      for(const x of [-.34,0,.34]){cylinder(g,.065,.045,.12,gold,x,.34+r*.43,.28);ball(g,.06,.07,.06,gold,x,.43+r*.43,.28);}}
  }else if(kind==='parcel_locker'){
    for(let r=0;r<4;r++)for(let c=0;c<3;c++){const x=(c-1)*.38,y=.28+r*.34;
      box(g,.34,.30,.025,jade,x,y,.24);box(g,.065,.018,.028,gold,x+.09,y,.26);}
  }else {box(g,.62,.66,.035,cream,0,h/2+.08,.25);box(g,.07,.28,.025,red,0,h/2+.08,.275);
    box(g,.28,.07,.025,red,0,h/2+.08,.276);}
}
function table(g,w,d) {stand(g,w,d,.70,wood);box(g,w+.05,.055,d+.05,honey,0,.78,0);}
function board(g,w,d,y) {
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)box(g,w/8,.012,d/8,(r+c)%2?wood:cream,
    (c-3.5)*w/8,y,(r-3.5)*d/8);
}
export function createCollectionProp(id) {
  const spec=collectionCatalog.find(v=>v.id===id);if(!spec)throw Error('Unknown collection asset '+id);
  const kind=id.slice(6),g=group(null,'Collection_'+kind);
  switch(kind) {
    case 'archive_cart':case 'espresso_cart':case 'flower_cart':case 'books_trolley':case 'cleaning_cart':cart(g,kind);break;
    case 'trophy_case':case 'parcel_locker':case 'first_aid':cabinet(g,kind);break;
    case 'file_tower':
      feet(g,.48,.42);for(const x of [-.29,.29])box(g,.045,.8,.48,dark,x,.43,0);
      for(let i=0;i<4;i++){tray(g,.56,.48,.13+i*.20,honey);box(g,.38,.035,.32,paper,0,.19+i*.20,0);}break;
    case 'paper_shredder':
      feet(g,.45,.4);box(g,.55,.62,.45,ink,0,.37,0);box(g,.60,.13,.5,dark,0,.73,0);
      box(g,.43,.015,.025,ink,0,.802,0);box(g,.18,.21,.012,paper,0,.88,0);ball(g,.025,.012,.025,gold,.22,.805,.15);break;
    case 'projector':
      box(g,.51,.18,.40,cream,0,.10,0);{const lens=cylinder(g,.085,.085,.07,ink,.13,.11,.21);lens.rotation.x=Math.PI/2;
      const glass=cylinder(g,.055,.055,.075,blue,.13,.11,.22);glass.rotation.x=Math.PI/2;}
      for(let i=0;i<5;i++)box(g,.022,.012,.13,metal,-.18+i*.045,.195,-.04);break;
    case 'notice_board':
      for(const x of [-.55,.55]){feet(g,.1,.1);box(g,.055,1.55,.055,wood,x,.78,0);}
      box(g,1.48,1.02,.10,wood,0,1.30,0);box(g,1.36,.90,.025,'#ba955f',0,1.30,.06);
      for(let i=0;i<6;i++){const x=(i%3-1)*.40,y=1.55-Math.floor(i/3)*.42;
        box(g,.30,.33,.014,i%2?paper:cream,x,y,.08);ball(g,.021,.021,.014,red,x,y+.12,.095);}break;
    case 'tea_station':
      stand(g,1.1,.58,.65);cylinder(g,.15,.17,.25,jade,-.29,.91,0);
      curve(g,[[-.44,.92,0],[-.56,1.02,0],[-.55,.92,0]],.022,gold);
      for(const x of [.04,.27,.47]){cylinder(g,.07,.05,.10,cream,x,.87,.08);ring(g,.06,.012,gold,x,.93,.08).rotation.x=Math.PI/2;}break;
    case 'fruit_bowl':case 'mandarin_tray':fruit(g,kind==='mandarin_tray'?1.15:1);break;
    case 'snack_rack':
      feet(g,.68,.4);for(const x of [-.39,.39])box(g,.04,1.43,.43,wood,x,.74,0);
      for(let r=0;r<4;r++){tray(g,.8,.46,.17+r*.34,honey);for(let c=0;c<4;c++)
        box(g,.14,.22,.12,[red,gold,jade,cream][(r+c)%4],(c-1.5)*.18,.31+r*.34,0);}break;
    case 'water_kettle':
      cylinder(g,.17,.18,.04,ink,0,.02,0);ball(g,.15,.17,.15,cream,0,.20,0);
      cylinder(g,.11,.11,.035,gold,0,.34,0);curve(g,[[.12,.28,0],[.25,.28,0],[.24,.14,0],[.13,.13,0]],.027,dark);
      rod(g,[-.10,.19,0],[-.24,.29,0],.042,cream);break;
    case 'bento':
      box(g,.46,.13,.34,wood,0,.065,0);box(g,.42,.025,.30,cream,0,.14,0);
      for(let i=0;i<3;i++)ball(g,.055,.035,.07,[red,jade,gold][i],(i-1)*.13,.16,0);break;
    case 'bamboo_pot':case 'fern_basket':case 'topiary':case 'lucky_bamboo':foliage(g,kind);break;
    case 'orchid_stand':
      stand(g,1,.46,1.02);for(const x of [-.32,0,.32]){
        cylinder(g,.11,.075,.14,cream,x,1.17,0);rod(g,[x,1.2,0],[x+.05,1.58,0],.012,jade);
        leaf(g,x,1.30,0,.13);blossom(g,x+.05,1.59,0,'#d99eb6');}break;
    case 'succulent_tray':
      tray(g,.86,.46,.06,wood);for(let i=0;i<6;i++){const x=(i%3-1)*.26,z=(Math.floor(i/3)-.5)*.22;
        for(let j=0;j<5;j++){const a=j*1.256;leaf(g,x+Math.cos(a)*.045,.21,z+Math.sin(a)*.045,.11,j%2?jade:blue);}}break;
    case 'garden_arch':
      for(const x of [-.93,.93])for(const z of [-.24,.24])box(g,.08,1.8,.08,wood,x,.9,z);
      for(const z of [-.24,.24])curve(g,[[-.93,1.65,z],[-.65,2.1,z],[0,2.30,z],[.65,2.1,z],[.93,1.65,z]],.052,wood);
      for(let i=0;i<24;i++){const a=i/23*Math.PI,x=.95*Math.cos(a),y=1.65+.65*Math.sin(a);
        leaf(g,x,y,0,.16);if(i%2===0)blossom(g,x,y+.05,.12,'#df9b9c');}break;
    case 'bird_bath':
      cylinder(g,.24,.31,.10,metal,0,.05,0);cylinder(g,.085,.14,.71,cream,0,.42,0);
      cylinder(g,.40,.23,.14,cream,0,.82,0,24);cylinder(g,.34,.34,.014,blue,0,.90,0,24);
      ball(g,.10,.09,.15,gold,.28,.98,0);break;
    case 'garden_bridge':
      for(let i=0;i<11;i++){const x=(i-5)*.19,y=.16+.22*(1-(x/.95)**2);
        box(g,.18,.07,1.02,honey,x,y,0);}
      for(const z of [-.48,.48]){curve(g,[[-1,.53,z],[0,.94,z],[1,.53,z]],.035,wood);
        for(const x of [-.9,0,.9])rod(g,[x,.18,z],[x,x===0?.91:.56,z],.025,wood);}break;
    case 'rock_garden':
      cylinder(g,.69,.72,.09,metal,0,.045,0,24);
      for(let i=0;i<7;i++){const a=i*2.4;const m=mesh(g,new THREE.DodecahedronGeometry(1),[metal,cream,ink][i%3],
        [Math.sin(a)*.37,.19+(i%3)*.08,Math.cos(a)*.32],[.22,.18+(i%3)*.11,.23]);m.rotation.y=a;}break;
    case 'garden_sign':
      cylinder(g,.035,.045,1.12,wood,0,.56,0);box(g,.76,.32,.065,dark,0,1.16,0);
      label(g,'LỐI DẠO',.68,.23,paper,dark,0,1.16,.04);break;
    case 'wood_deck':
      feet(g,1.55,1.1);for(let i=0;i<10;i++)box(g,.17,.10,1.30,i%2?honey:wood,(i-4.5)*.18,.15,0);break;
    case 'paper_lantern':
      for(const x of [-.52,.52]){cylinder(g,.11,.13,.06,wood,x,.03,0);rod(g,[x,.06,0],[x,1.68,0],.025,wood);}
      for(const x of [-.34,0,.34]){const y=1.10+(.34-Math.abs(x))*.6;
        rod(g,[x,y+.23,0],[x,1.65,0],.012,dark);ball(g,.16,.22,.16,red,x,y,0);
        cylinder(g,.075,.075,.04,gold,x,y+.20,0);rod(g,[x,y-.20,0],[x,y-.36,0],.014,gold);}
      box(g,.84,.04,.05,wood,0,1.66,0);break;
    case 'peach_vase':
      ball(g,.22,.29,.22,blue,0,.30,0);cylinder(g,.11,.12,.20,blue,0,.52,0);
      for(let i=0;i<7;i++){const a=i*2.4,x=Math.sin(a)*.27,z=Math.cos(a)*.25,y=1.1+(i%3)*.20;
        rod(g,[0,.55,0],[x,y,z],.018,wood);blossom(g,x,y,z,'#dfa2a6');}break;
    case 'festival_drum':
      feet(g,.5,.4,.20);cylinder(g,.31,.31,.46,red,0,.44,0,24);
      for(const y of [.21,.67])cylinder(g,.33,.33,.05,gold,0,y,0,24);
      cylinder(g,.30,.30,.025,cream,0,.705,0,24);break;
    case 'red_envelopes':
      tray(g,.53,.39,.035,gold);for(let i=0;i<3;i++)box(g,.17,.018,.27,red,(i-1)*.15,.085,0);break;
    case 'arcade':
      box(g,.68,.72,.56,dark,0,.36,0);box(g,.70,.74,.49,jade,0,1.04,-.03);
      box(g,.57,.40,.025,ink,0,1.13,.225);box(g,.48,.31,.012,blue,0,1.14,.244);
      box(g,.75,.17,.58,red,0,1.52,0);box(g,.72,.09,.29,honey,0,.79,.24);
      rod(g,[-.20,.83,.24],[-.20,.99,.24],.018,metal);ball(g,.05,.05,.05,red,-.20,1,.24);
      for(let i=0;i<3;i++)cylinder(g,.035,.035,.025,gold,i*.10,.85,.27);break;
    case 'chess_table':
      table(g,1,.99);board(g,.72,.72,.82);for(let i=0;i<8;i++){
        const x=(i-3.5)*.09;for(const z of [-.31,.31])cylinder(g,.025,.035,.095,z<0?ink:paper,x,.88,z,10);
      }break;
    case 'record_player':
      box(g,.62,.12,.45,wood,0,.06,0);cylinder(g,.17,.17,.015,ink,-.08,.13,0,32);
      cylinder(g,.045,.045,.019,red,-.08,.14,0);rod(g,[.23,.16,-.15],[.05,.17,.03],.015,metal);break;
    case 'table_football':
      stand(g,1.35,.78,.68);box(g,1.36,.18,.80,red,0,.79,0);box(g,1.19,.02,.64,jade,0,.89,0);
      for(let i=0;i<5;i++){const x=(i-2)*.24;rod(g,[x,.93,-.57],[x,.93,.57],.018,metal);
        for(const z of [-.20,.20])box(g,.055,.15,.065,i%2?cream:ink,x,.94,z);}break;
    case 'puzzle_table':
      table(g,1.10,.80);for(let r=0;r<4;r++)for(let c=0;c<5;c++)box(g,.15,.015,.14,[jade,gold,red,blue][(r+c)%4],
        (c-2)*.16,.82,(r-1.5)*.15);break;
    case 'recycling':
      for(let i=0;i<3;i++){const x=(i-1)*.40,c=[jade,blue,red][i];box(g,.36,.70,.46,c,x,.35,0);
        box(g,.39,.08,.49,ink,x,.73,0);box(g,.21,.018,.08,cream,x,.78,0);}break;
    case 'umbrella_rack':
      cylinder(g,.26,.24,.10,ink,0,.05,0);ring(g,.24,.024,gold,0,.48,0).rotation.x=Math.PI/2;
      for(let i=0;i<4;i++){const x=Math.sin(i*1.57)*.12,z=Math.cos(i*1.57)*.12;
        rod(g,[x,.09,z],[x,.78,z],.018,wood);curve(g,[[x,.78,z],[x+.05,.87,z],[x+.10,.79,z]],.018,wood);}break;
    case 'supply_crates':
      for(let i=0;i<3;i++){const x=i===2?0:(i-.5)*.43,y=i===2?.57:.23;
        box(g,.42,.42,.53,wood,x,y,0);for(const z of [-.27,.27])for(const h of [-.14,.14])box(g,.43,.045,.025,honey,x,y+h,z);
      }break;
    case 'wall_clock':
      {const face=cylinder(g,.28,.28,.055,wood,0,.33,0,32);face.rotation.x=Math.PI/2;
      const dial=cylinder(g,.24,.24,.06,paper,0,.33,.02,32);dial.rotation.x=Math.PI/2;
      rod(g,[0,.33,.06],[0,.48,.06],.012,ink);rod(g,[0,.33,.06],[.12,.28,.06],.012,ink);
      for(let i=0;i<12;i++){const a=i*Math.PI/6;ball(g,.012,.012,.01,gold,Math.sin(a)*.20,.33+Math.cos(a)*.20,.06);}}break;
    case 'floor_lamp':
      cylinder(g,.25,.27,.065,wood,0,.035,0);cylinder(g,.025,.035,1.35,gold,0,.72,0);
      cylinder(g,.19,.28,.36,cream,0,1.49,0,24);cylinder(g,.20,.20,.025,gold,0,1.67,0);break;
    case 'globe_stand':
      cylinder(g,.26,.28,.10,wood,0,.05,0);cylinder(g,.04,.05,.36,gold,0,.25,0);
      ball(g,.27,.27,.27,blue,0,.72,0);for(let i=0;i<9;i++){const a=i*2.4;
        ball(g,.085,.07,.07,jade,Math.sin(a)*.22,.72+Math.cos(i*1.7)*.15,Math.cos(a)*.22);}
      {const r=ring(g,.31,.018,gold,0,.72,0);r.rotation.z=.3;}break;
    case 'vase_set':
      for(let i=0;i<3;i++){const x=(i-1)*.26,h=.25+(i%2)*.18,c=[blue,red,jade][i];
        ball(g,.12,h/2,.12,c,x,h/2,0);cylinder(g,.055,.065,.12,c,x,h,0);}break;
    case 'award':
      box(g,.34,.11,.34,wood,0,.055,0);cylinder(g,.045,.075,.22,gold,0,.21,0);
      cylinder(g,.16,.08,.25,gold,0,.42,0);for(const x of [-1,1])curve(g,[[x*.13,.52,0],[x*.24,.49,0],[x*.19,.35,0],[x*.09,.34,0]],.018,gold);break;
    case 'gallery':
      for(const x of [-.31,.31]){rod(g,[x,.04,.28],[x,1.53,-.05],.032,wood);rod(g,[x,.04,-.28],[x,1.53,-.05],.032,wood);}
      box(g,.80,.91,.075,wood,0,1.13,0);box(g,.69,.80,.015,cream,0,1.13,.045);
      box(g,.50,.14,.02,blue,0,1.10,.06);ball(g,.10,.10,.02,gold,.15,1.38,.06);break;
    default:throw Error('Missing collection model '+kind);
  }
  g.userData={assetId:id,category:spec.category,original:true};return g;
}
