import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { withExterior, buildWalls, isBlocked, findPath, routeToPondShore, routeToPoint, pondEdge, pondWaterDistance, pondRimWidth } from '../src/world.js';
import { beginJail, restoreJail, releaseJail, jailRemaining, formatJailTime, isPrisonPosition, playersInSameArea, choosePrisonSpawn } from '../src/jail.js';
import { OfficeLeisure } from '../src/leisure.js';

const read=async p=>JSON.parse(await readFile(new URL('../config/'+p+'.json',import.meta.url),'utf8'));
const exterior=await read('exterior'),world=withExterior(await read('world'),exterior);
const furniture=await read('furniture'),walls=buildWalls([...world.rooms,...world.extraRooms]);
const valid=p=>!!p && Number.isFinite(p.x) && Number.isFinite(p.y) && !isBlocked(p.x,p.y,world,walls,furniture);

test('courtyard and park connect to the office and every outdoor leisure spot',async()=>{
  const spots=(await read('leisure')).spots;
  for(const p of [...exterior.areas.filter(a=>a.id!=='jail').map(a=>a.destination),...spots]) {
    assert.ok(valid(p),JSON.stringify(p));
    assert.ok(findPath(world.spawn,p,world,walls,furniture).length,JSON.stringify(p));
  }
  const leisure=new OfficeLeisure(await read('leisure'),world,walls,furniture);
  const person={...world.spawn,homeX:world.spawn.x,homeY:world.spawn.y};
  assert.ok(leisure.startTrip(person,spots.find(s=>s.activity==='walk')));
});

test('prison is walkable inside and disconnected from the office',()=>{
  assert.ok(valid(exterior.prisonSpawn));
  assert.ok(findPath(exterior.prisonSpawn,{x:123.5,y:4.5},world,walls,furniture).length);
  assert.equal(findPath(world.spawn,exterior.prisonSpawn,world,walls,furniture).length,0);
  assert.equal(findPath(exterior.prisonSpawn,world.spawn,world,walls,furniture).length,0);
  assert.ok(valid({x:79.5,y:12}));
  assert.ok(findPath(world.spawn,{x:79.5,y:12},world,walls,furniture).length);
  assert.ok(valid({x:89,y:17}));
  assert.ok(findPath(world.spawn,{x:89,y:17},world,walls,furniture).length);
  for(const p of [{x:110,y:8},{x:89,y:8}])assert.equal(valid(p),false);
});

test('koi garden covers the former roof while keeping the jail separate',()=>{
  assert.notEqual(exterior.koiPond.x,exterior.prisonBounds.x);
  assert.equal(exterior.koiPond.fishCount,8);
  assert.ok(exterior.props.some(p=>p.asset==='koi_sign'));
  assert.equal(exterior.props.filter(p=>p.asset==='koi_lantern').length,2);
  assert.equal(findPath(world.spawn,exterior.prisonSpawn,world,walls,furniture).length,0);
});

test('clicking the koi water walks to a reachable bank beside the stones',()=>{
  const pond=exterior.koiPond;
  for(const angle of [0,Math.PI/4,Math.PI/2,3*Math.PI/4,Math.PI,5*Math.PI/4,3*Math.PI/2,7*Math.PI/4]) {
    const edge=pondEdge(angle),point=offset=>({x:pond.center.x+pond.waterRadius.x*(edge+offset/6.6)*Math.cos(angle),
      y:pond.center.y+pond.waterRadius.y*(edge+offset/6.6)*Math.sin(angle)});
    const bank=point(pondRimWidth+.25),start=point(pondRimWidth+.55),click=point(-.5);
    assert.ok(valid(bank),JSON.stringify(bank));
    assert.ok(routeToPoint(start,bank,world,walls,furniture).length,JSON.stringify(bank));
    assert.ok(pondWaterDistance(click.x,click.y,pond)<0);
    const route=routeToPondShore(start,click,pond,world,walls,furniture);
    assert.ok(route.length,JSON.stringify(click));
    const end=route.at(-1);
    assert.ok(valid(end));
    assert.equal(isPrisonPosition(end,exterior),false);
    assert.ok(pondWaterDistance(end.x,end.y,pond)<pondRimWidth+.26);
  }
});

test('players are shown in their current area and prison spawns avoid occupied positions',()=>{
  const office={id:'office',x:35.5,y:9.5},prison={id:'prison',...exterior.prisonSpawn};
  assert.deepEqual(playersInSameArea([office,prison],false,exterior),[office]);
  assert.deepEqual(playersInSameArea([office,prison],true,exterior),[prison]);
  const chosen=choosePrisonSpawn(exterior,[prison],p=>valid(p) &&
    (Math.hypot(p.x-prison.x,p.y-prison.y)<.01 || findPath(exterior.prisonSpawn,p,world,walls,furniture).length>0),'player-1');
  assert.ok(isPrisonPosition(chosen,exterior));assert.ok(valid(chosen));
  assert.ok(Math.hypot(chosen.x-prison.x,chosen.y-prison.y)>=1.15);
});

test('five-minute sentence survives reload and returns to the original location',()=>{
  const p={penalty:{level:3}},now=1000000;
  beginJail(p,exterior,world.spawn,now);
  assert.ok(isPrisonPosition(p.position,exterior));assert.equal(p.penalty,null);
  assert.equal(jailRemaining(p.jail,now),300);assert.equal(formatJailTime(300),'05:00');
  const copy={};restoreJail(copy,JSON.parse(JSON.stringify(p)),exterior,valid,world.spawn,now+120000);
  assert.equal(jailRemaining(copy.jail,now+120000),180);
  const expired={};restoreJail(expired,p,exterior,valid,world.spawn,now+300001);
  assert.equal(expired.jail,null);assert.deepEqual(expired.position,world.spawn);
  assert.deepEqual(releaseJail(copy,exterior,valid,world.spawn),world.spawn);
});

test('invalid saved return positions fall back to the office spawn',()=>{
  const raw={jail:{until:9999999,returnPosition:{x:105,y:8}},position:{x:89.5,y:11.5}};
  const p={};restoreJail(p,raw,exterior,valid,world.spawn,1000);
  assert.deepEqual(p.jail.returnPosition,world.spawn);
  assert.equal(jailRemaining(p.jail,1000),300);
});

test('a saved sentence in the old prison retains its position after the move',()=>{
  const raw={jail:{until:9999999,returnPosition:world.spawn},position:{x:89.5,y:11.5}};
  const profile={};restoreJail(profile,raw,exterior,valid,world.spawn,1000);
  assert.deepEqual(profile.position,exterior.prisonSpawn);
  assert.deepEqual(profile.jail.returnPosition,world.spawn);
});
