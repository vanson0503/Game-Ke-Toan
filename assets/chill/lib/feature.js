import * as THREE from '../vendor/three.module.js?v=c774f00b1bbea479';
import {ball,box,cylinder,curve,group,label,material,mesh,ring,rod} from './shapes.js?v=c774f00b1bbea479';
import {featureCatalog} from './feature-data.js?v=c774f00b1bbea479';

const D={wood:'#a87854',light:'#d1a979',jade:'#527e69',dark:'#354d47',cream:'#f3e8d4',gold:'#d5ae66',red:'#c76d57',leaf:'#638d59',water:'#80b8b6',metal:'#9da89d',paper:'#fff5e3'};
const R={wood:'#b78986',light:'#e3b5b4',jade:'#bb8e9c',dark:'#755968',cream:'#f8e6e4',gold:'#ddb87c',red:'#df8e9d',leaf:'#73956b',water:'#a7c6c4',metal:'#c4aeb2',paper:'#fff3ee'};
const legs=(g,w,d,h,c)=>{for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])box(g,.055,h,.055,c,x,h/2,z);};
const wheels=(g,w,d,c)=>{for(const x of [-w/2,w/2])for(const z of [-d/2,d/2]){const n=cylinder(g,.085,.085,.04,c,x,.085,z);n.rotation.z=Math.PI/2;}};
const flower=(g,x,y,z,c)=>{for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ball(g,.051,.023,.049,c,x+Math.cos(a)*.055,y,z+Math.sin(a)*.055);}ball(g,.025,.025,.025,D.gold,x,y+.02,z);};
const leaf=(g,x,y,z,c,s=.13)=>{const n=ball(g,s*.52,s,s*.24,c,x,y,z);n.rotation.z=.5;};
const plant=(g,x,y,z,C,size=1)=>{cylinder(g,.14*size,.10*size,.20*size,C.wood,x,y+.10*size,z);for(let i=0;i<6;i++){const a=i*2.4,px=x+Math.cos(a)*.14*size,pz=z+Math.sin(a)*.14*size;rod(g,[x,y+.19*size,z],[px,y+.44*size,pz],.01*size,C.leaf);leaf(g,px,y+.43*size,pz,C.leaf,.13*size);}};
const books=(g,x,y,z,C,n=5)=>{for(let i=0;i<n;i++){const h=.20+(i%3)*.035;box(g,.09,h,.17,[C.red,C.jade,C.cream,C.gold][i%4],x+i*.105,y+h/2,z);box(g,.055,.018,.014,C.paper,x+i*.105,y+h*.64,z+.09);}};
const crate=(g,w,h,d,C,x=0,y=0,z=0)=>{box(g,w,h,d,C.wood,x,y+h/2,z);for(const sx of [-1,1])box(g,.025,h,.025,C.light,x+sx*w*.42,y+h/2,z+d*.51);};
const pipe=(g,a,b,C,r=.025)=>rod(g,a,b,r,C.metal);
const stone=(g,x,y,z,size,C)=>{const n=mesh(g,new THREE.DodecahedronGeometry(1),C,[x,y,z],[size,size*.75,size*.8]);n.rotation.y=x*4+z;};

