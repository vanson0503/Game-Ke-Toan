export const spriteDirections=['S','SW','W','NW','N','NE','E','SE'];

// Convert a world-space movement vector to the screen-facing sprite direction.
export function directionFromWorld(dx,dy,tw=36,th=18) {
  if(Math.abs(dx)+Math.abs(dy)<1e-8)return null;
  const x=(dx-dy)*tw,y=(dx+dy)*th;
  const index=(Math.round(Math.atan2(-x,y)/(Math.PI/4))+8)%8;
  return spriteDirections[index];
}
export function spriteDirectionRow(facing,rows=spriteDirections) {
  const normalized=({south:'S',north:'N',east:'E',west:'W'})[facing] || facing || 'S';
  const row=rows.indexOf(normalized);
  return row<0 ? 0 : row;
}
export function spriteFrame(sprite,clip,facing,time,offset=0) {
  const animation=sprite.clips[clip] || sprite.clips.idle;
  const col=Math.floor(time*animation.fps/1000+offset)%animation.frames;
  return {x:col*sprite.frame.w,y:spriteDirectionRow(facing,sprite.rows)*sprite.frame.h,
    w:sprite.frame.w,h:sprite.frame.h};
}
