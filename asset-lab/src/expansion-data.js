// Thirty original object families, each with five everyday and five rose finishes.
// Keep this list as the single source for the editor catalog and the 3D models.
export const expansionFamilies=[
  ['work_desk','Bàn làm việc','office',1.55,.75,1.18,'floor',.78],
  ['filing_cabinet','Tủ hồ sơ','office',.95,.55,1.65,'floor'],
  ['monitor_station','Trạm máy tính','office',.75,.48,.58,'surface'],
  ['meeting_chair','Ghế họp','office',.67,.70,1.05,'floor'],
  ['lounge_chair','Ghế thư giãn','office',.80,.80,1.02,'floor'],
  ['sofa','Sofa','office',1.75,.82,1.04,'floor'],
  ['coffee_table','Bàn tiếp khách','office',1.10,.68,.56,'floor',.52],
  ['standing_lamp','Đèn đứng','decor',.55,.55,1.65,'floor'],
  ['desk_organizer','Bộ dụng cụ bàn','office',.52,.38,.42,'surface'],
  ['wall_art','Tranh treo tường','decor',1.10,.16,.84,'wall',null,1.35],
  ['divider','Vách ngăn','office',1.40,.22,1.68,'floor'],
  ['bookcase','Kệ sách','office',1.15,.44,1.80,'floor'],
  ['coffee_bar','Quầy cà phê','pantry',1.45,.70,1.30,'floor',.82],
  ['pastry_case','Tủ bánh','pantry',1.14,.62,1.30,'floor'],
  ['tea_trolley','Xe trà','pantry',.88,.57,1.02,'floor',.78],
  ['dining_table','Bàn ăn','pantry',1.18,.90,.82,'floor',.78],
  ['kitchen_island','Đảo bếp','pantry',1.48,.82,.98,'floor',.91],
  ['vending_kiosk','Máy bán hàng','pantry',.86,.68,1.80,'floor'],
  ['flower_planter','Bồn hoa','garden',1.30,.68,.92,'floor'],
  ['tulip_cluster','Khóm tulip','garden',.88,.76,.82,'floor'],
  ['rose_arch','Cổng hoa','garden',1.92,.68,2.25,'floor'],
  ['park_bench','Ghế công viên','garden',1.55,.72,.93,'floor'],
  ['garden_lamp','Đèn sân vườn','garden',.48,.48,1.78,'floor'],
  ['fountain','Đài phun','garden',1.45,1.45,1.40,'floor'],
  ['picnic_shelter','Chòi dã ngoại','garden',2.15,1.72,2.22,'floor'],
  ['rock_cluster','Tiểu cảnh đá','garden',1.22,.95,.82,'floor'],
  ['swing_set','Xích đu','playground',1.82,1.18,2.08,'floor'],
  ['seesaw','Bập bênh','playground',1.85,.60,.84,'floor'],
  ['slide_set','Cầu trượt','playground',1.35,2.10,1.90,'floor'],
  ['tet_display','Góc trang trí Tết','tet',1.28,.65,1.62,'floor']
];

export const expansionFinishes=[
  ['oak','gỗ sáng',false,'#c99865','#537b66','#efdfc4'],
  ['walnut','gỗ trầm',false,'#855c48','#38574e','#e3c99e'],
  ['jade','xanh ngọc',false,'#9b785e','#4b8d78','#e8dfc8'],
  ['ivory','kem đồng',false,'#c3a06c','#e8dcc4','#b78851'],
  ['garden','hoa lá',false,'#a87859','#64936b','#dfbd72'],
  ['blush','hồng phấn',true,'#cc9b9b','#edc3d0','#fff0e6'],
  ['coral','hồng san hô',true,'#b98078','#e7a6a5','#f8e3cf'],
  ['rosewood','hồng gỗ',true,'#9d6e70','#cf909f','#eed5cb'],
  ['orchid','hồng tím',true,'#927582','#cba9cb','#f0dfe9'],
  ['bloom','hồng hoa',true,'#ba8388','#e9b1bd','#f6e7da']
];

export const expansionCatalog=expansionFamilies.flatMap(([family,label,category,w,d,h,placement,top,anchor])=>
  expansionFinishes.map(([finish,finishLabel,pink],variant)=>({
    id:`studio_${family}_${finish}`,label:`${label} · ${finishLabel}`,category,w,d,h,placement,
    ...(top===undefined || top===null?{}:{top}),...(anchor===undefined?{}:{anchor}),family,variant,pink
  })));
