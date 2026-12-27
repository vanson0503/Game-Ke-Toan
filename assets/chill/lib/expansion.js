import * as THREE from '../vendor/three.module.js?v=8fd9d6774fca3ca5';
import {ball,box,cylinder,curve,group,mesh,rod,ring} from './shapes.js?v=8fd9d6774fca3ca5';
import {expansionCatalog,expansionFinishes} from './expansion-data.js?v=8fd9d6774fca3ca5';

const ink='#3c4e4d',gold='#bd9a61',leaf='#56805a',paper='#f7eddd',glass='#94bec0';
const fourLegs=(g,w,d,h,c)=>{for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])box(g,.055,h,.055,c,x,h/2,z);};
const feet=(g,w,d,c=ink)=>{for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])box(g,.075,.10,.075,c,x,.05,z);};
const trim=(g,w,y,d,c)=>{for(const z of [-d/2,d/2])box(g,w,.02,.025,c,0,y,z);for(const x of [-w/2,w/2])box(g,.025,.02,d,c,x,y,0);};
const blossom=(g,x,y,z,c)=>{for(let k=0;k<5;k++){const a=k*Math.PI*2/5;ball(g,.052,.022,.05,c,x+Math.cos(a)*.047,y,z+Math.sin(a)*.047);}ball(g,.025,.022,.025,gold,x,y+.018,z);};
const leaves=(g,x,y,z,n=6)=>{for(let k=0;k<n;k++){const a=k*2.399;const b=ball(g,.07,.16,.035,k%2?leaf:'#76a06a',x+Math.cos(a)*.12,y+(k%3)*.08,z+Math.sin(a)*.12);b.rotation.z=Math.cos(a)*.7;}};
const pot=(g,x,y,z,c,flower=false)=>{cylinder(g,.15,.115,.20,c,x,y+.10,z);cylinder(g,.13,.13,.018,'#594f3f',x,y+.21,z);leaves(g,x,y+.27,z);if(flower)for(let j=0;j<3;j++)blossom(g,x+(j-1)*.09,y+.43+(j%2)*.08,z,flower===true?c:flower);};
const cups=(g,y,c,n=3)=>{for(let k=0;k<n;k++){const x=(k-(n-1)/2)*.20;cylinder(g,.065,.052,.11,c,x,y+.055,.04);ring(g,.055,.009,gold,x,y+.11,.04).rotation.x=Math.PI/2;}};
const shelf=(g,w,d,y,c)=>{box(g,w,.045,d,c,0,y,0);};
const books=(g,w,y,z,v,c)=>{for(let k=0;k<6;k++){const x=(k-2.5)*w/6;box(g,w/8,.22+(k+v)%3*.045,.21,[c,paper,gold,leaf][(k+v)%4],x,y+.14,z);box(g,w/11,.018,.014,paper,x,y+.19,z+.11);}};
const wheel=(g,x,z)=>{const o=cylinder(g,.08,.08,.035,ink,x,.08,z);o.rotation.z=Math.PI/2;};
const rock=(g,x,y,z,s,c)=>{const m=mesh(g,new THREE.DodecahedronGeometry(1),c,[x,y,z],[s,s*.75,s*.85]);m.rotation.y=x*4+z;};
const bulb=(g,x,y,z)=>{ball(g,.14,.17,.14,'#fff0c9',x,y,z);cylinder(g,.15,.15,.05,gold,x,y+.16,z);};

