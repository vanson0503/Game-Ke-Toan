export function buildWalls(rooms) {
  const walls = [];
  for (const room of rooms) {
    for (const side of ['north', 'south', 'west', 'east']) {
      const horizontal = side === 'north' || side === 'south';
      const length = horizontal ? room.w : room.h;
      for (let i = 0; i < length; i++) {
        const door = room.door;
        if (door?.side === side && i >= door.offset && i < door.offset + door.size) continue;
        const x = horizontal ? room.x + i : room.x + (side === 'east' ? room.w : 0);
        const y = horizontal ? room.y + (side === 'south' ? room.h : 0) : room.y + i;
        walls.push({ x, y, x2: x + (horizontal ? 1 : 0), y2: y + (horizontal ? 0 : 1),
          height: side === 'north' || side === 'west' ? 58 : 15, color: room.wall, side, roomId:room.id });
      }
    }
  }
  return walls;
}

// Doorways use the same openings as the collision walls.
export function buildDoorways(rooms) {
  return rooms.filter(r=>r.door && ['north','south'].includes(r.door.side)).map(r=>({
    id:r.id, x:r.x+r.door.offset, y:r.y+(r.door.side==='south' ? r.h : 0),
    width:r.door.size, inward:r.door.side==='south' ? -1 : 1
  }));
}

export function withExterior(world,exterior) {
  return {...world,walkableAreas:exterior.walkableAreas,extraRooms:exterior.extraRooms,
    pond:exterior.koiPond,jailBounds:exterior.prisonBounds,
    obstacles:exterior.props.filter(p=>p.block).map(outdoorFootprint)};
}

// Tile sprites include empty space around their bases. Collide with the base only.
export function outdoorFootprint(p) {
  let fx=0,fy=0,fw=1,fh=1;
  if(/^(courtyard_bench|raised_planter)_[uv]$/.test(p.asset)) {
    const bench=p.asset.startsWith('courtyard_bench');
    const narrow=bench ? .38 : .42,thickness=bench ? .38 : .48;
    if(p.asset.endsWith('_v')) {fx=narrow;fw=thickness;fy=.04;fh=.92;}
    else {fy=narrow;fh=thickness;fx=.04;fw=.92;}
  } else if(/^park_tree(_warm)?$/.test(p.asset)) {
    fx=.29;fy=.29;fw=.42;fh=.42;
  }
  return {x:p.x+p.w*fx,y:p.y+p.h*fy,w:p.w*fw,h:p.h*fh};
}

export function insideRect(x,y,r) {
  return x>=r.x && y>=r.y && x<r.x+r.w && y<r.y+r.h;
}

export function distanceToDoor(x,y,door) {
  return Math.hypot(x-Math.max(door.x,Math.min(x,door.x+door.width)),y-door.y);
}

export function distanceToRect(x, y, rect) {
  return Math.hypot(x - Math.max(rect.x, Math.min(x, rect.x + rect.w)),
    y - Math.max(rect.y, Math.min(y, rect.y + rect.h)));
}

// Match the irregular outline used to draw the water.
export function pondEdge(angle) {return 1+.022*Math.sin(angle*5)+.013*Math.cos(angle*9);}
export const pondRimWidth=.58;
export function pondWaterDistance(x,y,pond) {
  if(!pond)return Infinity;
  const dx=(x-pond.center.x)/pond.waterRadius.x,dy=(y-pond.center.y)/pond.waterRadius.y;
  return (Math.hypot(dx,dy)-pondEdge(Math.atan2(dy,dx)))*Math.min(pond.waterRadius.x,pond.waterRadius.y);
}

export function isBlocked(x, y, world, walls, furniture, radius = 0.19) {
  const right=Math.max(world.width,world.jailBounds ? world.jailBounds.x+world.jailBounds.w : 0);
  if (x < radius || y < radius || x > right - radius || y > world.height - radius) return true;
  if(world.walkableAreas && !world.walkableAreas.some(r=>insideRect(x,y,r)))return true;
  if(pondWaterDistance(x,y,world.pond)<pondRimWidth+radius)return true;
  for (const wall of walls) {
    const px = Math.max(wall.x, Math.min(x, wall.x2));
    const py = Math.max(wall.y, Math.min(y, wall.y2));
    if (Math.hypot(x - px, y - py) < radius) return true;
  }
  return furniture.some(item => !item.passable && distanceToRect(x, y, item) < radius) ||
    (world.obstacles || []).some(item=>distanceToRect(x,y,item)<radius);
}