export function createFeatureProp(id) {
  const spec=featureCatalog.find(item=>item.id===id);
  if(!spec)throw Error('Unknown feature asset '+id);
  const g=group(null,'Feature_'+spec.key),C=spec.pink?R:D;
  switch(spec.key) {
    case 'payroll_vault':
      legs(g,.65,.49,.12,C.dark);box(g,.84,1.36,.62,C.dark,0,.81,0);box(g,.75,1.24,.045,C.jade,0,.81,.335);
      cylinder(g,.21,.21,.05,C.gold,0,.83,.37).rotation.x=Math.PI/2;
      for(let j=0;j<8;j++){const a=j*Math.PI/4;rod(g,[0,.83,.39],[Math.cos(a)*.17,.83+Math.sin(a)*.17,.39],.013,C.cream);}
      box(g,.15,.045,.07,C.gold,.24,1.27,.38);box(g,.60,.07,.65,C.wood,0,1.50,0);break;
    case 'accounting_abacus':
      for(const x of [-.30,.30])box(g,.035,.41,.035,C.wood,x,.23,0);for(const z of [-.13,.13])box(g,.64,.035,.035,C.wood,0,z<0?.03:.43,z);
      for(let i=0;i<5;i++){const x=(i-2)*.12;rod(g,[x,.08,-.12],[x,.40,.12],.011,C.metal);for(let j=0;j<4;j++)ball(g,.042,.026,.036,[C.gold,C.jade,C.red][(i+j)%3],x,.13+j*.075,-.055+j*.035);}break;
    case 'cheque_printer':
      box(g,.72,.40,.54,C.dark,0,.25,0);box(g,.66,.19,.46,C.jade,0,.55,-.04);box(g,.48,.034,.38,C.cream,0,.67,-.04);
      box(g,.37,.018,.24,C.paper,0,.11,.31);for(let i=0;i<3;i++)box(g,.30,.006,.01,C.jade,0,.13,.34+i*.04);
      for(let i=0;i<4;i++)box(g,.055,.018,.018,C.gold,-.23+i*.10,.55,.24);break;
    case 'ledger_board':
      box(g,1.36,1.05,.075,C.wood,0,.55,0);box(g,1.22,.91,.012,C.cream,0,.55,.045);
      for(let i=0;i<4;i++)box(g,.014,.80,.014,C.metal,-.43+i*.29,.55,.06);
      for(let i=0;i<6;i++)box(g,1.15,.009,.014,C.metal,0,.22+i*.13,.061);
      for(let i=0;i<12;i++)box(g,.15,.035,.015,[C.red,C.jade,C.gold][i%3],-.43+(i%4)*.29,.27+Math.floor(i/4)*.26,.07);break;
    case 'award_podium':
      box(g,1.06,.52,.70,C.wood,0,.26,0);box(g,.89,.08,.59,C.gold,0,.58,0);
      cylinder(g,.19,.23,.38,C.gold,0,.82,0);ball(g,.14,.14,.14,C.gold,0,1.08,0);
      for(const s of [-1,1]){const ribbon=box(g,.10,.27,.03,C.red,s*.13,.75,.01);ribbon.rotation.z=s*.25;}
      label(g,'KPI',.55,.19,C.paper,C.jade,0,.33,.37);break;
    case 'reception_bell':
      cylinder(g,.15,.15,.045,C.dark,0,.025,0);ball(g,.135,.10,.135,C.gold,0,.10,0);cylinder(g,.045,.045,.025,C.red,0,.20,0);break;
    case 'stamp_kit':
      box(g,.50,.06,.35,C.wood,0,.03,0);box(g,.20,.06,.21,C.dark,-.12,.10,0);
      for(const x of [.08,.22]){cylinder(g,.045,.05,.18,C.wood,x,.17,0);ball(g,.07,.05,.07,C.red,x,.29,0);box(g,.12,.03,.12,C.metal,x,.07,0);}break;
    case 'invoice_scanner':
      box(g,.66,.13,.47,C.dark,0,.08,0);box(g,.55,.012,.33,C.water,0,.16,-.03);
      box(g,.58,.20,.07,C.jade,0,.28,-.23);box(g,.49,.015,.34,C.paper,0,.18,.06);
      for(let i=0;i<5;i++)box(g,.35,.005,.007,C.metal,0,.19,-.02+i*.05);break;
    case 'server_rack':
      legs(g,.72,.55,.11,C.dark);box(g,.84,1.67,.65,C.dark,0,.95,0);
      for(let i=0;i<6;i++){const y=.26+i*.25;box(g,.70,.18,.02,C.jade,0,y,.34);for(let j=0;j<4;j++)ball(g,.014,.014,.012,j%2?C.red:C.gold,-.24+j*.05,y,.36);box(g,.20,.012,.015,C.metal,.20,y,.36);}
      box(g,.74,.04,.68,C.gold,0,1.78,0);break;
    case 'mail_sorter':
      legs(g,.96,.35,.12,C.dark);box(g,1.12,1.32,.44,C.wood,0,.78,0);
      for(let r=0;r<4;r++)for(let c=0;c<5;c++){const x=(c-2)*.20,y=.27+r*.28;box(g,.18,.24,.02,C.cream,x,y,.23);box(g,.13,.08,.012,[C.jade,C.red,C.gold][(r+c)%3],x,y+.06,.25);}
      box(g,1.12,.055,.47,C.dark,0,1.46,0);break;
    case 'rolling_ladder':
      for(const x of [-.28,.28])rod(g,[x,.07,.25],[x,1.77,-.20],.035,C.wood);
      for(let i=0;i<6;i++)box(g,.60,.055,.14,C.light,0,.27+i*.26,.16-i*.06);
      for(const x of [-.27,.27]){const n=cylinder(g,.065,.065,.04,C.dark,x,.08,.27);n.rotation.z=Math.PI/2;}
      pipe(g,[-.30,1.80,-.22],[.30,1.80,-.22],C,.025);break;
    case 'time_clock':
      box(g,.40,.69,.16,C.dark,0,.37,0);box(g,.32,.24,.012,C.water,0,.50,.09);
      for(let i=0;i<9;i++)box(g,.055,.025,.013,C.gold,(i%3-1)*.09,.30-Math.floor(i/3)*.065,.095);
      ball(g,.035,.035,.012,C.red,0,.11,.10);break;
    case 'noodle_station':
      crate(g,1.30,.75,.66,C);box(g,1.38,.065,.72,C.cream,0,.80,0);box(g,1.30,.11,.10,C.red,0,1.28,-.29);
      for(const x of [-.42,0,.42]){cylinder(g,.14,.12,.13,C.cream,x,.91,0);ball(g,.09,.05,.09,C.gold,x,1.01,0);}
      for(const x of [-.47,.47])rod(g,[x,.81,-.30],[x,1.29,-.30],.025,C.wood);label(g,'MÌ NÓNG',.82,.16,C.paper,C.red,0,1.26,-.23);break;
    case 'rice_cooker':
      cylinder(g,.19,.21,.31,C.cream,0,.17,0,24);cylinder(g,.20,.20,.04,C.metal,0,.35,0,24);
      box(g,.17,.04,.07,C.dark,0,.39,0);box(g,.15,.07,.02,C.jade,0,.21,.21);ball(g,.022,.022,.014,C.red,.05,.21,.225);break;
    case 'hotpot_set':
      cylinder(g,.29,.29,.06,C.dark,0,.03,0,24);cylinder(g,.27,.24,.23,C.metal,0,.19,0,24);
      cylinder(g,.23,.23,.016,C.red,0,.32,0,24);for(let i=0;i<7;i++){const a=i*2.4;ball(g,.045,.035,.045,[C.cream,C.leaf,C.gold][i%3],Math.cos(a)*.16,.34,Math.sin(a)*.16);}
      for(const x of [-.30,.30])ring(g,.065,.012,C.dark,x,.22,0).rotation.z=Math.PI/2;break;
    case 'bread_oven':
      box(g,.68,.55,.54,C.cream,0,.28,0);box(g,.52,.32,.02,C.dark,0,.30,.29);box(g,.45,.25,.012,C.gold,0,.30,.31);
      for(let i=0;i<3;i++)ball(g,.09,.07,.14,C.light,-.17+i*.17,.25,.34);
      box(g,.48,.035,.025,C.metal,0,.51,.30);for(let i=0;i<3;i++)ball(g,.025,.025,.02,C.red,-.17+i*.17,.54,.28);break;
    case 'smoothie_blender':
      box(g,.27,.19,.29,C.dark,0,.10,0);box(g,.23,.04,.23,C.metal,0,.22,0);
      cylinder(g,.14,.10,.32,C.water,0,.41,0);cylinder(g,.13,.13,.035,C.cream,0,.59,0);
      curve(g,[[.13,.30,0],[.22,.32,0],[.22,.48,0],[.12,.51,0]],.018,C.dark);ball(g,.035,.035,.025,C.red,0,.12,.16);break;
    case 'bubble_tea_cart':
      wheels(g,.96,.54,C.dark);legs(g,1.02,.54,.79,C.wood);box(g,1.17,.075,.67,C.light,0,.83,0);
      for(const x of [-.30,0,.30]){cylinder(g,.075,.055,.18,C.cream,x,.96,.07);ball(g,.075,.032,.075,C.red,x,1.07,.07);rod(g,[x,1.08,.07],[x+.03,1.29,.07],.012,C.gold);}
      for(const x of [-.53,.53])rod(g,[x,.85,-.27],[x,1.48,-.27],.025,C.wood);
      box(g,1.20,.07,.72,C.red,0,1.50,-.05);label(g,'TRÀ SỮA',.72,.16,C.paper,C.dark,0,1.42,.33);break;
    case 'ice_cream_freezer':
      box(g,1.13,.79,.67,C.cream,0,.41,0);box(g,1.17,.09,.70,C.jade,0,.85,0);
      box(g,1.05,.015,.59,C.water,0,.91,0);for(let i=0;i<4;i++)ball(g,.10,.08,.09,[C.red,C.gold,C.jade,C.cream][i],-.34+i*.22,.96,0);
      for(const x of [-.34,.34]){cylinder(g,.09,.035,.22,C.light,x,1.12,.10);ball(g,.10,.11,.10,[C.red,C.gold][x>0?1:0],x,1.27,.10);}break;
    case 'donut_stand':
      legs(g,.76,.45,1.01,C.wood);for(let r=0;r<3;r++){box(g,.89,.045,.52,C.light,0,.26+r*.35,0);
        for(let j=0;j<3;j++){const x=(j-1)*.25;const n=ring(g,.075,.025,[C.red,C.gold,C.cream][(r+j)%3],x,.31+r*.35,0);n.rotation.x=Math.PI/2;}}
      box(g,.92,.09,.55,C.red,0,1.10,0);break;
    case 'sushi_tray':
      box(g,.63,.055,.36,C.dark,0,.03,0);for(let j=0;j<5;j++){cylinder(g,.05,.05,.06,C.paper,-.23+j*.11,.09,0);cylinder(g,.035,.035,.012,C.red,-.23+j*.11,.13,0);}
      ball(g,.06,.025,.04,C.leaf,.23,.09,.11);break;
    case 'cookbook_stand':
      box(g,.43,.055,.30,C.wood,0,.03,0);rod(g,[-.19,.05,-.10],[-.19,.45,-.19],.018,C.wood);rod(g,[.19,.05,-.10],[.19,.45,-.19],.018,C.wood);
      const book=box(g,.36,.42,.045,C.red,0,.31,-.12);book.rotation.x=-.23;
      box(g,.31,.32,.009,C.paper,0,.32,-.09).rotation.x=-.23;for(let i=0;i<3;i++)box(g,.22,.008,.01,C.gold,0,.35+i*.05,-.077);break;
    case 'koi_bridge':
      for(let i=0;i<11;i++){const x=(i-5)*.21,h=.12+.27*(1-(x/1.16)**2);box(g,.20,.06,.87,C.wood,x,h,0);}
      for(const z of [-.47,.47]){curve(g,[[-1.13,.32,z],[-.55,.72,z],[0,.86,z],[.55,.72,z],[1.13,.32,z]],.04,C.dark);
        for(const x of [-1.06,-.52,0,.52,1.06])rod(g,[x,.13,z],[x,.43+.38*(1-(x/1.13)**2),z],.023,C.wood);}
      for(const x of [-1.12,1.12])box(g,.08,.20,.98,C.light,x,.10,0);break;
    case 'fish_feeding_dock':
      for(let i=0;i<7;i++)box(g,.18,.10,1.13,C.wood,(i-3)*.20,.26,0);
      for(const x of [-.66,.66])for(const z of [-.49,.49])box(g,.09,.38,.09,C.dark,x,.19,z);
      box(g,.36,.08,.25,C.cream,-.39,.35,-.20);for(let i=0;i<4;i++)ball(g,.025,.02,.025,C.gold,-.51+i*.08,.40,-.20);
      for(const x of [-.62,.62])rod(g,[x,.36,.48],[x,.71,.48],.028,C.wood);
      rod(g,[-.62,.71,.48],[.62,.71,.48],.025,C.wood);break;
    case 'lotus_cluster':
      cylinder(g,.54,.55,.035,C.water,0,.02,0,28);
      for(let i=0;i<5;i++){const a=i*2.4,x=Math.cos(a)*.30,z=Math.sin(a)*.29;
        const n=cylinder(g,.13,.13,.012,C.leaf,x,.055,z,16);n.rotation.y=a;
        rod(g,[x,.055,z],[x,.38+(i%2)*.09,z],.012,C.leaf);
        for(let k=0;k<6;k++){const b=k*Math.PI/3;const petal=ball(g,.055,.15,.042,i%2?C.cream:C.red,x+Math.cos(b)*.055,.42+(i%2)*.09,z+Math.sin(b)*.055);petal.rotation.z=Math.cos(b)*.45;}
        ball(g,.045,.045,.045,C.gold,x,.46+(i%2)*.09,z);
      }break;
    case 'bamboo_grove':
      for(let i=0;i<7;i++){const a=i*2.4,x=Math.cos(a)*(.17+i*.014),z=Math.sin(a)*(.15+i*.014),h=1.25+(i%4)*.20;
        cylinder(g,.025,.03,h,C.leaf,x,h/2,z);for(let j=1;j<5;j++)cylinder(g,.033,.033,.015,C.gold,x,h*j/5,z);
        for(let j=0;j<4;j++){const px=x+Math.cos(a+j)*.19,py=h*.55+j*.18,pz=z+Math.sin(a+j)*.18;rod(g,[x,py-.12,z],[px,py,pz],.008,C.dark);leaf(g,px,py,pz,C.leaf,.15);}}
      cylinder(g,.50,.50,.06,C.wood,0,.03,0);break;
    case 'stone_pagoda':
      cylinder(g,.27,.32,.16,C.metal,0,.08,0,8);cylinder(g,.16,.21,.61,C.cream,0,.46,0,8);
      for(const y of [.38,.73]){box(g,.55,.065,.55,C.dark,0,y,0);for(const x of [-.21,.21])for(const z of [-.21,.21])ball(g,.07,.04,.07,C.dark,x,y+.015,z);}
      box(g,.40,.35,.40,C.cream,0,.94,0);box(g,.17,.24,.011,C.gold,0,.94,.21);
      cylinder(g,.34,.22,.15,C.dark,0,1.19,0,4).rotation.y=Math.PI/4;ball(g,.06,.07,.06,C.gold,0,1.33,0);break;
    case 'butterfly_house':
      for(const x of [-.66,.66])for(const z of [-.44,.44])box(g,.045,1.41,.045,C.wood,x,.71,z);
      box(g,1.48,.06,.96,C.light,0,1.46,0);box(g,1.34,.08,.84,C.cream,0,1.56,0);
      for(let j=0;j<5;j++){const a=j*2.4,x=Math.cos(a)*.46,z=Math.sin(a)*.30;flower(g,x,.35+(j%2)*.30,z,C.red);leaf(g,x,.23,z,C.leaf,.18);}
      for(let j=0;j<3;j++){const x=(j-1)*.37,y=1.06+(j%2)*.14;ball(g,.055,.10,.025,C.red,x-.04,y,.34);ball(g,.055,.10,.025,C.red,x+.04,y,.34);ball(g,.025,.06,.025,C.dark,x,y,.35);}
      break;
    case 'flower_wheelbarrow':
      box(g,.88,.32,.58,C.wood,0,.48,0);box(g,.81,.025,.51,C.dark,0,.65,0);
      const tire=cylinder(g,.14,.14,.08,C.dark,.45,.19,0);tire.rotation.z=Math.PI/2;
      for(const z of [-.24,.24]){rod(g,[-.30,.43,z],[-.72,.24,z],.029,C.wood);rod(g,[-.29,.54,z],[-.66,.86,z],.027,C.wood);}
      for(let i=0;i<9;i++){const x=(i%3-1)*.24,z=(Math.floor(i/3)-1)*.16;rod(g,[x,.65,z],[x,.79+(i%3)*.045,z],.012,C.leaf);leaf(g,x,.72,z,C.leaf,.11);flower(g,x,.82+(i%3)*.045,z,C.red);}break;
    case 'greenhouse':
      for(const x of [-.93,.93])for(const z of [-.66,.66])box(g,.055,1.56,.055,C.wood,x,.78,z);
      for(const x of [-.93,.93]){rod(g,[x,1.56,-.66],[0,2.03,-.66],.034,C.wood);rod(g,[x,1.56,.66],[0,2.03,.66],.034,C.wood);}
      for(const z of [-.66,.66])rod(g,[0,2.03,-.66],[0,2.03,.66],.026,C.dark);
      {const glass=material('#a9d2c7',{transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide});
        for(const x of [-.93,.93])box(g,.014,1.45,1.24,glass,x,.79,0);
        box(g,1.78,1.43,.014,glass,0,.79,-.66);
        for(const side of [-1,1]){const roof=box(g,1.04,.016,1.31,glass,side*.46,1.79,0);roof.rotation.z=side*-.48;}}
      for(const z of [-.55,.55])for(const x of [-.65,0,.65])plant(g,x,0,z,C,.80);
      box(g,1.90,.038,.055,C.jade,0,.83,-.68);box(g,.06,1.42,.06,C.gold,0,.78,.68);break;
    case 'wishing_well':
      cylinder(g,.48,.49,.61,C.wood,0,.31,0,20);cylinder(g,.37,.37,.012,C.water,0,.62,0,20);
      for(const x of [-.39,.39])box(g,.06,1.19,.07,C.dark,x,.87,0);
      for(let i=0;i<8;i++){const x=(i-3.5)*.13;box(g,.13,.05,.85,C.red,x,1.38,0);}
      rod(g,[-.43,1.05,0],[.43,1.05,0],.03,C.wood);cylinder(g,.08,.08,.22,C.wood,0,1.05,0).rotation.z=Math.PI/2;
      rod(g,[0,1.05,0],[0,.64,0],.012,C.dark);break;
    case 'bonsai_shelf':
      legs(g,1.15,.40,1.12,C.wood);
      for(const y of [.43,.81,1.16])box(g,1.31,.045,.50,C.light,0,y,0);
      for(const [x,y,z] of [[-.38,.47,0],[.37,.47,0],[0,.85,0]]){
        cylinder(g,.16,.13,.13,C.cream,x,y+.065,z);rod(g,[x,y+.14,z],[x+.05,y+.38,z],.023,C.wood);
        for(let i=0;i<4;i++)ball(g,.14,.075,.12,C.leaf,x+Math.cos(i*2.3)*.13,y+.34+(i%2)*.09,z+Math.sin(i*2.3)*.08);
      }break;
    case 'vine_wall':
      for(const x of [-.67,.67])box(g,.065,1.80,.08,C.wood,x,.90,0);
      for(let i=0;i<6;i++)box(g,1.38,.035,.06,C.wood,0,.16+i*.30,0);
      for(let i=0;i<17;i++){const a=i*2.4,x=Math.sin(a)*.54,y=.18+i*.09;leaf(g,x,y,.08,C.leaf,.15);if(i%4===0)flower(g,x,y+.06,.12,C.red);}
      break;
    case 'waterwheel':
      for(const z of [-.23,.23]){cylinder(g,.12,.16,.38,C.wood,0,.20,z);rod(g,[0,.39,z],[0,.67,z],.04,C.dark);}
      const wheel=cylinder(g,.48,.48,.08,C.wood,0,.65,0,16);wheel.rotation.x=Math.PI/2;
      for(let i=0;i<10;i++){const a=i*Math.PI/5;rod(g,[0,.65,0],[Math.cos(a)*.45,.65+Math.sin(a)*.45,0],.019,C.light);box(g,.10,.11,.24,C.wood,Math.cos(a)*.46,.65+Math.sin(a)*.46,0).rotation.z=a;}
      cylinder(g,.11,.11,.27,C.dark,0,.65,0).rotation.x=Math.PI/2;break;
    case 'rope_pyramid':
      for(const x of [-.75,.75])for(const z of [-.75,.75])rod(g,[x,.06,z],[0,2.00,0],.024,C.gold);
      for(let level=1;level<5;level++){const s=.76-level*.15,y=level*.39;
        for(const sign of [-1,1]){rod(g,[-s,y,sign*s],[s,y,sign*s],.012,C.red);rod(g,[sign*s,y,-s],[sign*s,y,s],.012,C.red);}}
      rod(g,[0,0,0],[0,2.06,0],.035,C.dark);ball(g,.09,.09,.09,C.gold,0,2.07,0);break;
    case 'trampoline':
      cylinder(g,.71,.71,.13,C.dark,0,.23,0,24);cylinder(g,.59,.59,.015,C.water,0,.31,0,24);
      for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*.66,z=Math.sin(a)*.66;
        rod(g,[x,.33,z],[Math.cos(a)*.57,.33,Math.sin(a)*.57],.01,C.metal);box(g,.05,.25,.05,C.wood,x,.13,z);}
      ring(g,.66,.027,C.red,0,.34,0).rotation.x=Math.PI/2;break;
    case 'hopscotch':
      for(let i=0;i<8;i++){const row=Math.floor(i/3),col=i%3,x=(col-1)*.28,z=-.87+row*.58+(col===1?.18:0);
        box(g,.25,.035,.37,[C.gold,C.red,C.jade,C.cream][i%4],x,.023,z);}
      for(const z of [-1.08,1.08])box(g,.70,.025,.04,C.wood,0,.015,z);break;
    case 'crawl_tunnel':
      for(let i=0;i<3;i++){
        const shell=mesh(g,new THREE.CylinderGeometry(.42,.42,.49,24,1,true),material([C.red,C.gold,C.jade][i],{side:THREE.DoubleSide}),[-.49+i*.49,.43,0]);
        shell.rotation.z=Math.PI/2;
      }
      for(const x of [-.75,.75])ring(g,.42,.035,C.dark,x,.43,0).rotation.y=Math.PI/2;
      for(const x of [-.63,.63])box(g,.12,.10,.85,C.wood,x,.05,0);break;
    case 'mini_castle':
      box(g,1.38,.85,1.22,C.cream,0,.43,0);for(const x of [-.70,.70])for(const z of [-.59,.59]){
        cylinder(g,.18,.18,1.23,C.red,x,.63,z,12);cylinder(g,.23,.22,.20,C.gold,x,1.35,z,6);}
      box(g,.49,.55,.035,C.dark,0,.32,.63);for(let i=0;i<5;i++)box(g,.24,.16,.20,C.red,-.55+i*.275,.95,-.53);
      label(g,'VUI CHƠI',.62,.18,C.paper,C.jade,0,.88,.64);break;
    case 'balance_beams':
      for(let i=0;i<3;i++){const z=(i-1)*.31,y=.30+(i%2)*.14;
        for(const x of [-.76,.76])box(g,.055,y,.055,C.dark,x,y/2,z);
        box(g,1.66,.065,.11,[C.red,C.gold,C.jade][i],0,y,z);}
      for(const x of [-.83,.83])box(g,.12,.04,.85,C.wood,x,.02,0);break;
    case 'ball_pit':
      box(g,1.42,.29,1.22,C.red,0,.18,0);box(g,1.24,.02,1.06,C.cream,0,.34,0);
      for(let i=0;i<26;i++){const x=((i*7)%11-5)*.10,z=((i*13)%11-5)*.08;
        ball(g,.068,.065,.068,[C.gold,C.red,C.jade,C.cream][i%4],x,.38+(i%3)*.025,z);}
      for(const x of [-.69,.69])for(const z of [-.59,.59])ball(g,.09,.09,.09,C.gold,x,.36,z);break;
    case 'climbing_net':
      for(const x of [-.78,.78])rod(g,[x,0,0],[x,1.79,0],.04,C.wood);
      rod(g,[-.78,1.79,0],[.78,1.79,0],.043,C.wood);
      for(let i=0;i<7;i++){const x=(i-3)*.22;rod(g,[x,.10,0],[x,1.72,0],.011,C.gold);}
      for(let i=0;i<8;i++){const y=.14+i*.21;rod(g,[-.74,y,0],[.74,y,0],.012,C.gold);}
      for(const x of [-.78,.78])box(g,.12,.10,.55,C.dark,x,.05,0);break;
    case 'banh_chung_stove':
      box(g,1.10,.37,.85,C.wood,0,.19,0);box(g,.76,.12,.68,C.dark,0,.43,0);
      cylinder(g,.30,.30,.45,C.metal,0,.70,0,20);cylinder(g,.32,.32,.045,C.dark,0,.94,0,20);
      box(g,.29,.27,.29,C.leaf,-.39,.59,.16);box(g,.26,.24,.26,C.leaf,.40,.58,-.16);
      for(const x of [-.39,.40])for(const z of [-.15,.15])box(g,.015,.28,.015,C.gold,x,.59,z);
      for(let i=0;i<3;i++)ball(g,.07,.06,.07,C.cream,-.10+i*.10,1.05+(i%2)*.06,0);break;
    case 'kumquat_cart':
      wheels(g,.92,.47,C.dark);legs(g,.98,.54,.68,C.wood);box(g,1.15,.07,.68,C.red,0,.72,0);
      cylinder(g,.23,.18,.28,C.cream,0,.90,0);cylinder(g,.045,.055,.55,C.wood,0,1.26,0);
      for(let i=0;i<13;i++){const a=i*2.4,x=Math.cos(a)*(.20+(i%3)*.05),z=Math.sin(a)*(.18+(i%3)*.04),y=1.26+(i%4)*.09;
        ball(g,.16,.13,.15,C.leaf,x,y,z);ball(g,.05,.05,.05,C.gold,x+.07,y+.05,z+.02);}
      pipe(g,[-.56,.71,-.26],[-.66,.91,-.26],C);pipe(g,[-.66,.91,-.26],[-.66,.91,.26],C);break;
    case 'lion_mask_display':
      legs(g,.72,.43,.62,C.wood);box(g,.91,.06,.55,C.gold,0,.65,0);
      ball(g,.32,.32,.23,C.red,0,1.02,0);for(const x of [-.28,.28])ball(g,.14,.19,.14,C.gold,x,1.27,0);
      for(const x of [-.14,.14]){ball(g,.10,.09,.04,C.cream,x,1.06,.22);ball(g,.045,.05,.025,C.dark,x,1.06,.26);}
      for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ball(g,.095,.09,.08,C.gold,Math.cos(a)*.31,1.04+Math.sin(a)*.31,-.03);}
      for(const x of [-.14,.14]){box(g,.15,.045,.035,C.dark,x,1.20,.24).rotation.z=x>0?-.32:.32;ball(g,.075,.06,.04,C.red,x,.88,.23);}
      cylinder(g,.085,.13,.16,C.gold,0,1.43,0,5);ball(g,.11,.07,.05,C.gold,0,.91,.24);
      box(g,.38,.045,.055,C.dark,0,.78,.20);for(let i=0;i<4;i++)ball(g,.045,.06,.03,C.cream,-.15+i*.10,.76,.24);break;
    case 'firecracker_display':
      rod(g,[0,.03,0],[0,1.12,0],.018,C.gold);for(let i=0;i<8;i++){
        const x=i%2?.075:-.075,y=.15+i*.11;box(g,.12,.10,.10,C.red,x,y,0);box(g,.095,.018,.11,C.gold,x,y+.055,0);}
      for(let i=0;i<4;i++)ball(g,.03,.03,.03,C.gold,Math.sin(i*2.4)*.10,.08,Math.cos(i*2.4)*.07);break;
    case 'calligraphy_stall':
      for(const x of [-.75,.75])for(const z of [-.45,.45])box(g,.055,1.55,.055,C.wood,x,.78,z);
      box(g,1.66,.09,1.02,C.red,0,1.63,0);for(let i=0;i<6;i++)box(g,.25,.035,1.03,C.gold,-.69+i*.28,1.70,0);
      box(g,1.14,.06,.60,C.wood,0,.79,.10);legs(g,1.00,.48,.75,C.wood);
      for(let i=0;i<3;i++)box(g,.18,.012,.36,C.paper,-.29+i*.29,.83,.16);
      cylinder(g,.08,.08,.10,C.dark,.47,.88,.10);rod(g,[.47,.96,.10],[.53,1.12,.13],.008,C.dark);
      label(g,'THƯ PHÁP',.74,.14,C.paper,C.red,0,1.48,.52);break;
    case 'peach_bench':
      for(const x of [-.65,.65])box(g,.055,.44,.55,C.wood,x,.22,0);
      for(let i=0;i<4;i++)box(g,1.48,.05,.12,C.light,0,.48,-.20+i*.14);
      for(let i=0;i<4;i++)box(g,1.48,.06,.045,C.wood,0,.66+i*.10,-.28);
      for(let i=0;i<12;i++){const x=(i%6-2.5)*.24,y=.70+Math.floor(i/6)*.19;flower(g,x,y,-.28,C.red);}break;
    case 'lucky_tree':
      cylinder(g,.30,.25,.35,C.red,0,.18,0);rod(g,[0,.32,0],[0,1.50,0],.055,C.wood);
      for(let i=0;i<15;i++){const a=i*2.4,x=Math.cos(a)*(.23+i%3*.06),z=Math.sin(a)*(.22+i%3*.05),y=1.29+(i%5)*.11;
        rod(g,[0,.86,0],[x,y,z],.025,C.wood);ball(g,.16,.12,.15,C.leaf,x,y,z);
        box(g,.08,.11,.013,i%3?C.red:C.gold,x,y-.11,z+.08);}
      ball(g,.10,.11,.10,C.gold,0,1.86,0);break;
    case 'gift_tower':
      for(let i=0;i<5;i++){const y=.06+i*.24,s=.69-i*.10;box(g,s,.23,s,[C.red,C.cream,C.jade][i%3],0,y+.12,0);
        box(g,.075,.25,s+.012,C.gold,0,y+.12,0);box(g,s+.012,.25,.075,C.gold,0,y+.12,0);}
      for(const x of [-.12,.12]){const b=ball(g,.13,.07,.11,C.gold,x,1.33,0);b.rotation.z=x>0?.5:-.5;}break;
    case 'neon_chill_sign':
      box(g,1.26,.69,.08,C.dark,0,.37,0);box(g,1.16,.59,.013,C.jade,0,.37,.05);
      label(g,'KẾ TOÁN',.94,.22,C.cream,C.jade,0,.51,.063);label(g,'chill',.58,.18,C.gold,C.jade,0,.27,.065);
      for(const x of [-.59,.59])box(g,.02,.60,.018,C.gold,x,.37,.07);break;
    case 'cloud_pendant':
      for(const x of [-.25,0,.25])ball(g,.25,.18,.23,C.cream,x,.27,0);
      box(g,.73,.20,.39,C.cream,0,.24,0);for(const x of [-.26,.26])rod(g,[x,.40,0],[x,.64,0],.012,C.gold);
      for(let i=0;i<5;i++)ball(g,.025,.06,.025,C.gold,-.28+i*.14,.06+(i%2)*.03,0);break;
    case 'moon_lamp':
      cylinder(g,.24,.24,.06,C.dark,0,.03,0);cylinder(g,.025,.03,.65,C.gold,0,.37,0);
      ball(g,.27,.27,.12,C.cream,0,1.01,0);ball(g,.20,.23,.13,C.dark,.10,1.07,.035);
      for(let i=0;i<4;i++)ball(g,.012,.012,.012,C.gold,-.17+i*.09,.83+i%2*.07,.14);break;
    case 'mosaic_rug':
      box(g,1.42,.032,1.02,C.cream,0,.02,0);
      for(let i=0;i<5;i++)for(let j=0;j<4;j++){const x=(i-2)*.25,z=(j-1.5)*.23;
        const t=box(g,.18,.006,.17,[C.red,C.jade,C.gold][(i+j)%3],x,.04,z);t.rotation.y=(i+j)%2?.25:-.25;}
      for(const x of [-.72,.72])for(let i=0;i<7;i++)rod(g,[x,.02,-.46+i*.15],[x+(x>0?.08:-.08),.02,-.46+i*.15],.005,C.gold);break;
    case 'flower_chandelier':
      rod(g,[0,.87,0],[0,.53,0],.025,C.gold);for(let i=0;i<6;i++){
        const a=i*Math.PI/3,x=Math.cos(a)*.38,z=Math.sin(a)*.38;
        curve(g,[[0,.48,0],[x*.58,.40,z*.58],[x,.27,z]],.023,C.gold);
        flower(g,x,.28,z,C.red);ball(g,.045,.07,.045,C.cream,x,.18,z);
      }
      ball(g,.14,.10,.14,C.cream,0,.50,0);break;
    case 'koi_wall_plaque':
      box(g,1.00,.69,.065,C.wood,0,.37,0);box(g,.90,.59,.014,C.water,0,.37,.043);
      for(const [x,y,color] of [[-.18,.43,C.red],[.18,.30,C.cream]]){
        const body=ball(g,.17,.07,.025,color,x,y,.065);body.rotation.z=x>0?-.35:.35;
        const tail=box(g,.10,.06,.02,C.gold,x+(x>0?.16:-.16),y,.07);tail.rotation.z=x>0?-.6:.6;
      }
      for(let i=0;i<4;i++)ball(g,.012,.012,.012,C.cream,-.36+i*.22,.15+(i%2)*.16,.065);break;
    case 'recycling_station':
      for(let i=0;i<3;i++){const x=(i-1)*.43;box(g,.37,.79,.48,[C.jade,C.gold,C.red][i],x,.43,0);
        box(g,.39,.08,.50,C.dark,x,.86,0);box(g,.20,.025,.05,C.cream,x,.91,.10);
        label(g,['GIẤY','NHỰA','KHÁC'][i],.27,.10,C.paper,C.dark,x,.58,.255);}
      break;
    case 'cleaning_robot':
      cylinder(g,.28,.30,.25,C.cream,0,.16,0,24);cylinder(g,.24,.24,.035,C.jade,0,.30,0,24);
      ball(g,.055,.055,.055,C.dark,0,.36,0);for(const x of [-.17,.17])ball(g,.037,.025,.027,C.water,x,.22,.22);
      for(const x of [-.21,.21]){const b=ball(g,.11,.025,.07,C.dark,x,.045,.18);b.rotation.y=x>0?.3:-.3;}break;
    case 'first_aid_kiosk':
      legs(g,.54,.35,.12,C.dark);box(g,.65,1.24,.47,C.cream,0,.76,0);box(g,.59,.71,.025,C.jade,0,.94,.25);
      box(g,.14,.43,.028,C.cream,0,.98,.27);box(g,.40,.13,.028,C.cream,0,.98,.28);
      box(g,.42,.24,.025,C.dark,0,.36,.26);box(g,.23,.025,.04,C.gold,0,.35,.28);break;
    case 'parcel_drop':
      legs(g,.85,.42,.12,C.dark);box(g,1.03,1.30,.58,C.wood,0,.77,0);
      box(g,.78,.15,.03,C.dark,0,1.27,.31);box(g,.70,.055,.04,C.cream,0,1.28,.33);
      for(let i=0;i<3;i++){box(g,.87,.25,.025,i%2?C.jade:C.cream,0,.33+i*.29,.32);box(g,.18,.025,.03,C.gold,0,.34+i*.29,.345);}
      label(g,'BƯU KIỆN',.67,.12,C.paper,C.jade,0,1.48,.31);break;
    default: throw Error('No model for '+spec.key);
  }
  g.userData={assetId:id,category:spec.category,original:true,pinkVariant:spec.pink,distinct:true};
  return g;
}

export {featureCatalog};
