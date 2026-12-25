// Screen-space bounds keep foreground scenery from hiding the player.
export function foregroundOpacity(rect,actor,depth,minimum=.06) {
  if(!rect || depth<=actor.depth+.05)return 1;
  const overlapX=Math.min(rect.x+rect.w,actor.x+actor.w)-Math.max(rect.x,actor.x);
  const overlapY=Math.min(rect.y+rect.h,actor.y+actor.h)-Math.max(rect.y,actor.y);
  if(overlapX<=0 || overlapY<=0)return 1;
  const coverage=Math.min(1,overlapX/16,overlapY/22);
  return 1-(1-minimum)*coverage;
}

// Fade nearby fence sections as the player approaches an entrance or boundary.
export function proximityOpacity(footprint,position,minimum=.06) {
  const dx=Math.max(footprint.x-position.x,0,position.x-footprint.x-footprint.w);
  const dy=Math.max(footprint.y-position.y,0,position.y-footprint.y-footprint.h);
  const distance=Math.hypot(dx,dy);
  const t=Math.max(0,Math.min(1,(distance-.65)/1.7));
  return minimum+(1-minimum)*t*t*(3-2*t);
}