export function findPath(start, end, world, walls, furniture) {
  const sx = Math.floor(start.x), sy = Math.floor(start.y);
  const ex = Math.floor(end.x), ey = Math.floor(end.y);
  const key = (x, y) => `${x},${y}`;
  const blocked = (x, y) => isBlocked(x + .5, y + .5, world, walls, furniture);
  if (blocked(ex, ey) || blocked(sx, sy)) return [];
  const queue = [[sx, sy]], previous = new Map([[key(sx, sy), null]]);
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    if (x === ex && y === ey) {
      const path = [];
      let current = key(x, y);
      while (current !== null) {
        const [cx, cy] = current.split(',').map(Number);
        path.unshift({ x: cx + .5, y: cy + .5 });
        current = previous.get(current);
      }
      return path;
    }
    for (const [dx, dy] of [[1,0], [0,1], [-1,0], [0,-1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (previous.has(k) || blocked(nx, ny) || isBlocked(x + .5 + dx / 2, y + .5 + dy / 2, world, walls, furniture)) continue;
      previous.set(k, key(x, y));
      queue.push([nx, ny]);
    }
  }
  return [];
}

export function clearWalkSegment(a,b,world,walls,furniture) {
  const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.08));
  for(let i=0;i<=steps;i++) {
    const t=i/steps;
    if(isBlocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,world,walls,furniture))return false;
  }
  return true;
}

// A clicked floor point can be free even when its tile center is occupied.
export function routeToPoint(start,end,world,walls,furniture) {
  if(!Number.isFinite(end.x) || !Number.isFinite(end.y) ||
    isBlocked(start.x,start.y,world,walls,furniture) || isBlocked(end.x,end.y,world,walls,furniture))return [];
  if(clearWalkSegment(start,end,world,walls,furniture))return [{x:end.x,y:end.y}];
  const centers=p=>{
    const result=[];
    for(let x=Math.floor(p.x)-1;x<=Math.floor(p.x)+1;x++)
      for(let y=Math.floor(p.y)-1;y<=Math.floor(p.y)+1;y++) {
        const q={x:x+.5,y:y+.5};
        if(clearWalkSegment(p,q,world,walls,furniture))result.push(q);
      }
    return result.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  };
  for(const a of centers(start).slice(0,3))for(const b of centers(end).slice(0,3)) {
    const path=findPath(a,b,world,walls,furniture);
    if(path.length)return [...path,{x:end.x,y:end.y}];
  }
  return [];
}

// Clicking the koi pond means walking to its bank; the water itself stays blocked.
export function routeToPondShore(start,click,pond,world,walls,furniture) {
  if(!pond || !Number.isFinite(click.x) || !Number.isFinite(click.y) || !insideRect(click.x,click.y,pond))return [];
  const {center,waterRadius}=pond;
  let angle=Math.atan2((click.y-center.y)/waterRadius.y,(click.x-center.x)/waterRadius.x);
  if(Math.hypot(click.x-center.x,click.y-center.y)<.3)
    angle=Math.atan2((start.y-center.y)/waterRadius.y,(start.x-center.x)/waterRadius.x);
  const candidates=[];
  for(let i=0;i<=12;i++)for(const sign of i ? [-1,1] : [1]) {
    const a=angle+sign*i*Math.PI/12,edge=pondEdge(a);
    const margin=(pondRimWidth+.25)/Math.min(waterRadius.x,waterRadius.y);
    candidates.push({x:center.x+waterRadius.x*(edge+margin)*Math.cos(a),
      y:center.y+waterRadius.y*(edge+margin)*Math.sin(a)});
  }
  for(const point of candidates) {
    if(isBlocked(point.x,point.y,world,walls,furniture))continue;
    const route=routeToPoint(start,point,world,walls,furniture);
    if(route.length)return route;
  }
  return [];
}

export function roomAt(x, y, rooms) {
  return rooms.find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
}
