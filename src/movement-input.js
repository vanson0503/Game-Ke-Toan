const movementCodes={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',
  ArrowUp:'arrowup',ArrowLeft:'arrowleft',ArrowDown:'arrowdown',ArrowRight:'arrowright'};
const movementNames=new Set(Object.values(movementCodes));

export function movementKey(event) {
  const code=movementCodes[event.code];
  if(code)return code;
  const key=String(event.key || '').toLowerCase();
  return movementNames.has(key) ? key : null;
}

// Keys follow the map's X/Y axes. Projection is used only to draw the result.
export function mapMovement(keys) {
  const has=(...names)=>names.some(name=>keys.has(name));
  const x=Number(has('d','arrowright'))-Number(has('a','arrowleft'));
  const y=Number(has('s','arrowdown'))-Number(has('w','arrowup'));
  const length=Math.hypot(x,y);
  return length ? {x:x/length,y:y/length} : {x:0,y:0};
}

// Key-up can be lost when focus changes or the browser misses an event.
// Keep a press until the next frame so even a very short tap is registered.
export class MovementInput {
  constructor(firstLease=1500,repeatLease=700) {
    this.firstLease=firstLease;this.repeatLease=repeatLease;
    this.held=new Map();this.pending=new Set();
  }
  press(event,now) {
    const key=movementKey(event);
    if(!key)return false;
    if(!this.held.has(key))this.pending.add(key);
    this.held.set(key,now+(event.repeat ? this.repeatLease : this.firstLease));
    return true;
  }
  release(event) {
    const key=movementKey(event);
    if(key)this.held.delete(key);
  }
  expire(now) {
    for(const [key,until] of this.held)if(now>=until){this.held.delete(key);this.pending.delete(key);}
  }
  takeFrame() {
    const keys=new Set([...this.held.keys(),...this.pending]);
    this.pending.clear();return keys;
  }
  has(key) {return this.held.has(key);}
  get active() {return this.held.size>0;}
  clear() {this.held.clear();this.pending.clear();}
}
