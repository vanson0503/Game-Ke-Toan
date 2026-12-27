export const tableAssets=new Set(['desk','executive','conference','roundtable','counter','game_table']);
export function roomDoorLabel(room) {
  const door=room.door;
  return {x:room.x+door.offset+door.size/2,
    y:room.y+(door.side==='south' ? room.h : 0)};
}
export function chairTarget(chair,items) {
  const x=chair.x+chair.w/2,y=chair.y+chair.h/2;
  let best=null,score=Infinity;
  for(const item of items) {
    if(!tableAssets.has(item.asset) || item.id.split('-')[0]!==chair.id.split('-')[0])continue;
    const dx=item.x+item.w/2-x,dy=item.y+item.h/2-y;
    const edge=Math.hypot(Math.max(item.x-x,0,x-item.x-item.w),Math.max(item.y-y,0,y-item.y-item.h));
    const cost=edge+Math.hypot(dx,dy)*.08;
    if(cost<score && edge<3){score=cost;best={item,dx,dy};}
  }
  if(!best)return null;
  // Chairs face the nearest edge of the table, keeping side seats perpendicular.
  const t=best.item,dx=x-(t.x+t.w/2),dy=y-(t.y+t.h/2);
  const xGap=Math.abs(dx)-t.w/2,yGap=Math.abs(dy)-t.h/2;
  return {...best,yaw:xGap>yGap ? (dx>0 ? -Math.PI/2 : Math.PI/2) : (dy>0 ? Math.PI : 0)};
}
