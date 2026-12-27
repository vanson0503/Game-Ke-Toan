import * as THREE from '../vendor/three.module.js?v=c774f00b1bbea479';
import {box,ball,cylinder,rod,ring,curve,mesh,group,label} from './shapes.js?v=c774f00b1bbea479';
import {tetCatalog} from './tet-data.js?v=c774f00b1bbea479';

const red='#b83e34',vermilion='#d45b40',wine='#752f32',gold='#d6a64e',light='#f4d383',
  wood='#895739',jade='#47765a',leaf='#6f9764',cream='#f4dfb4',pink='#e98e9a',ink='#394e48';
const tau=Math.PI*2;
const base=(g,r=.32,c=wood)=>{cylinder(g,r*.9,r,.08,c,0,.04,0,24);cylinder(g,r*.88,r*.88,.025,gold,0,.085,0,24);};
const flower=(g,x,y,z,c,s=1)=>{
  for(let i=0;i<5;i++){const a=i*tau/5;
    const p=ball(g,.061*s,.036*s,.046*s,c,x+Math.cos(a)*.052*s,y+Math.sin(a)*.052*s,z);
    p.rotation.z=a;
  }
  ball(g,.027*s,.027*s,.025*s,light,x,y,z+.025*s);
};
const sprig=(g,a,b,c=jade)=>{rod(g,a,b,.014,wood);
  const m=ball(g,.085,.025,.035,c,...b);m.rotation.z=.65;
};
function tree(g,kind) {
  cylinder(g,.48,.36,.23,red,0,.13,0,24);cylinder(g,.50,.50,.045,gold,0,.25,0,24);
  cylinder(g,.44,.44,.025,wood,0,.275,0,24);
  curve(g,[[0,.28,0],[-.12,.75,0],[.08,1.18,.02],[.03,1.58,0]],.065,wood);
  for(let i=0;i<8;i++){
    const a=i*2.4,x=Math.cos(a)*(.36+(i%3)*.11),z=Math.sin(a)*(.32+(i%2)*.12),y=1.02+i*.13;
    curve(g,[[0,.62+i*.10,0],[x*.55,y-.19,z*.55],[x,y,z]],.024,wood);
    for(let j=0;j<3;j++){
      const xx=x+Math.cos(j*2.1)*.12,zz=z+Math.sin(j*2.1)*.12,yy=y+(j%2)*.10;
      if(kind==='kumquat_tree'){
        ball(g,.17,.13,.15,j%2?leaf:jade,xx,yy,zz);
        ball(g,.065,.074,.065,gold,xx+.07,yy-.09,zz+.08);
      }else{
        flower(g,xx,yy,zz,kind==='mai_tree'?'#f1bd37':pink,1.38);
        if(j===1)sprig(g,[xx,yy,zz],[xx+.11,yy+.08,zz],leaf);
      }
    }
  }
}
function vase(g,peach) {
  ball(g,.20,.25,.20,'#61928a',0,.25,0);cylinder(g,.09,.12,.15,jade,0,.48,0);
  ring(g,.09,.016,gold,0,.56,0).rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){const x=(i-2)*.14,y=.88+(i%3)*.18,z=Math.sin(i*2)*.15;
    curve(g,[[0,.50,0],[x*.5,.77,z],[x,y,z]],.014,wood);
    flower(g,x,y,z,peach?pink:'#f1bd37',1.05);flower(g,x-.055,y-.14,z,peach?pink:gold,.76);
  }
}
function lantern(g,x,y,z,hex=false) {
  if(hex){
    cylinder(g,.26,.26,.47,red,x,y,z,6);
    for(let i=0;i<6;i++){const a=i*tau/6;rod(g,[x+Math.sin(a)*.26,y-.23,z+Math.cos(a)*.26],
      [x+Math.sin(a)*.26,y+.23,z+Math.cos(a)*.26],.012,gold);}
  }else{
    ball(g,.28,.25,.28,vermilion,x,y,z);
    for(const dy of [-.15,0,.15]){
      const r=Math.sqrt(1-(dy/.25)**2)*.28;
      ring(g,r,.009,gold,x,y+dy,z).rotation.x=Math.PI/2;
    }
  }
  for(const dy of [-.23,.23])cylinder(g,.11,.11,.045,gold,x,y+dy,z,12);
  rod(g,[x,y-.25,z],[x,y-.43,z],.018,gold);
  for(let i=-1;i<=1;i++)rod(g,[x+i*.025,y-.38,z],[x+i*.032,y-.55,z],.008,red);
}
function plate(g,r=.32,y=.035,c=gold) {
  cylinder(g,r,r*.91,.045,c,0,y,0,32);
  ring(g,r*.94,.014,light,0,y+.022,0).rotation.x=Math.PI/2;
}
function gift(g,x,y,z,w=.3,h=.28,d=.3,c=red) {
  box(g,w,h,d,c,x,y+h/2,z);
  box(g,w+.012,.018,d+.012,gold,x,y+h+.007,z);
  box(g,.045,h+.025,d+.015,light,x,y+h/2,z);
  box(g,w+.016,.018,.04,light,x,y+h+.022,z);
  for(const s of [-1,1])curve(g,[[x,y+h+.03,z],[x+s*.10,y+h+.10,z-.025],[x+s*.08,y+h+.12,z+.03],[x,y+h+.03,z]],.012,gold);
}
function basket(g) {
  cylinder(g,.29,.22,.22,'#bc8450',0,.12,0,24);
  for(let i=0;i<4;i++)ring(g,.23+i*.017,.012,light,0,.04+i*.054,0).rotation.x=Math.PI/2;
  curve(g,[[-.26,.20,0],[-.22,.48,0],[0,.60,0],[.22,.48,0],[.26,.20,0]],.023,wood);
  for(let i=0;i<7;i++){const a=i*2.4;ball(g,.088,.08,.088,vermilion,Math.cos(a)*.15,.25+(i%2)*.05,Math.sin(a)*.15);}
}
function fan(g) {
  for(let i=0;i<13;i++){
    const a=-1.12+i*2.24/12,x=Math.sin(a)*.43,y=.12+Math.cos(a)*.43;
    rod(g,[0,.08,0],[x,y,0],.012,wood);
    const p=box(g,.105,.32,.025,i%2?red:vermilion,x*.69,.12+(y-.12)*.69,.012);
    p.rotation.z=-a;
  }
  flower(g,-.14,.43,.04,light,.9);flower(g,.02,.48,.04,light,.75);
  ball(g,.045,.045,.025,gold,0,.08,.02);
}
export function createTetProp(id) {
  const spec=tetCatalog.find(p=>p.id===id);if(!spec)throw Error('Unknown Tet asset '+id);
  const kind=id.slice('extra_tet_'.length),g=group(null,'Tet_'+kind);
  switch(kind) {
    case 'mai_tree':case 'peach_tree':case 'kumquat_tree':tree(g,kind);break;
    case 'mai_vase':case 'peach_vase':vase(g,kind==='peach_vase');break;
    case 'bonsai':
      box(g,.88,.12,.59,red,0,.07,0);box(g,.78,.025,.49,wood,0,.145,0);
      for(let i=0;i<3;i++){const m=mesh(g,new THREE.DodecahedronGeometry(1),['#889180','#b6a78d',ink][i],
        [-.25+i*.20,.25,0],[.14,.16+i*.04,.16]);m.rotation.y=i;}
      curve(g,[[.12,.18,0],[.20,.46,0],[.09,.68,0]],.042,wood);
      for(let i=0;i<6;i++){const a=i*2.4;ball(g,.17,.085,.14,i%2?leaf:jade,Math.cos(a)*.22,.67+(i%2)*.10,Math.sin(a)*.17);}break;
    case 'banh_chung':
      plate(g,.32);for(let i=0;i<2;i++){
        box(g,.40,.105,.40,jade,0,.12+i*.105,0);
        for(const x of [-.10,.10])box(g,.018,.012,.41,cream,x,.178+i*.105,0);
        for(const z of [-.10,.10])box(g,.41,.012,.018,cream,0,.18+i*.105,z);
      }break;
    case 'banh_tet':
      plate(g,.33);for(let i=0;i<2;i++){
        const x=(i-.5)*.30,m=cylinder(g,.13,.13,.58,jade,x,.18,0,20);m.rotation.x=Math.PI/2;
        for(const z of [-.18,.18])ring(g,.132,.012,cream,x,.18,z);
        const face=cylinder(g,.105,.105,.012,'#e5d095',x,.18,.295);face.rotation.x=Math.PI/2;
        const bean=cylinder(g,.048,.048,.014,'#b77b55',x,.18,.304);bean.rotation.x=Math.PI/2;
      }break;
    case 'jam_tray':
      cylinder(g,.34,.34,.055,wood,0,.03,0,32);cylinder(g,.30,.30,.025,cream,0,.065,0,32);
      for(let i=0;i<6;i++){const a=i*tau/6,x=Math.cos(a)*.19,z=Math.sin(a)*.19;
        for(let j=0;j<6;j++)box(g,.068,.046,.057,[gold,pink,leaf,vermilion,cream,red][i],
          x+(j%3-1)*.060,.11+Math.floor(j/3)*.035,z);}
      cylinder(g,.065,.065,.065,gold,0,.10,0,16);
      break;
    case 'jam_jars':
      for(let i=0;i<3;i++){const x=(i-1)*.27,c=[vermilion,gold,leaf][i];
        cylinder(g,.115,.115,.34,c,x,.19,0,20);cylinder(g,.125,.125,.055,gold,x,.38,0);
        box(g,.16,.13,.018,cream,x,.20,.115);}
      break;
    case 'watermelon':
      for(const x of [-.18,.18]){
        mesh(g,new THREE.SphereGeometry(.16,24,12,0,tau,Math.PI/2,Math.PI/2),jade,[x,.17,0],[1,.95,1]);
        cylinder(g,.16,.16,.025,leaf,x,.17,0,24);
        cylinder(g,.14,.14,.012,'#ed645c',x,.19,0,24);
        for(let j=0;j<7;j++){const a=j*tau/7;ball(g,.012,.009,.020,ink,x+Math.sin(a)*.083,.201,Math.cos(a)*.083);}
      }break;
    case 'tea_set':
      box(g,.76,.045,.53,wood,0,.025,0);ball(g,.17,.14,.16,jade,-.15,.19,0);
      cylinder(g,.11,.11,.035,gold,-.15,.30,0);ball(g,.038,.035,.038,jade,-.15,.34,0);
      rod(g,[-.26,.17,0],[-.37,.24,0],.035,jade);
      curve(g,[[-.02,.23,0],[.06,.25,0],[.06,.13,0],[-.02,.13,0]],.023,jade);
      for(const [x,z] of [[.17,-.13],[.18,.12],[-.12,.20]])cylinder(g,.065,.047,.09,cream,x,.09,z);
      break;
    case 'gift_basket':
      basket(g);gift(g,.08,.20,-.04,.22,.40,.20,red);break;
    case 'envelope_tree':
      base(g,.36);rod(g,[0,.1,0],[0,1.58,0],.035,wood);
      for(let i=0;i<9;i++){const a=i*2.4,x=Math.cos(a)*.32,z=Math.sin(a)*.24,y=.55+i*.115;
        rod(g,[0,y-.16,0],[x,y,z],.014,wood);box(g,.15,.23,.025,red,x,y-.11,z);
        ball(g,.027,.027,.012,gold,x,y-.09,z+.018);}
      break;
    case 'couplets':
      for(const x of [-.68,.68]){
        box(g,.28,1.90,.065,red,x,1.12,0);box(g,.32,.045,.08,gold,x,2.08,0);
        box(g,.32,.045,.08,gold,x,.17,0);
        for(let i=0;i<5;i++){box(g,.12,.024,.012,light,x,.42+i*.32,.04);
          box(g,.022,.16,.012,light,x+(i%2?.025:-.025),.42+i*.32,.04);}
      }break;
    case 'calligraphy':
      for(const x of [-.53,.53])for(const z of [-.27,.27])box(g,.065,.68,.065,wood,x,.34,z);
      box(g,1.30,.09,.71,wood,0,.70,0);box(g,.81,.012,.51,cream,-.10,.755,0);
      for(let i=0;i<4;i++)box(g,.035,.008,.20,ink,-.35+i*.14,.764,0);
      cylinder(g,.08,.08,.06,ink,.48,.78,-.17);rod(g,[.31,.77,.13],[.51,.82,.29],.013,wood);
      break;
    case 'scroll':
      box(g,.68,1.06,.035,cream,0,.66,0);
      for(const y of [.12,1.20]){const r=cylinder(g,.035,.035,.79,wood,0,y,0);r.rotation.z=Math.PI/2;}
      label(g,'Xuân',.55,.54,red,cream,0,.70,.025);break;
    case 'lantern_round':case 'lantern_hex':
      base(g,.26);rod(g,[-.31,.08,0],[-.31,1.61,0],.032,wood);
      rod(g,[-.31,1.60,0],[.08,1.60,0],.028,wood);
      rod(g,[0,1.60,0],[0,1.49,0],.012,gold);lantern(g,0,1.16,0,kind==='lantern_hex');break;
    case 'lantern_gate':
      for(const x of [-1.04,1.04]){
        cylinder(g,.20,.23,.12,wood,x,.06,0);box(g,.13,2.16,.15,red,x,1.13,0);
        box(g,.18,.08,.19,gold,x,.22,0);
      }
      box(g,2.4,.16,.35,red,0,2.20,0);box(g,2.5,.085,.47,gold,0,2.31,0);
      box(g,2.35,.09,.55,wine,0,2.40,0);
      for(const x of [-.75,0,.75]){rod(g,[x,2.15,0],[x,2.07,0],.012,gold);lantern(g,x,1.83,0,true);}break;
    case 'lion_head':
      base(g,.30);ball(g,.37,.32,.32,vermilion,0,.43,0);
      for(let i=0;i<12;i++){const a=i*tau/12;
        ball(g,.105,.10,.10,i%2?gold:red,Math.cos(a)*.32,.43+Math.sin(a)*.28,-.06);}
      for(const x of [-.19,.19]){
        ball(g,.16,.16,.10,cream,x,.51,.24);ball(g,.075,.075,.052,ink,x,.52,.32);
        curve(g,[[x-.12,.64,.26],[x,.70,.28],[x+.12,.64,.26]],.035,gold);
      }
      ball(g,.15,.085,.11,gold,0,.37,.30);box(g,.40,.095,.19,red,0,.25,.22);
      for(let i=0;i<5;i++)box(g,.055,.055,.025,cream,(i-2)*.07,.28,.32);
      for(let i=0;i<7;i++){const a=i*tau/7;ball(g,.09,.09,.09,gold,Math.cos(a)*.29,.43+Math.sin(a)*.27,-.10);}
      break;
    case 'ceremony_drum':
      for(const x of [-.40,.40])for(const z of [-.30,.30])box(g,.075,.52,.075,wood,x,.26,z);
      for(const z of [-.30,.30])box(g,.88,.065,.065,wood,0,.42,z);
      for(const x of [-.40,.40])box(g,.065,.065,.66,wood,x,.42,0);
      cylinder(g,.40,.40,.59,red,0,.78,0,32);
      for(const y of [.49,1.07])cylinder(g,.42,.42,.055,gold,0,y,0,32);
      cylinder(g,.39,.39,.035,cream,0,1.115,0,32);
      for(let i=0;i<16;i++){const a=i*tau/16;ball(g,.023,.023,.023,light,Math.cos(a)*.405,.57,Math.sin(a)*.405);}
      break;
    case 'flower_stand':
      for(const x of [-.48,.48])for(const z of [-.22,.22])box(g,.05,1.05,.05,wood,x,.53,z);
      box(g,1.20,.075,.57,gold,0,.92,0);
      for(const x of [-.36,0,.36]){
        cylinder(g,.12,.09,.18,red,x,1.05,0);
        for(let j=0;j<3;j++){const xx=x+(j-1)*.055,y=1.29+(j%2)*.22;rod(g,[x,1.12,0],[xx,y,0],.012,jade);flower(g,xx,y,0,light,.85);}
      }break;
    case 'wicker_basket':basket(g);break;
    case 'fan':fan(g);break;
    case 'backdrop':
      for(const x of [-1.06,1.06]){box(g,.42,.055,.60,wood,x,.03,0);box(g,.075,2.25,.075,gold,x,1.15,0);}
      box(g,2.18,1.82,.08,red,0,1.30,0);box(g,2.06,.035,.09,gold,0,2.18,.01);
      label(g,'Xuân An Khang',1.54,.44,light,red,0,1.48,.055);
      for(const x of [-.88,.88])for(let i=0;i<4;i++)flower(g,x,.67+i*.34,.06,light,.90);
      break;
    case 'cushions':
      for(const x of [-.21,.21]){box(g,.38,.13,.38,red,x,.075,0);
        const r=ring(g,.12,.009,gold,x,.145,0);r.rotation.x=Math.PI/2;
        ball(g,.035,.012,.035,light,x,.15,0);}
      break;
    case 'gift_boxes':
      gift(g,-.20,0,.06,.35,.37,.37,red);gift(g,.19,0,.06,.32,.26,.33,jade);
      gift(g,.06,.29,-.11,.28,.29,.27,vermilion);break;
    case 'orange_blossom':
      cylinder(g,.32,.24,.26,red,0,.14,0,24);cylinder(g,.33,.33,.035,gold,0,.27,0,24);
      for(let i=0;i<9;i++){const a=i*2.4,x=Math.cos(a)*.22,z=Math.sin(a)*.22,y=.56+(i%3)*.20;
        rod(g,[0,.27,0],[x,y,z],.012,jade);ball(g,.075,.14,.04,vermilion,x,y,z);
        sprig(g,[x,y-.15,z],[x+.07,y-.09,z],leaf);}
      break;
    case 'pennants':
      for(const x of [-1,1]){cylinder(g,.13,.16,.08,wood,x,.04,0);
        cylinder(g,.12,.12,.025,gold,x,.085,0);rod(g,[x,.07,0],[x,1.48,0],.024,wood);}
      curve(g,[[-1,1.46,0],[0,1.25,0],[1,1.46,0]],.012,gold);
      for(let i=0;i<7;i++){const x=(i-3)*.27,y=1.25+.16*Math.abs(x);
        const m=mesh(g,new THREE.ConeGeometry(.12,.24,3),i%2?red:gold,[x,y-.12,0]);m.rotation.z=Math.PI;}
      break;
    default:throw Error('Missing Tet model '+kind);
  }
  g.userData={assetId:id,category:'tet',original:true};return g;
}