export function createExpansionProp(id) {
  const spec=expansionCatalog.find(item=>item.id===id);
  if(!spec)throw Error('Unknown expansion asset '+id);
  const [finish,,pink,wood,fabric,accent]=expansionFinishes[spec.variant];
  const v=spec.variant,flowerColor=pink?['#e59eae','#e8b5c6','#f6c9d7'][v%3]:'#d7aa71';
  const g=group(null,'Studio_'+spec.family+'_'+finish),w=spec.w,d=spec.d;
  switch(spec.family) {
    case 'work_desk':
      fourLegs(g,1.28,.57,.74,wood);box(g,1.50,.08,.70,wood,0,.78,0);trim(g,1.42,.83,.62,accent);
      box(g,.46,.49,.48,fabric,.46,.42,.06);for(let j=0;j<2+(v%2);j++)box(g,.39,.13,.02,wood,.46,.28+j*.15,.31);
      box(g,.38,.28,.025,ink,-.31,1.01,-.16);box(g,.31,.21,.014,glass,-.31,1.01,-.143);
      box(g,.16,.02,.12,ink,-.31,.86,-.08);box(g,.36,.015,.13,paper,-.31,.86,.16);
      if(v%3===0)pot(g,.51,.84,-.23,accent,true);else books(g,.36,.85,-.24,v,accent);break;
    case 'filing_cabinet':
      feet(g,.72,.40);box(g,.90,1.52,.51,wood,0,.86,0);trim(g,.84,1.61,.47,accent);
      for(let j=0;j<4;j++){box(g,.80,.31,.025,j%2?fabric:accent,0,.28+j*.35,.27);box(g,.19,.022,.024,gold,0,.28+j*.35,.295);}
      if(v%2===0)box(g,.88,.045,.52,ink,0,1.64,0);else pot(g,0,1.62,0,accent,false);break;
    case 'monitor_station':
      box(g,.65,.37,.045,ink,0,.33,-.10);box(g,.59,.30,.01,v%2?glass:'#d5e5df',0,.33,-.075);
      box(g,.055,.18,.055,wood,0,.11,-.10);box(g,.28,.025,.16,wood,0,.025,-.08);
      box(g,.52,.025,.15,accent,-.05,.022,.17);for(let j=0;j<4;j++)box(g,.055,.008,.024,paper,-.23+j*.12,.04,.17);
      if(v%2)ball(g,.045,.025,.07,ink,.28,.03,.17);else box(g,.14,.03,.12,wood,.28,.04,.15);break;
    case 'meeting_chair':case 'lounge_chair': {
      const lounge=spec.family==='lounge_chair';fourLegs(g,lounge?.55:.47,lounge?.54:.48,lounge?.38:.43,wood);
      box(g,lounge?.72:.60,.12,lounge?.65:.57,fabric,0,.47,0);box(g,lounge?.72:.60,lounge?.52:.48,.12,fabric,0,lounge?.77:.76,-.26);
      ball(g,lounge?.29:.24,.045,lounge?.22:.20,accent,0,.55,.04);
      for(const x of [-.31,.31]){box(g,.05,.28,.05,wood,x,.61,0);box(g,.09,.055,.38,wood,x,.74,.02);}
      if(v%2===0)for(const x of [-.19,.19])ball(g,.025,.018,.01,accent,x,.80,-.19);break;}
    case 'sofa':
      fourLegs(g,1.50,.60,.27,wood);box(g,1.73,.22,.75,wood,0,.38,0);box(g,1.62,.16,.63,fabric,0,.53,.02);
      box(g,1.68,.56,.14,fabric,0,.73,-.31);for(const x of [-.90,.90])box(g,.13,.42,.72,wood,x,.55,0);
      for(const x of [-.50,.50]){ball(g,.40,.06,.26,accent,x,.62,.07);ball(g,.36,.22,.065,accent,x,.80,-.20);}
      if(v%3===0)ball(g,.15,.12,.15,flowerColor,0,.70,.20);break;
    case 'coffee_table':
      fourLegs(g,.85,.50,.48,wood);box(g,1.07,.08,.65,wood,0,.53,0);trim(g,1.01,.58,.59,accent);
      if(v%2)pot(g,.28,.57,0,accent,true);else cups(g,.59,paper,2);
      box(g,.30,.025,.20,accent,-.27,.59,-.11);break;
    case 'standing_lamp':
      cylinder(g,.24,.28,.06,ink,0,.03,0);cylinder(g,.025,.031,1.27,wood,0,.67,0);
      cylinder(g,v%2?.27:.22,.16,.26,fabric,0,1.40,0);bulb(g,0,1.26,0);trim(g,.40,1.56,.30,gold);break;
    case 'desk_organizer':
      box(g,.49,.045,.34,wood,0,.025,0);for(let j=0;j<3;j++)box(g,.14,.19,.24,[fabric,accent,wood][j],(j-1)*.15,.14,0);
      for(let j=0;j<3;j++)rod(g,[.15,.24,-.07+j*.07],[.15,.36+(j%2)*.04,-.07+j*.07],.008,[gold,ink,paper][j]);
      box(g,.12,.025,.13,paper,-.15,.27,.02);break;
    case 'wall_art':
      box(g,1.06,.80,.065,wood,0,.48,0);box(g,.94,.68,.018,accent,0,.48,.044);
      if(v%2){for(let j=0;j<3;j++){curve(g,[[-.36,.27+j*.13,.06],[0,.45+j*.08,.07],[.38,.30+j*.14,.06]],.012,[fabric,wood,paper][j]);}}
      else {ball(g,.19,.19,.009,flowerColor,-.16,.56,.06);for(let j=0;j<5;j++)box(g,.09,.15+j*.08,.018,[fabric,wood,gold][j%3],.10+j*.09,.30+j*.04,.065);}break;
    case 'divider':
      for(const x of [-.67,.67])box(g,.06,1.62,.18,wood,x,.81,0);box(g,1.28,1.40,.10,fabric,0,.91,0);
      for(let j=0;j<3;j++)box(g,1.28,.025,.13,accent,0,.34+j*.50,.04);
      if(v%2)for(let j=0;j<4;j++)box(g,.09,.40,.018,wood,-.46+j*.30,1.24,.07);break;
    case 'bookcase':
      feet(g,.95,.33);for(const x of [-.54,.54])box(g,.065,1.68,.42,wood,x,.90,0);
      for(let j=0;j<4;j++){shelf(g,1.13,.42,.19+j*.43,wood);books(g,.83,.23+j*.43,.08,v+j,accent);}
      box(g,1.15,.075,.45,accent,0,1.76,0);break;
    case 'coffee_bar':
      box(g,1.39,.76,.64,wood,0,.38,0);box(g,1.44,.065,.68,accent,0,.80,0);
      box(g,.50,.38,.35,ink,-.30,1.05,-.12);box(g,.40,.04,.025,gold,-.30,1.08,.07);
      cylinder(g,.07,.08,.14,paper,-.23,.90,.12);cylinder(g,.07,.08,.14,paper,-.02,.90,.12);
      if(v%2)for(let j=0;j<3;j++)cylinder(g,.065,.07,.16,fabric,.35+j*.14,.91,-.06);else pot(g,.42,.84,-.16,flowerColor,true);break;
    case 'pastry_case':
      box(g,1.08,.63,.57,wood,0,.32,0);box(g,1.04,.62,.51,glass,0,.94,0);box(g,1.10,.055,.60,accent,0,1.25,0);
      for(let j=0;j<2;j++){shelf(g,.91,.42,.70+j*.25,wood);for(let k=0;k<4;k++)ball(g,.09,.07,.08,[flowerColor,gold,paper][(k+j)%3],-.33+k*.22,.77+j*.25,.08);}
      for(const x of [-.53,.53])box(g,.03,.58,.03,gold,x,.95,.28);break;
    case 'tea_trolley':
      for(const x of [-.37,.37])for(const z of [-.22,.22])wheel(g,x,z);
      fourLegs(g,.67,.44,.78,wood);shelf(g,.83,.52,.39,wood);shelf(g,.83,.52,.79,accent);
      cylinder(g,.13,.15,.20,fabric,-.22,.91,0);cups(g,.82,paper,2);
      if(v%2)pot(g,.21,.82,-.14,flowerColor,true);break;
    case 'dining_table':
      fourLegs(g,.92,.70,.74,wood);box(g,1.16,.065,.88,wood,0,.78,0);trim(g,1.08,.82,.80,accent);
      for(const x of [-.35,.35]){cylinder(g,.13,.13,.018,paper,x,.83,0);ball(g,.06,.04,.06,flowerColor,x,.87,0);}
      cups(g,.83,paper,2);break;
    case 'kitchen_island':
      box(g,1.38,.85,.73,wood,0,.43,0);box(g,1.47,.07,.81,paper,0,.90,0);
      for(let j=0;j<3;j++){box(g,.39,.64,.02,fabric,-.45+j*.45,.43,.38);box(g,.12,.018,.025,gold,-.45+j*.45,.60,.40);}
      if(v%2){box(g,.45,.015,.29,ink,.30,.95,-.04);for(let j=0;j<3;j++)ring(g,.055,.009,gold,.17+j*.13,.97,-.04).rotation.x=Math.PI/2;}
      else {box(g,.42,.016,.27,glass,-.30,.95,0);curve(g,[[-.30,.96,-.15],[-.30,1.20,-.15],[-.30,1.18,.02]],.017,gold);}break;
    case 'vending_kiosk':
      feet(g,.64,.50);box(g,.82,1.63,.62,wood,0,.91,0);box(g,.56,1.10,.02,ink,-.08,1.08,.32);
      for(let j=0;j<4;j++)for(let k=0;k<3;k++)box(g,.12,.15,.02,[accent,flowerColor,paper][(j+k)%3],-.28+k*.17,.65+j*.23,.34);
      box(g,.19,.13,.025,gold,.28,.78,.34);box(g,.46,.15,.06,ink,0,.32,.33);
      box(g,.76,.13,.66,fabric,0,1.76,0);break;
    case 'flower_planter':
      box(g,1.25,.39,.63,wood,0,.22,0);box(g,1.16,.03,.55,'#675943',0,.43,0);
      for(let j=0;j<8;j++){const x=(j%4-1.5)*.25,z=(Math.floor(j/4)-.5)*.28;leaves(g,x,.47,z,4);blossom(g,x,.70+(j%3)*.07,z,flowerColor);}
      trim(g,1.25,.41,.63,accent);break;
    case 'tulip_cluster':
      for(let j=0;j<11;j++){const x=(j%4-1.5)*.19,z=(Math.floor(j/4)-1)*.20,h=.42+(j%3)*.09;
        rod(g,[x,.02,z],[x,h,z],.012,leaf);ball(g,.035,.13,.042,leaf,x-.04,h*.70,z);cylinder(g,.052,.012,.13,[flowerColor,accent,paper][(j+v)%3],x,h,z,6);}
      break;
    case 'rose_arch':
      for(const x of [-.87,.87])for(const z of [-.24,.24])box(g,.065,1.85,.065,wood,x,.925,z);
      for(const z of [-.24,.24])curve(g,[[-.87,1.80,z],[-.65,2.13,z],[0,2.23,z],[.65,2.13,z],[.87,1.80,z]],.035,wood);
      for(let j=0;j<20;j++){const a=j/19*Math.PI,x=.87*Math.cos(a),y=1.80+.43*Math.sin(a);leaves(g,x,y,0,3);if(j%2===0)blossom(g,x,y+.04,.20,flowerColor);}
      break;
    case 'park_bench':
      for(const x of [-.60,.60]){box(g,.07,.43,.53,ink,x,.22,0);rod(g,[x,.42,-.25],[x,.87,-.29],.025,ink);}
      for(let j=0;j<4;j++){box(g,1.47,.045,.12,wood,0,.46,-.20+j*.14);box(g,1.47,.07,.05,wood,0,.62+j*.09,-.27);}
      for(const x of [-.65,.65])box(g,.08,.04,.45,accent,x,.64,0);break;
    case 'garden_lamp':
      cylinder(g,.17,.22,.06,ink,0,.03,0);cylinder(g,.035,.045,1.38,wood,0,.75,0);
      box(g,.31,.34,.31,ink,0,1.50,0);for(const x of [-.14,.14])for(const z of [-.14,.14])box(g,.028,.30,.028,gold,x,1.51,z);
      bulb(g,0,1.47,0);box(g,.38,.07,.38,accent,0,1.72,0);break;
    case 'fountain':
      cylinder(g,.69,.72,.20,wood,0,.10,0,24);cylinder(g,.59,.59,.025,glass,0,.21,0,24);
      cylinder(g,.20,.30,.70,accent,0,.52,0,20);cylinder(g,.38,.22,.10,wood,0,.89,0,20);
      cylinder(g,.30,.30,.018,glass,0,.95,0,20);ball(g,.08,.10,.08,glass,0,1.12,0);
      for(let j=0;j<8;j++){const a=j*Math.PI/4;ball(g,.04,.13,.04,glass,Math.cos(a)*.32,.84,Math.sin(a)*.32);}break;
    case 'picnic_shelter':
      for(const x of [-.95,.95])for(const z of [-.72,.72])box(g,.09,1.86,.09,wood,x,.93,z);
      box(g,2.08,.10,1.64,wood,0,1.90,0);for(let j=0;j<7;j++)box(g,2.04,.045,.12,accent,0,1.97,-.69+j*.23);
      box(g,1.17,.07,.74,wood,0,.77,0);fourLegs(g,.91,.56,.73,wood);
      for(const z of [-.58,.58]){box(g,1.17,.06,.24,fabric,0,.47,z);for(const x of [-.48,.48])box(g,.06,.44,.06,wood,x,.22,z);}
      if(v%2)pot(g,0,.81,0,flowerColor,true);break;
    case 'rock_cluster':
      for(let j=0;j<8;j++){const a=j*2.399;rock(g,Math.cos(a)*.38,.15+(j%3)*.07,Math.sin(a)*.32,.19+(j%3)*.04,[wood,accent,'#a7b1a6'][j%3]);}
      for(let j=0;j<5;j++){const a=j*2.4;leaves(g,Math.cos(a)*.37,.24,Math.sin(a)*.32,4);if(j%2===0)blossom(g,Math.cos(a)*.35,.47,Math.sin(a)*.30,flowerColor);}break;
    case 'swing_set':
      for(const x of [-.82,.82])for(const z of [-.44,.44])rod(g,[x,0,z],[x,1.85,0],.05,wood);
      box(g,1.78,.09,.09,accent,0,1.87,0);
      for(const x of [-.41,.41]){for(const side of [-.20,.20])rod(g,[x+side,1.83,0],[x+side,.60,.10],.014,gold);
        box(g,.43,.06,.33,fabric,x,.60,.10);if(v%2)box(g,.42,.28,.055,accent,x,.80,-.05);}
      break;
    case 'seesaw':
      box(g,.34,.55,.42,wood,0,.29,0);const beam=box(g,1.80,.08,.18,accent,0,.68,0);beam.rotation.z=(v%2?.08:-.08);
      for(const x of [-.72,.72]){box(g,.28,.05,.30,fabric,x,.73+(x>0?-.05:.05),0);rod(g,[x,.77,0],[x,.99,0],.022,ink);rod(g,[x-.10,.99,0],[x+.10,.99,0],.022,ink);}
      break;
    case 'slide_set':
      for(const x of [-.45,.45])for(const z of [-.57,.22])box(g,.065,1.42,.065,wood,x,.71,z);
      box(g,1.05,.08,.86,wood,0,1.42,-.15);for(const x of [-.46,.46])box(g,.06,.34,.90,accent,x,1.59,-.13);
      const slide=box(g,.88,.055,1.35,fabric,0,.86,.77);slide.rotation.x=.90;
      for(const x of [-.43,.43]){const rail=box(g,.055,.21,1.35,accent,x,.96,.77);rail.rotation.x=.90;}
      for(let j=0;j<5;j++)box(g,.74,.045,.085,wood,0,.19+j*.24,-.75);
      break;
    case 'tet_display':
      fourLegs(g,1.05,.48,.62,wood);box(g,1.22,.07,.62,accent,0,.68,0);trim(g,1.16,.73,.56,gold);
      for(const x of [-.40,.40]){cylinder(g,.14,.11,.25,fabric,x,.85,0);for(let j=0;j<5;j++){const a=j*2.4,px=x+Math.cos(a)*.18,pz=Math.sin(a)*.13;rod(g,[x,.93,0],[px,1.35+(j%2)*.13,pz],.012,wood);blossom(g,px,1.35+(j%2)*.13,pz,flowerColor);}}
      box(g,.24,.26,.04,flowerColor,0,.89,.27);box(g,.13,.13,.01,gold,0,.89,.30);break;
  }
  g.userData={assetId:id,category:spec.category,original:true,pinkVariant:spec.pink};
  return g;
}

export {expansionCatalog};
