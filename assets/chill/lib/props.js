import * as THREE from '../vendor/three.module.js?v=8fd9d6774fca3ca5';
import {ball,box,cube,cylinder,curve,group,label,material,mesh,ring,rod} from './shapes.js?v=8fd9d6774fca3ca5';
import {attachSockets} from './furniture.js?v=8fd9d6774fca3ca5';
import {mergeRigidMeshes,softBox} from './sculpt.js?v=8fd9d6774fca3ca5';
import {collectionCatalog,createCollectionProp} from './collection.js?v=8fd9d6774fca3ca5';
import {tetCatalog} from './tet-data.js?v=8fd9d6774fca3ca5';
import {createTetProp} from './tet-collection.js?v=8fd9d6774fca3ca5';
import {expansionCatalog,createExpansionProp} from './expansion.js?v=8fd9d6774fca3ca5';
import {featureCatalog,createFeatureProp} from './feature.js?v=8fd9d6774fca3ca5';

const C={jade:'#507d68',dark:'#38554b',cream:'#f2e7d1',paper:'#fff5df',oak:'#c9955f',light:'#dfb77e',terra:'#c57659',navy:'#3c5063',metal:'#829189',grass:'#96b57d',leaf:'#5f8d60',lime:'#8fb16b',stone:'#bdc3b2',water:'#73b4b8',yellow:'#e6b75f'};
const legs=(g,w,d,height,color=C.oak)=>{for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])box(g,.085,height,.085,color,x,height/2,z);};
function plant(g,size=1,flowers=false) {
  cylinder(g,.19*size,.14*size,.29*size,C.terra,0,.145*size,0);
  cylinder(g,.17*size,.17*size,.015*size,'#685d40',0,.29*size,0);
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3,x=Math.cos(a)*.19*size,z=Math.sin(a)*.19*size;
    rod(g,[0,.29*size,0],[x,.64*size,z],.015*size,C.leaf);
    const leaf=ball(g,.10*size,.21*size,.048*size,i%2 ? C.leaf : C.lime,x,.57*size,z);leaf.rotation.set(Math.sin(a)*.5,a,Math.cos(a)*-.5);
    if(flowers)flower(g,x,.72*size,z,.065*size);
  }
}
function flower(g,x,y,z,r=.06,color=C.yellow) {
  for(let i=0;i<5;i++)ball(g,r*.68,r*.3,r*.68,color,x+Math.cos(i*1.256)*r*.65,y,z+Math.sin(i*1.256)*r*.65);
  ball(g,r*.35,r*.28,r*.35,'#c78a4c',x,y+.01,z);
}
function chair(g,office=false) {
  const top=office ? group(g,'chairSwivel') : g;
  box(top,.52,.11,.49,C.jade,0,.44,0);box(top,.52,.48,.10,C.jade,0,.73,-.225);
  if(office) {
    cylinder(g,.045,.045,.33,C.metal,0,.235,0);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5,x=Math.cos(a)*.30,z=Math.sin(a)*.30;rod(g,[0,.10,0],[x,.06,z],.025,C.metal);ball(g,.046,.046,.038,'#4d5d55',x,.045,z);}
    for(const sign of [-1,1]){rod(top,[sign*.28,.48,0],[sign*.28,.67,0],.025,C.metal);box(top,.075,.04,.3,C.dark,sign*.28,.68,.015);}
  }else legs(g,.40,.37,.40,C.oak);
}
function premiumChair(g,kind) {
  const executive=kind==='executive_chair',lounge=kind==='lounge_chair';
  const top=executive ? group(g,'chairSwivel') : g;
  const leather=executive ? '#315c50' : lounge ? '#e5d5bb' : '#476b60';
  const cushion=executive ? '#4c7968' : lounge ? '#f5e8d3' : '#688b7c';
  const metal=executive ? '#bf9b60' : lounge ? '#a77b54' : '#c3a56e';
  box(top,.64,.12,.57,leather,0,.44,0);
  ball(top,.30,.04,.25,cushion,0,.505,.025);
  box(top,.64,executive ? .72 : .58,.12,leather,0,executive ? .89 : .82,-.255);
  ball(top,.27,executive ? .30 : .23,.065,cushion,0,executive ? .91 : .82,-.19);
  for(const side of [-1,1]) {
    box(top,.04,.66,.035,metal,side*.32,.82,-.255);
    box(top,.085,.05,.37,metal,side*.35,.66,.05);
    box(top,.12,.08,.26,leather,side*.35,.70,.04);
  }
  if(executive){
    cylinder(g,.05,.06,.36,metal,0,.25,0);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5,x=Math.cos(a)*.32,z=Math.sin(a)*.32;
      rod(g,[0,.10,0],[x,.075,z],.033,metal);ball(g,.048,.04,.047,'#435c54',x,.047,z);}
  }else{
    for(const x of [-.27,.27])for(const z of [-.22,.22])box(g,.055,.42,.055,metal,x,.21,z);
    for(const z of [-.24,.22])box(g,.56,.025,.055,metal,0,.12,z);
  }
}
function premiumSofa(g) {
  const leather='#eadac1',cushion='#f7ead5',wood='#a77d56';
  box(g,1.9,.20,.76,wood,0,.35,0);
  box(g,1.84,.16,.68,leather,0,.45,0);
  box(g,1.9,.56,.16,wood,0,.68,-.34);
  box(g,1.77,.43,.11,leather,0,.72,-.245);
  box(g,1.76,.38,.025,leather,0,.69,-.435);
  box(g,1.79,.027,.035,'#c8a373',0,.89,-.455);
  for(const x of [-.57,0,.57])ball(g,.018,.018,.012,'#b79567',x,.70,-.454);
  for(const x of [-.44,.44]){
    ball(g,.39,.055,.28,cushion,x,.53,.03);
    ball(g,.38,.22,.065,cushion,x,.78,-.17);
  }
  for(const x of [-.9,.9]){
    box(g,.16,.48,.72,wood,x,.48,0);
    box(g,.19,.08,.73,'#c9a477',x,.72,0);
  }
  legs(g,1.65,.55,.20,wood);
}
function computer(g) {
  box(g,.55,.36,.055,'#354e4c',0,.25,-.07);box(g,.49,.29,.008,'#b4ccc3',0,.25,-.037);
  box(g,.075,.17,.055,C.metal,0,.065,-.07);box(g,.29,.025,.18,C.metal,0,.012,0);
  box(g,.45,.022,.15,'#d8dccc',0,.013,.23);
  for(let row=0;row<3;row++)for(let i=0;i<8;i++)box(g,.035,.006,.025,'#a0b0a5',-.17+i*.047,.027,.18+row*.035);
  box(g,.055,.028,.085,'#637b6d',.31,.021,.23);
  for(let i=0;i<3;i++)box(g,.05,.04+i*.035,.004,['#507d68','#d6b66e','#c57659'][i],-.13+i*.12,.19,-.031);
}
function shelf(g,filled=true) {
  box(g,1.15,1.7,.36,C.oak,0,.85,-.025);
  box(g,1.03,1.56,.31,C.light,0,.85,.045);
  for(let row=0;row<4;row++) {
    box(g,1.1,.055,.38,C.oak,0,.13+row*.43,.04);
    if(filled)for(let col=0;col<7;col++) {
      const x=-.43+col*.14,h=.22+(col%3)*.035;
      box(g,.10,h,.23,[C.cream,C.jade,C.terra,C.navy][(row+col)%4],x,.17+row*.43+h/2,.09);
      box(g,.052,.035,.008,C.paper,x,.25+row*.43,.21);
    }
  }
}
function counter(g,sink=false) {
  box(g,1.4,.78,.59,C.jade,0,.39,0);box(g,1.49,.075,.67,C.cream,0,.82,0);
  for(const x of [-.35,.35]){box(g,.64,.66,.025,C.dark,x,.4,.309);box(g,.23,.025,.035,C.light,x,.62,.334);}
  if(sink){box(g,.52,.018,.36,C.metal,.19,.862,0);box(g,.42,.022,.27,'#657f78',.19,.866,0);curve(g,[[.19,.87,-.21],[.19,1.13,-.21],[.19,1.14,-.02],[.19,1.02,.02]],.018,C.metal);}
}
function tree(g,flowers=false) {
  cylinder(g,.105,.17,1.45,C.oak,0,.725,0);
  rod(g,[0,.8,0],[.4,1.6,.1],.065,C.oak);rod(g,[0,1,0],[-.4,1.7,-.2],.065,C.oak);
  for(const [x,y,z,r] of [[0,2,0,.68],[-.4,1.79,-.1,.48],[.45,1.85,.1,.46],[.05,2.33,-.05,.4],[.1,1.9,.4,.4]])ball(g,r,r*.84,r,flowers ? '#b5b99a' : C.leaf,x,y,z);
  if(flowers)for(let i=0;i<14;i++)flower(g,Math.sin(i*2.4)*.5,1.8+(i%3)*.18,Math.cos(i*2.4)*.5,.095,'#e7aaa2');
}
function bench(g) {
  for(let i=0;i<3;i++)box(g,1.55,.055,.11,C.light,0,.44,-.14+i*.13);
  for(let i=0;i<3;i++)box(g,1.55,.10,.055,C.light,0,.65+i*.12,-.21);
  for(const x of [-.6,.6]){box(g,.065,.43,.35,C.dark,x,.215,0);rod(g,[x,.44,-.20],[x,.95,-.22],.026,C.dark);}
}
function bed(g,bunk=false) {
  const tier=y=>{box(g,.88,.11,1.8,C.metal,0,y,0);box(g,.79,.15,1.68,C.cream,0,y+.13,0);box(g,.74,.07,.8,C.jade,0,y+.24,.37);box(g,.56,.13,.34,C.paper,0,y+.25,-.56);};
  tier(.35);legs(g,.8,1.66,bunk ? 1.75 : .35,C.metal);
  if(bunk){tier(1.45);for(let i=0;i<5;i++)rod(g,[.49,.2+i*.28,-.4],[.49,.2+i*.28,.1],.025,C.metal);rod(g,[.49,.1,-.4],[.49,1.8,-.4],.026,C.metal);rod(g,[.49,.1,.1],[.49,1.8,.1],.026,C.metal);}
}
export const catalog=[
  ['floor_oak','Sàn gỗ','architecture'],['floor_tile','Gạch văn phòng','architecture'],['floor_grass','Ô cỏ','architecture'],['path_stone','Lối đi lát đá','architecture'],
  ['wall_solid','Tường kem','architecture'],['wall_window','Tường cửa sổ','architecture'],['glass_partition','Vách kính','architecture'],['door','Cửa văn phòng','architecture'],['glass_door','Cửa kính văn phòng','architecture'],
  ['reception_desk','Quầy lễ tân','office'],['workstation','Bàn làm việc','office'],['computer','Máy tính & bàn phím','office'],['office_chair','Ghế xoay','office'],['visitor_chair','Ghế khách','office'],
  ['executive_chair','Ghế quản lý','office'],['conference_chair','Ghế phòng họp','office'],['lounge_chair','Ghế tiếp khách','office'],
  ['sofa','Sofa tiếp khách','office'],['lounge_sofa','Sofa tiếp khách cao cấp','office'],['coffee_table','Bàn trà','office'],['meeting_table','Bàn họp','office'],['whiteboard','Bảng trắng','office'],['cabinet','Tủ ngăn kéo','office'],
  ['executive_desk','Bàn giám đốc gỗ óc chó','office'],['executive_credenza','Tủ tài liệu giám đốc','office'],
  ['executive_bookcase','Kệ sách trưng bày','office'],['executive_coffee_table','Bàn trà đá sáng','office'],
  ['executive_floor_lamp','Đèn đứng mạ đồng','decor'],['executive_rug','Thảm phòng giám đốc','decor'],
  ['executive_wall_art','Tranh trang trí phòng giám đốc','decor'],['executive_globe','Quả địa cầu trưng bày','decor'],
  ['archive_shelf','Kệ hồ sơ','office'],['locker','Tủ cá nhân','office'],['printer','Máy in','office'],['office_sign','Biển Kế toán chill','office'],['wall_clock','Đồng hồ','office'],['board_chart','Bảng biểu đồ','office'],
  ['potted_plant','Cây để bàn','decor'],['tall_plant','Cây nội thất','decor'],['hanging_plant','Cây treo','decor'],['filing_tray','Khay hồ sơ','office'],['documents','Chồng chứng từ','office'],['calculator','Máy tính cầm tay','office'],['desk_lamp','Đèn bàn','office'],['pen_cup','Hộp bút','office'],['bin','Thùng rác','office'],
  ['water_dispenser','Cây nước','pantry'],['coffee_machine','Máy cà phê','pantry'],['refrigerator','Tủ lạnh','pantry'],['pantry_counter','Tủ bếp','pantry'],['pantry_table','Bàn ăn','pantry'],['stool','Ghế đẩu','pantry'],['mug','Cốc cà phê','pantry'],['bowl','Bát ăn','pantry'],['vending_machine','Máy bán hàng','pantry'],['sink','Bồn rửa','pantry'],['microwave','Lò vi sóng','pantry'],
  ['tree_deciduous','Cây bóng mát','garden'],['tree_flower','Cây hoa','garden'],['hedge','Hàng bụi cây','garden'],['planter_flowers','Bồn hoa','garden'],['tulip_bed','Luống hoa tulip','garden'],['tulip_sign','Biển vườn tulip','garden'],['koi_sign','Biển hồ cá koi','garden'],['koi_lantern','Đèn đá hồ cá','garden'],['bench','Ghế công viên','garden'],['picnic_table','Bàn dã ngoại','garden'],['fountain','Đài phun nước','garden'],['street_lamp','Đèn sân vườn','garden'],['bike_rack','Giá xe đạp','garden'],['bicycle','Xe đạp','garden'],['fence','Hàng rào','garden'],['gate','Cổng khuôn viên','garden'],
  ['swings','Xích đu','playground'],['slide','Cầu trượt','playground'],['sandbox','Bãi cát','playground'],['climbing_frame','Khung leo','playground'],['seesaw','Bập bênh','playground'],['roundabout','Mâm xoay','playground'],['pergola','Giàn nghỉ','garden'],['pond','Hồ sen','garden'],
  ['tet_lantern','Đèn lồng Tết','tet'],['tet_apricot','Mai vàng','tet'],['tet_peach','Đào hồng','tet'],['tet_kumquat','Quất cảnh','tet'],
  ['prison_bed','Giường tầng','prison'],['prison_bars','Song sắt','prison'],['prison_toilet','Bồn vệ sinh','prison'],['prison_sink','Chậu rửa','prison'],['prison_door','Cửa nhà tù','prison'],['prison_stool','Ghế phòng giam','prison'],['broom','Chổi công ích','prison'],['dustpan','Hót rác','prison'],['book','Sổ kế toán','decor'],['traffic_cone','Cọc cảnh báo','garden'],['backpack','Túi đi làm','decor']
].map(([id,label,category])=>({id,label,category})).concat(collectionCatalog,tetCatalog,expansionCatalog,featureCatalog);

