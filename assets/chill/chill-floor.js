// One continuous surface per material. Rectangles are partitioned before drawing,
// so rooms, paths and lawns never occupy the same depth plane.
export function floorRegions(config) {
  const e=config.exterior,office=e.officeBounds,prison=e.prisonBounds;
  return [
    {...office,kind:'office'},
    ...e.campusAreas.map(r=>({...r,kind:'grass'})),
    {...office,kind:'office'},
    ...e.campusAreas.filter(r=>r.x<office.w+14).map(r=>({...r,kind:'courtyard'})),
    ...e.groundAreas.map(r=>({...r,kind:({garden_lawn:'grass',garden_path:'path',garden_plaza:'courtyard',garden_rubber_coral:'coral',garden_rubber_blue:'blue'})[r.asset] || 'path'})),
    {...prison,kind:'prison'}
  ];
}

export function partitionFloor(regions) {
  const xs=[...new Set(regions.flatMap(r=>[r.x,r.x+r.w]))].sort((a,b)=>a-b);
  const ys=[...new Set(regions.flatMap(r=>[r.y,r.y+r.h]))].sort((a,b)=>a-b);
  const cells=[];
  for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++) {
    const x=xs[i],y=ys[j],w=xs[i+1]-x,h=ys[j+1]-y,cx=x+w/2,cy=y+h/2;
    const region=regions.findLast(r=>cx>=r.x && cx<r.x+r.w && cy>=r.y && cy<r.y+r.h);
    if(region && w>1e-6 && h>1e-6)cells.push({x,y,w,h,kind:region.kind});
  }
  return cells;
}
