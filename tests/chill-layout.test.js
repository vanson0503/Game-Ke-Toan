import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {floorRegions,partitionFloor} from '../src/chill-floor.js';
import {chairTarget,roomDoorLabel} from '../src/chill-layout.js';

const read=async name=>JSON.parse(await readFile(new URL('../config/'+name+'.json',import.meta.url),'utf8'));

test('company floor has no overlapping surfaces and covers the office and prison',async()=>{
  const exterior=await read('exterior'),cells=partitionFloor(floorRegions({exterior}));
  for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++) {
    const a=cells[i],b=cells[j];
    assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<1e-6 ||
      Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<1e-6,'overlapping floor');
  }
  const area=kind=>cells.filter(c=>c.kind===kind).reduce((sum,c)=>sum+c.w*c.h,0);
  assert.ok(Math.abs(area('office')-exterior.officeBounds.w*exterior.officeBounds.h)<1e-6);
  assert.ok(Math.abs(area('prison')-exterior.prisonBounds.w*exterior.prisonBounds.h)<1e-6);
  assert.ok(area('grass')>0 && area('path')>0);
});

test('landscaping keeps entrance walks clear and places grass between them',async()=>{
  const exterior=await read('exterior'),regions=floorRegions({exterior});
  const kind=(x,y)=>regions.findLast(r=>x>=r.x && x<r.x+r.w && y>=r.y && y<r.y+r.h)?.kind;
  for(const y of [10,30])for(const x of [44.5,48,51,55.5])
    assert.ok(['path','courtyard'].includes(kind(x,y)),`crosswalk ${x},${y}`);
  for(const y of [21.5,41,55])for(const x of [48,51,55.5])
    assert.ok(['path','courtyard'].includes(kind(x,y)),`bench path ${x},${y}`);
  for(const y of [4,25,37,50]) {
    assert.equal(kind(47,y),'grass');assert.equal(kind(54,y),'grass');
    assert.ok(['path','courtyard'].includes(kind(51,y)),`promenade ${y}`);
  }
  for(const [x,y] of [[59,10],[62,40],[64,48],[78,33],[103.5,38],[79,55]])
    assert.equal(kind(x,y),'grass',`park lawn ${x},${y}`);
  for(const station of exterior.playStations) {
    const x=station.x+station.w/2,y=station.y+station.h/2;
    assert.ok(['coral','blue'].includes(kind(x,y)),station.title);
  }
});

test('office chairs face their assigned tables',async()=>{
  const items=await read('furniture');let count=0;
  for(const chair of items.filter(i=>i.asset==='chair')) {
    const target=chairTarget(chair,items);assert.ok(target,chair.id);
    const {yaw,dx,dy}=target;
    assert.ok(Math.sin(yaw)*dx+Math.cos(yaw)*dy>0,chair.id);count++;
  }
  assert.equal(count,35);
  assert.equal(chairTarget(items.find(item=>item.id==='director-6'),items)?.item.id,'director-0');
  assert.equal(chairTarget(items.find(item=>item.id==='director-8'),items)?.item.id,'director-2');
});

test('work seats and doorway plaques follow the office layout',async()=>{
  const [rooms,items,people]=await Promise.all([read('world'),read('furniture'),read('characters')]);
  for(const room of rooms.rooms) {
    const label=roomDoorLabel(room);
    assert.equal(label.x,room.x+room.door.offset+room.door.size/2);
    assert.equal(label.y,room.y+(room.door.side==='south' ? room.h : 0));
  }
  const seated=people.filter(person=>person.workSeat);
  assert.equal(seated.length,19);
  for(const person of seated) {
    const seat=items.find(item=>item.id===person.workSeat);
    assert.equal(seat?.asset,'chair',person.id);
    assert.ok(Math.hypot(person.x-seat.x-seat.w/2,person.y-seat.y-seat.h/2)<1.4,person.id);
  }
  assert.equal(people.find(person=>person.id==='visitor').playable,false);
  const counts=rooms.rooms.map(room=>people.filter(person=>person.roomId===room.id && person.employee).length);
  assert.deepEqual([...new Set(counts)].sort(),[0,1,2,4]);
  const archive=rooms.rooms.find(room=>room.id==='archive');
  const archiveChair=items.find(item=>item.id==='archive-7');
  const archiveWorker=people.find(person=>person.roomId==='archive');
  const doorwayX=archive.x+archive.door.offset+archive.door.size/2;
  assert.ok(Math.hypot(archiveChair.x+archiveChair.w/2-doorwayX,archiveChair.y+archiveChair.h/2-archive.y)>4);
  assert.ok(Math.hypot(archiveWorker.x-doorwayX,archiveWorker.y-archive.y)>4);
});

test('premium chairs have usable seating profiles',async()=>{
  const profiles=JSON.parse(await readFile(new URL('../assets/chill/interactions.json',import.meta.url),'utf8'));
  for(const id of ['executive_chair','conference_chair','lounge_chair','lounge_sofa']) {
    const profile=profiles.find(item=>item.id===id);
    assert.ok(profile?.seats.length,id);
    assert.ok(profile.height>.48,id);
  }
});