export function createProp(id) {
  if(id.startsWith('feature_'))return createFeatureProp(id);
  if(id.startsWith('studio_'))return createExpansionProp(id);
  if(id.startsWith('extra_tet_'))return createTetProp(id);
  if(id.startsWith('extra_'))return createCollectionProp(id);
  const g=group(null,'Prop_'+id);
  switch(id) {
    case 'floor_oak':box(g,1,.10,1,C.light,0,-.05,0);for(let i=0;i<4;i++)cube(g,.012,.004,.97,'#c19c69',-.36+i*.24,.003,0);break;
    case 'floor_tile':box(g,.99,.10,.99,C.cream,0,-.05,0);break;
    case 'floor_grass':box(g,1,.12,1,C.grass,0,-.06,0);break;
    case 'path_stone':for(let x=0;x<2;x++)for(let z=0;z<2;z++)box(g,.47,.075,.47,C.stone,x*.5-.25,-.008,z*.5-.25);break;
    case 'wall_solid':box(g,1,2.35,.12,C.cream,0,1.175,0);box(g,1,.12,.15,C.oak,0,.06,0);box(g,1,.08,.15,C.light,0,2.35,0);break;
    case 'wall_window':
      box(g,1,.77,.14,C.cream,0,.385,0);box(g,1,.40,.14,C.cream,0,2.16,0);
      for(const x of [-.46,.46])box(g,.08,1.4,.14,C.cream,x,1.45,0);
      box(g,.8,1.15,.025,material('#bed3c9',{transparent:true,opacity:.38,depthWrite:false,roughness:.22}),0,1.4,0);for(const y of [.83,1.4,1.97])box(g,.86,.04,.08,C.oak,0,y,.03);box(g,.035,1.17,.08,C.oak,0,1.4,.03);break;
    case 'glass_partition':
      box(g,.94,2.12,.025,material('#bbd0c5',{transparent:true,opacity:.23,depthWrite:false,roughness:.2}),0,1.08,0);for(const x of [-.49,.49])box(g,.04,2.3,.07,C.dark,x,1.15,0);
      for(const y of [.03,1.12,2.28])box(g,1,.035,.07,C.dark,0,y,0);break;
    case 'door':box(g,.92,2.18,.09,C.jade,0,1.09,0);box(g,.68,1.34,.02,'#bdd1c6',0,1.30,.055);box(g,.13,.035,.055,C.yellow,.29,.94,.085);break;
    case 'glass_door':
      box(g,.92,.11,.08,C.jade,0,.06,0);box(g,.92,.11,.08,C.jade,0,2.11,0);
      for(const x of [-.43,.43])box(g,.07,2.05,.08,C.jade,x,1.09,0);
      box(g,.80,1.96,.028,material('#a5cec4',{transparent:true,opacity:.37,depthWrite:false,roughness:.18}),0,1.09,0);
      box(g,.14,.035,.06,C.yellow,.28,.99,.07);
      break;
    case 'reception_desk':
      box(g,2.55,.97,.72,C.oak,0,.485,0);box(g,2.66,.10,.82,C.cream,0,1.02,0);box(g,1.78,.55,.025,C.jade,0,.55,.375);label(g,'Kế toán chill',1.32,.22,C.paper,C.jade,0,.56,.393);break;
    case 'workstation':
      box(g,1.42,.085,.76,C.light,0,.88,0);box(g,.37,.77,.64,C.cream,-.45,.385,0);for(const y of [.23,.48,.68]){box(g,.31,.014,.014,'#b1a68a',-.45,y,.327);box(g,.10,.019,.024,C.metal,-.45,y+.06,.344);}
      for(const z of [-.29,.29])box(g,.065,.84,.065,C.oak,.56,.42,z);break;
    case 'executive_desk':
      softBox(g,3.25,.16,1.20,'#604c3c',0,.81,0,.075);
      softBox(g,3.12,.045,1.07,'#d6b989',0,.91,0,.018);
      softBox(g,2.28,.012,.68,'#315c50',0,.944,.08,.009);
      for(const x of [-1.22,1.22]){
        softBox(g,.63,.72,.97,'#715641',x,.37,-.015,.025);
        for(let row=0;row<3;row++){
          box(g,.54,.18,.027,'#876747',x,.22+row*.205,.485);
          box(g,.20,.015,.035,'#d7b779',x,.24+row*.205,.508);
        }
      }
      softBox(g,1.72,.54,.055,'#355c4f',0,.48,-.53,.018);
      box(g,1.64,.018,.07,'#c6a36b',0,.70,-.555);
      break;
    case 'executive_credenza':
      softBox(g,2.30,.84,.68,'#755841',0,.46,0,.035);
      softBox(g,2.39,.085,.75,'#e1c8a1',0,.91,0,.028);
      for(const x of [-.73,0,.73]){
        softBox(g,.68,.66,.025,'#386252',x,.46,.355,.018);
        box(g,.16,.025,.035,'#dbba78',x+.21,.50,.38);
      }
      for(const x of [-1.04,1.04])box(g,.08,.12,.55,'#ba986b',x,.08,0);
      cylinder(g,.16,.19,.10,'#a57a56',-.80,1.00,0);
      for(let i=0;i<5;i++)ball(g,.12,.19,.10,i%2 ? '#708d69' : '#557e5e',-.80+Math.sin(i*2.4)*.12,1.19+Math.cos(i*2.4)*.08,Math.cos(i*1.8)*.11);
      cylinder(g,.13,.14,.06,'#c7a66d',.73,1.01,0);rod(g,[.73,1.04,0],[.73,1.30,0],.025,'#c7a66d');
      ball(g,.12,.12,.12,'#d8b677',.73,1.39,0);
      break;
    case 'executive_bookcase':
      box(g,1.53,1.98,.065,'#315a4d',0,1.04,-.245);
      for(const x of [-.78,.78])box(g,.11,2.12,.57,'#71533e',x,1.06,0);
      box(g,1.65,.095,.57,'#71533e',0,.047,0);
      for(let row=0;row<4;row++){
        box(g,1.53,.055,.54,'#dab47e',0,.22+row*.47,0);
        if(row===2){cylinder(g,.15,.15,.075,'#d2aa6d',-.40,1.24,.08);ball(g,.12,.15,.12,'#e3c992',-.40,1.44,.08);}
        for(let col=0;col<(row===2 ? 5 : 9);col++){
          const x=(row===2 ? -.08 : -.60)+col*.14,h=.22+(col%3)*.055;
          box(g,.105,h,.28,['#ead8b8','#557b65','#b57e64','#394f58'][((row*3)+col)%4],x,.27+row*.47+h/2,.02);
          box(g,.055,.014,.012,'#d4bd8c',x,.34+row*.47,.165);
        }
      }
      box(g,1.69,.07,.59,'#d1ad74',0,2.13,0);
      for(const x of [-.78,.78])box(g,.025,2.02,.045,'#caa26a',x,1.06,.29);
      break;
    case 'executive_coffee_table':
      softBox(g,1.70,.085,.96,'#eee5d0',0,.51,0,.075);
      box(g,1.60,.035,.86,'#c7a573',0,.445,0);
      for(const x of [-.66,.66])for(const z of [-.31,.31])box(g,.038,.43,.038,'#b29468',x,.23,z);
      box(g,1.39,.035,.74,'#9f7956',0,.19,0);
      cylinder(g,.11,.11,.12,'#f2dfb8',-.31,.60,.06);cylinder(g,.09,.09,.006,'#76553f',-.31,.665,.06);
      break;
    case 'executive_floor_lamp':
      cylinder(g,.24,.24,.055,'#b79a70',0,.03,0);
      cylinder(g,.027,.032,1.55,'#c6a56d',0,.79,0);
      mesh(g,new THREE.CylinderGeometry(.16,.28,.30,20),'#f5e4c2',[0,1.64,0]);
      cylinder(g,.17,.17,.035,'#bd9b68',0,1.81,0);
      break;
    case 'executive_globe':
      cylinder(g,.23,.23,.06,'#785943',0,.04,0);
      cylinder(g,.026,.031,.82,'#c7a36d',0,.46,0);
      ball(g,.28,.28,.28,'#6f9d95',0,1.16,0);
      for(let i=0;i<4;i++){
        const arc=ring(g,.283,.009,'#d7bf86',0,1.16,0);arc.rotation.x=i%2 ? Math.PI/2 : Math.PI*.12;arc.rotation.y=i*Math.PI/4;
      }
      ball(g,.08,.08,.045,'#c1c79f',-.09,1.23,.255);
      break;
    case 'executive_rug':
      softBox(g,4.40,.018,2.80,'#294d47',0,.012,0,.025);
      for(const z of [-1.24,1.24])box(g,4.05,.009,.035,'#d4b47b',0,.026,z);
      for(const x of [-2.01,2.01])box(g,.035,.009,2.47,'#d4b47b',x,.026,0);
      for(const x of [-1.48,-.76,0,.76,1.48])for(const z of [-.87,.87]){
        const ornament=box(g,.17,.009,.17,'#7da18a',x,.028,z);ornament.rotation.y=Math.PI/4;
      }
      break;
    case 'executive_wall_art':
      softBox(g,2.10,1.28,.075,'#b69260',0,1.49,0,.025);
      box(g,1.96,1.13,.025,'#f4e9d2',0,1.49,.053);
      box(g,1.76,.93,.012,'#315a50',0,1.49,.073);
      ball(g,.17,.17,.018,'#dcb879',.48,1.75,.083);
      for(let i=0;i<5;i++){
        const start=-.75+i*.37;
        curve(g,[[start,1.15,.092],[start+.12,1.49+(i%2)*.08,.092],[start+.25,1.73,.092]],.029,i%2 ? '#a8b38a' : '#e0c99b');
      }
      break;
    case 'computer':computer(g);break;
    case 'office_chair':chair(g,true);break;
    case 'visitor_chair':chair(g);break;
    case 'executive_chair':premiumChair(g,id);break;
    case 'conference_chair':premiumChair(g,id);break;
    case 'lounge_chair':premiumChair(g,id);break;
    case 'sofa':box(g,1.8,.25,.72,C.jade,0,.34,0);box(g,1.8,.55,.18,C.jade,0,.61,-.31);for(const x of [-.88,.88])box(g,.18,.4,.74,C.dark,x,.52,0);for(const x of [-.42,.42])box(g,.78,.12,.53,'#77977a',x,.5,.03);legs(g,1.5,.55,.22);break;
    case 'lounge_sofa':premiumSofa(g);break;
    case 'coffee_table':cylinder(g,.53,.53,.07,C.light,0,.48,0);for(let i=0;i<3;i++){const a=i*Math.PI*2/3;rod(g,[Math.cos(a)*.26,.46,Math.sin(a)*.26],[Math.cos(a)*.36,.03,Math.sin(a)*.36],.035,C.oak);}break;
    case 'meeting_table':box(g,2.5,.09,1.1,C.light,0,.83,0);legs(g,2.0,.74,.80);break;
    case 'whiteboard':box(g,1.65,1.05,.07,C.metal,0,1.33,0);box(g,1.53,.94,.015,C.paper,0,1.33,.047);for(const x of [-.57,.57])rod(g,[x,.05,-.2],[x,.9,0],.025,C.metal);for(let i=0;i<3;i++){box(g,.24,.07,.005,[C.jade,C.yellow,C.terra][i],-.45+i*.42,1.45,.06);box(g,.45,.016,.005,'#a1afa2',-.25+i*.3,1.1,.06);}break;
    case 'cabinet':box(g,.75,.85,.47,C.cream,0,.425,0);for(let i=0;i<3;i++){box(g,.65,.21,.035,'#e4d5b7',0,.17+i*.25,.25);box(g,.2,.025,.025,C.metal,0,.2+i*.25,.28);}break;
    case 'archive_shelf':shelf(g);break;
    case 'locker':for(const x of [-.23,.23]){box(g,.44,1.7,.44,C.jade,x,.85,0);box(g,.37,1.57,.025,'#6f9179',x,.85,.233);box(g,.03,.13,.025,C.yellow,x+.10,.95,.257);for(let i=0;i<3;i++)box(g,.22,.018,.008,C.dark,x,1.45+i*.05,.25);}break;
    case 'printer':box(g,.59,.39,.47,C.cream,0,.23,0);box(g,.49,.065,.32,'#637c71',0,.46,-.035);box(g,.44,.04,.10,C.dark,0,.3,.24);box(g,.31,.015,.23,C.paper,0,.28,.3);box(g,.11,.035,.05,'#7fa899',.17,.442,.14);break;
    case 'office_sign':box(g,2.4,.85,.10,C.jade,0,.48,0);label(g,'Kế toán chill',2.05,.35,C.paper,C.jade,0,.5,.062);legs(g,2.0,.06,.12,C.oak);break;
    case 'wall_clock':{const face=cylinder(g,.28,.28,.045,C.cream,0,.30,0);face.rotation.x=Math.PI/2;const rim=ring(g,.28,.018,C.oak,0,.3,.03);rod(g,[0,.3,.04],[0,.48,.04],.01,C.dark);rod(g,[0,.3,.04],[.13,.26,.04],.01,C.dark);for(let i=0;i<12;i++)ball(g,.009,.009,.006,C.dark,Math.sin(i*Math.PI/6)*.23,.3+Math.cos(i*Math.PI/6)*.23,.033);break;}
    case 'board_chart':box(g,1.1,.72,.04,C.oak,0,.4,0);box(g,1.03,.65,.016,C.paper,0,.4,.03);for(let i=0;i<4;i++)box(g,.13,.13+i*.10,.012,[C.jade,C.yellow,C.terra,C.navy][i],-.32+i*.22,.2+i*.05,.045);break;
    case 'potted_plant':plant(g,.7);break;
    case 'tall_plant':plant(g,1.65);break;
    case 'hanging_plant':plant(g,.8);for(let i=0;i<3;i++){const a=i*Math.PI*2/3;rod(g,[Math.cos(a)*.14,.2,Math.sin(a)*.14],[0,.85,0],.008,C.oak);}break;
    case 'filing_tray':for(let i=0;i<3;i++){box(g,.30,.025,.37,C.metal,0,.04+i*.095,0);box(g,.27,.022,.31,C.paper,0,.065+i*.095,.01);}for(const x of [-.15,.15])box(g,.018,.25,.37,C.metal,x,.14,0);break;
    case 'documents':for(let i=0;i<4;i++){box(g,.33,.04,.25,[C.paper,C.jade,C.cream,C.terra][i],0,.02+i*.045,0);box(g,.22,.003,.008,'#aab1a2',0,.043+i*.045,.04);}break;
    case 'calculator':box(g,.18,.032,.26,C.jade,0,.025,0);box(g,.14,.008,.05,'#b8c7a6',0,.045,-.075);for(let x=0;x<3;x++)for(let z=0;z<4;z++)box(g,.03,.014,.023,C.cream,-.052+x*.052,.046,-.02+z*.038);break;
    case 'desk_lamp':cylinder(g,.12,.12,.025,C.jade,0,.013,0);rod(g,[0,.03,0],[0,.35,-.05],.02,C.metal);rod(g,[0,.35,-.05],[.13,.43,.02],.018,C.metal);cylinder(g,.065,.115,.10,C.jade,.13,.42,.02);break;
    case 'pen_cup':cylinder(g,.06,.055,.14,C.terra,0,.07,0);for(let i=0;i<5;i++)rod(g,[Math.sin(i)*.035,.05,Math.cos(i)*.035],[Math.sin(i)*.04,.22+(i%2)*.03,Math.cos(i)*.04],.007,[C.jade,C.navy,C.yellow][i%3]);break;
    case 'bin':cylinder(g,.17,.13,.36,C.metal,0,.18,0);cylinder(g,.14,.14,.01,'#536454',0,.36,0);break;
    case 'water_dispenser':box(g,.40,.85,.37,C.cream,0,.425,0);box(g,.31,.30,.015,C.navy,0,.58,.20);cylinder(g,.15,.15,.34,'#9dc7c4',0,1.04,0);for(const x of [-.07,.07])ball(g,.025,.025,.025,x<0 ? C.terra : C.water,x,.62,.23);break;
    case 'coffee_machine':box(g,.41,.45,.34,C.navy,0,.225,0);box(g,.32,.16,.018,C.metal,0,.30,.18);box(g,.28,.02,.21,C.dark,0,.08,.16);for(const x of [-.09,.09])cylinder(g,.015,.015,.065,C.metal,x,.21,.21);box(g,.16,.065,.012,'#9fbba7',0,.37,.19);break;
    case 'refrigerator':box(g,.72,1.70,.65,C.cream,0,.85,0);box(g,.65,.43,.035,'#e0d4b9',0,1.42,.34);box(g,.65,1.04,.035,'#e5d9c0',0,.63,.34);box(g,.035,.24,.045,C.metal,.24,1.32,.38);box(g,.035,.32,.045,C.metal,.24,.9,.38);box(g,.14,.11,.008,C.yellow,-.14,1.18,.364);break;
    case 'pantry_counter':counter(g);break;
    case 'sink':counter(g,true);break;
    case 'pantry_table':cylinder(g,.72,.72,.075,C.light,0,.79,0);legs(g,.8,.8,.75);break;
    case 'stool':cylinder(g,.23,.23,.07,C.light,0,.45,0);legs(g,.28,.28,.42,C.oak);for(const z of [-.14,.14])rod(g,[-.14,.18,z],[.14,.18,z],.02,C.oak);break;
    case 'mug':cylinder(g,.08,.07,.16,C.cream,0,.08,0);cylinder(g,.07,.07,.006,'#674c38',0,.163,0);{const handle=ring(g,.045,.014,C.cream,.09,.09,0);handle.rotation.y=Math.PI/2;}break;
    case 'bowl':mesh(g,new THREE.LatheGeometry([new THREE.Vector2(.03,0),new THREE.Vector2(.08,.025),new THREE.Vector2(.14,.13)],20),C.cream);cylinder(g,.127,.127,.008,'#e6bf72',0,.115,0);break;
    case 'vending_machine':box(g,.81,1.7,.64,C.jade,0,.85,0);box(g,.57,1.08,.04,C.navy,-.045,1.04,.34);for(let row=0;row<3;row++)for(let col=0;col<3;col++)cylinder(g,.045,.045,.12,[C.terra,C.yellow,C.cream][col],-.23+col*.17,.69+row*.28,.40);box(g,.15,.08,.04,C.yellow,.22,.36,.35);box(g,.46,.13,.05,C.dark,-.05,.22,.35);break;
    case 'microwave':box(g,.55,.31,.38,C.cream,0,.155,0);box(g,.38,.21,.018,C.navy,-.055,.16,.20);box(g,.035,.16,.03,C.metal,.18,.16,.22);break;
    case 'tree_deciduous':tree(g);break;
    case 'tree_flower':tree(g,true);break;
    case 'hedge':box(g,1.2,.47,.43,C.leaf,0,.28,0);for(let i=0;i<4;i++)ball(g,.24,.19,.23,C.lime,-.44+i*.3,.49,0);break;
    case 'planter_flowers':box(g,1.25,.25,.50,C.cream,0,.125,0);box(g,1.14,.03,.39,'#81744e',0,.25,0);for(let i=0;i<7;i++){const x=-.48+i*.16;rod(g,[x,.26,0],[x,.48,0],.008,C.leaf);flower(g,x,.49,(i%2)*.12-.06,.08,i%3 ? C.yellow : '#e1a1a1');}break;
    case 'tulip_bed':
      box(g,1.38,.20,2.55,'#e6d6b8',0,.10,0);box(g,1.20,.035,2.36,'#755d45',0,.21,0);
      for(let row=0;row<5;row++)for(let col=0;col<3;col++){
        const x=(col-1)*.34,z=(row-2)*.45+(col%2)*.09,h=.42+(row+col)%3*.045;
        rod(g,[x,.23,z],[x,h,z],.014,'#5c8a59');
        for(const side of [-1,1]){
          const leaf=ball(g,.10,.035,.045,'#6d9c63',x+side*.055,.32,z);leaf.rotation.z=side*.35;
        }
        const color=['#e85e71','#f4b445','#e9a8b5','#d75e55'][((row*3+col)*7)%4];
        for(const side of [-1,0,1])ball(g,.052,.105,.052,color,x+side*.039,h+.025,z);
        ball(g,.055,.036,.055,'#f5d28f',x,h-.02,z);
      }
      break;
    case 'tulip_sign':
      for(const x of [-.65,.65])box(g,.065,1.25,.07,C.oak,x,.625,0);
      box(g,1.52,.40,.10,C.jade,0,1.17,0);label(g,'VƯỜN TULIP',1.4,.27,C.paper,C.jade,0,1.17,.061);
      break;
    case 'koi_sign':
      for(const x of [-.69,.69])box(g,.07,1.35,.07,'#9d7955',x,.675,0);
      box(g,1.65,.48,.10,'#315d55',0,1.24,0);
      label(g,'HỒ CÁ KOI',1.50,.30,C.paper,'#315d55',0,1.25,.062);
      for(const x of [-.69,.69])ball(g,.06,.06,.06,'#d6b57c',x,1.4,0);
      break;
    case 'koi_lantern':
      box(g,.48,.10,.48,'#b9b8a4',0,.05,0);box(g,.27,.68,.27,'#c8c4aa',0,.42,0);
      box(g,.64,.09,.64,'#b8ae91',0,.81,0);
      box(g,.53,.42,.53,'#eee0b3',0,1.06,0);
      for(const x of [-.25,.25])for(const z of [-.25,.25])box(g,.055,.44,.055,'#9e987e',x,1.06,z);
      box(g,.66,.08,.66,'#aba48a',0,1.31,0);
      {const cap=mesh(g,new THREE.ConeGeometry(.44,.24,4),'#8d957f',[0,1.47,0]);cap.rotation.y=Math.PI/4;}
      break;
    case 'bench':bench(g);break;
    case 'picnic_table':box(g,1.85,.10,.80,C.light,0,.76,0);for(const z of [-.70,.70])box(g,1.85,.08,.29,C.light,0,.44,z);for(const x of [-.60,.60]){rod(g,[x,.74,-.23],[x,.04,.73],.055,C.oak);rod(g,[x,.74,.23],[x,.04,-.73],.055,C.oak);}break;
    case 'fountain':cylinder(g,1.10,1.14,.20,C.stone,0,.10,0,32);cylinder(g,.96,.96,.04,C.water,0,.22,0,32);cylinder(g,.20,.28,.60,C.cream,0,.49,0);cylinder(g,.51,.43,.10,C.stone,0,.80,0);cylinder(g,.43,.43,.025,C.water,0,.86,0);for(let i=0;i<8;i++){const a=i*Math.PI/4;curve(g,[[0,.94,0],[Math.cos(a)*.30,1.08,Math.sin(a)*.30],[Math.cos(a)*.66,.26,Math.sin(a)*.66]],.015,'#a7d3cd');}break;
    case 'street_lamp':cylinder(g,.075,.12,.17,C.dark,0,.085,0);cylinder(g,.035,.045,2.25,C.dark,0,1.15,0);box(g,.31,.31,.31,'#f3d99a',0,2.40,0);box(g,.39,.08,.39,C.jade,0,2.59,0);for(const x of [-.16,.16])for(const z of [-.16,.16])box(g,.025,.35,.025,C.dark,x,2.40,z);break;
    case 'bike_rack':for(let i=0;i<4;i++)curve(g,[[i*.38-.57,0,0],[i*.38-.57,.5,0],[i*.38-.38,.5,0],[i*.38-.38,0,0]],.025,C.metal);break;
    case 'bicycle':
      for(const x of [-.5,.5]){const wheel=ring(g,.28,.027,C.dark,x,.30,0);rod(g,[x,.3,-.025],[x,.3,.025],.04,C.metal);for(let i=0;i<6;i++)rod(g,[x,.3,0],[x+Math.sin(i*Math.PI/3)*.25,.3+Math.cos(i*Math.PI/3)*.25,0],.006,C.metal);}
      rod(g,[-.5,.3,0],[-.18,.7,0],.028,C.terra);rod(g,[-.18,.7,0],[.12,.3,0],.028,C.terra);rod(g,[.12,.3,0],[-.5,.3,0],.028,C.terra);rod(g,[.12,.3,0],[.37,.76,0],.028,C.terra);rod(g,[-.18,.7,0],[.37,.76,0],.028,C.terra);rod(g,[.5,.3,0],[.34,.88,0],.025,C.metal);box(g,.26,.055,.17,C.dark,-.20,.78,0);rod(g,[.34,.88,-.14],[.34,.88,.14],.022,C.dark);break;
    case 'fence':for(const x of [-.5,.5])box(g,.09,.87,.09,C.cream,x,.435,0);for(const y of [.31,.67])box(g,1,.065,.065,C.oak,0,y,0);for(let i=0;i<5;i++)box(g,.06,.68,.06,C.oak,-.4+i*.2,.4,0);break;
    case 'gate':for(const x of [-.95,.95]){box(g,.16,1.1,.22,C.cream,x,.55,0);ball(g,.12,.12,.12,C.yellow,x,1.12,0);}box(g,1.75,.13,.1,C.jade,0,.95,0);for(let i=0;i<9;i++)box(g,.05,.83,.05,C.jade,-.78+i*.195,.5,0);break;
    case 'swings':
      for(const x of [-1.15,1.15])for(const z of [-.78,.78])rod(g,[x,0,z],[x,2.65,0],.06,C.oak);rod(g,[-1.30,2.65,0],[1.30,2.65,0],.075,C.oak);
      for(const [index,x] of [-.48,.48].entries()){const pivot=group(g,index ? 'swingR' : 'swingL',x,2.65,0);box(pivot,.62,.055,.37,C.jade,0,-2.10,0);for(const side of [-1,1])rod(pivot,[side*.28,-2.10,0],[side*.28,0,0],.013,C.metal);}break;
    case 'slide':
      for(const x of [-.38,.38])for(const z of [-.32,.32])box(g,.09,1.6,.09,C.oak,x,.8,z-.5);box(g,.95,.12,.95,C.light,0,1.2,-.5);
      {const roof=mesh(g,new THREE.ConeGeometry(.78,.50,4),C.terra,[0,2.05,-.5]);roof.rotation.y=Math.PI/4;}
      for(let i=0;i<5;i++)box(g,.62,.045,.10,C.jade,0,.12+i*.22,-1.01);
      for(const x of [-.34,.34])rod(g,[x,0,-1.05],[x,1.2,-1.05],.025,C.jade);
      {const slide=box(g,.69,.065,2.10,C.yellow,0,.66,.58);slide.rotation.x=.56;for(const x of [-.33,.33]){const rail=box(g,.06,.14,2.1,C.terra,x,.72,.58);rail.rotation.x=.56;}}break;
    case 'sandbox':box(g,2.20,.20,1.8,C.light,0,.10,0);box(g,1.99,.08,1.59,'#e5ce9b',0,.22,0);for(let i=0;i<3;i++){cylinder(g,.13,.18,.20+i*.10,'#d6b77b',-.48+i*.42,.32+i*.05,0);mesh(g,new THREE.ConeGeometry(.16,.14,12),C.terra,[-.48+i*.42,.48+i*.1,0]);}cylinder(g,.08,.06,.13,C.jade,.62,.32,.45);break;
    case 'climbing_frame':
      for(const x of [-.6,.6])for(const z of [-.45,.45])box(g,.07,1.8,.07,C.oak,x,.9,z);
      box(g,1.13,1.72,.07,'#b0b7a2',0,.87,-.45);for(let i=0;i<12;i++)ball(g,.075,.045,.055,[C.jade,C.terra,C.yellow][i%3],Math.sin(i*2.1)*.43,.17+(i%5)*.3,-.38);
      for(let i=0;i<6;i++)rod(g,[-.6,.2+i*.28,.45],[.6,.2+i*.28,.45],.025,C.jade);break;
    case 'seesaw':
      mesh(g,new THREE.ConeGeometry(.34,.5,3),C.jade,[0,.25,0]);{const pivot=group(g,'beamPivot',0,.59,0);box(pivot,2.3,.09,.20,C.light);for(const x of [-.93,.93]){box(pivot,.37,.055,.40,C.terra,x,.075,0);const gripX=x-Math.sign(x)*.27;rod(pivot,[gripX,.03,0],[gripX,.4325,0],.025,C.dark);rod(pivot,[gripX,.4325,-.15],[gripX,.4325,.15],.025,C.dark);}}break;
    case 'roundabout':cylinder(g,.88,.88,.15,C.jade,0,.19,0);for(let i=0;i<4;i++){const a=i*Math.PI/2,x=Math.cos(a)*.56,z=Math.sin(a)*.56;rod(g,[x,.27,z],[x,.77,z],.025,C.yellow);rod(g,[x,.77,z],[0,.77,0],.025,C.yellow);}cylinder(g,.07,.07,.65,C.oak,0,.47,0);break;
    case 'pergola':for(const x of [-1.4,1.4])for(const z of [-1,1])box(g,.12,2.3,.12,C.oak,x,1.15,z);for(let i=0;i<8;i++)box(g,.10,.14,2.6,C.light,-1.4+i*.4,2.35,0);for(const z of [-1,1])box(g,3.2,.15,.14,C.oak,0,2.25,z);break;
    case 'pond':ball(g,1.45,.07,.9,C.stone,0,.05,0);ball(g,1.30,.025,.76,C.water,0,.10,0);for(let i=0;i<6;i++){const x=Math.sin(i*2.6)*.83,z=Math.cos(i*2.6)*.43;cylinder(g,.15,.15,.018,C.leaf,x,.13,z,20);if(i%2)flower(g,x,.17,z,.075,'#e6b4a9');}break;
    case 'tet_lantern':ball(g,.19,.26,.19,C.terra,0,.40,0);for(const y of [.15,.65])cylinder(g,.10,.10,.04,C.yellow,0,y,0);rod(g,[0,.66,0],[0,.90,0],.008,C.dark);for(let i=0;i<3;i++)rod(g,[(i-1)*.04,0,0],[(i-1)*.025,.15,0],.009,C.yellow);break;
    case 'tet_apricot':case 'tet_peach':
      cylinder(g,.25,.18,.35,C.terra,0,.175,0);rod(g,[0,.3,0],[0,1.55,0],.045,C.oak);
      for(let i=0;i<12;i++){const a=i*2.4,x=Math.sin(a)*(.20+(i%3)*.12),z=Math.cos(a)*(.20+(i%3)*.12),y=.7+(i%4)*.22;rod(g,[0,.5,0],[x,y,z],.018,C.oak);flower(g,x,y,z,.10,id==='tet_peach' ? '#e2a0a0' : C.yellow);}break;
    case 'tet_kumquat':plant(g,1.7);for(let i=0;i<12;i++)ball(g,.05,.057,.05,'#dd9a47',Math.sin(i*2.4)*.27,.68+(i%3)*.15,Math.cos(i*2.4)*.27);break;
    case 'prison_bed':bed(g,true);break;
    case 'prison_bars':for(let i=0;i<8;i++)cylinder(g,.019,.019,2.3,C.metal,-.7+i*.20,1.15,0);for(const y of [.05,1.14,2.28])box(g,1.6,.055,.06,C.metal,0,y,0);break;
    case 'prison_toilet':ball(g,.23,.27,.31,C.cream,0,.27,0);cylinder(g,.18,.14,.23,C.cream,0,.115,0);{const rim=ring(g,.19,.036,C.paper,0,.47,0);rim.rotation.x=Math.PI/2;rim.scale.y=1.28;}box(g,.36,.40,.17,C.cream,0,.50,-.24);break;
    case 'prison_sink':box(g,.53,.12,.38,C.cream,0,.75,0);box(g,.39,.018,.24,C.metal,0,.82,0);curve(g,[[0,.80,-.13],[0,1.02,-.13],[0,1.04,0],[0,.94,.03]],.014,C.metal);cylinder(g,.04,.04,.69,C.metal,0,.36,0);break;
    case 'prison_door':for(const x of [-.45,.45])box(g,.07,2.20,.10,C.dark,x,1.1,0);for(const y of [.05,2.15])box(g,.95,.08,.10,C.dark,0,y,0);for(let i=0;i<5;i++)cylinder(g,.022,.022,2.10,C.metal,-.34+i*.17,1.1,0);box(g,.17,.12,.035,C.oak,.25,.90,.05);break;
    case 'prison_stool':cylinder(g,.23,.23,.08,C.oak,0,.43,0);legs(g,.28,.28,.4,C.metal);for(const z of [-.14,.14])rod(g,[-.14,.17,z],[.14,.17,z],.018,C.metal);break;
    case 'broom':cylinder(g,.018,.018,1.3,C.oak,0,.78,0);box(g,.35,.24,.10,C.yellow,0,.12,0);break;
    case 'dustpan':box(g,.29,.045,.32,C.jade,0,.03,0);rod(g,[0,.04,-.12],[0,.6,-.14],.017,C.metal);break;
    case 'book':box(g,.27,.065,.34,C.jade,0,.04,0);box(g,.24,.042,.31,C.paper,.008,.04,0);break;
    case 'traffic_cone':box(g,.34,.045,.34,C.dark,0,.023,0);mesh(g,new THREE.ConeGeometry(.14,.47,16),C.terra,[0,.27,0]);cylinder(g,.061,.08,.065,C.paper,0,.31,0);break;
    case 'backpack':box(g,.35,.43,.18,C.terra,0,.24,0);box(g,.24,.18,.06,C.oak,0,.19,.12);curve(g,[[-.1,.43,0],[-.1,.54,0],[.1,.54,0],[.1,.43,0]],.019,C.dark);break;
    default:throw Error('Unknown original prop '+id);
  }
  g.userData={assetId:id,category:catalog.find(a=>a.id===id)?.category,original:true};attachSockets(g,id);if(g.userData.interactionProfile)mergeRigidMeshes(g);return g;
}
