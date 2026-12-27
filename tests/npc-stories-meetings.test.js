import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withExterior,buildWalls,isBlocked} from '../src/world.js';
import {OfficeMeetings} from '../src/office-meetings.js';
import {hearNpcStory,restoreNpcStories} from '../src/npc-stories.js';
import {gameRecord} from '../server/game-server.js';

const read=name=>JSON.parse(readFileSync(new URL(`../config/${name}.json`,import.meta.url)));
const stories=read('npc-stories'),characters=read('characters'),settings=read('office-meetings');
const makePeople=()=>characters.map(p=>({...p,homeX:p.x,homeY:p.y,homeFacing:p.facing,
  workMode:p.workSeat?'working':null,workRemaining:50}));
const makeMeeting=()=>{
  const world=withExterior(read('world'),read('exterior'));
  const walls=buildWalls([...world.rooms,...world.extraRooms]),furniture=read('furniture');
  return {meeting:new OfficeMeetings(settings,world,walls,furniture,stories),world,walls,furniture};
};

test('every NPC has a personal story that advances once per workday and survives a server save',()=>{
  assert.deepEqual(Object.keys(stories).sort(),characters.map(p=>p.id).sort());
  for(const [id,story] of Object.entries(stories)){
    assert.ok(story.title && story.meetingLine && story.chapters.length===3,id);
    assert.equal(new Set(story.chapters).size,3,id);
  }
  const profile={day:1,npcStories:{}};
  const first=hearNpcStory(profile,stories,'linh');
  assert.equal(first.chapter,1);assert.equal(first.newChapter,true);
  assert.equal(hearNpcStory(profile,stories,'linh').newChapter,false);
  profile.day=2;assert.equal(hearNpcStory(profile,stories,'linh').chapter,2);
  const saved=gameRecord(profile);
  assert.deepEqual(restoreNpcStories(saved.npcStories,stories).linh,{chapter:2,lastDay:2});
  profile.day=3;assert.equal(hearNpcStory(profile,stories,'linh').complete,true);
});

test('meeting groups can reach their chairs, discuss and return to work',()=>{
  const player={x:48,y:32};
  for(let cycle=0;cycle<settings.topics.length;cycle++){
    const {meeting}=makeMeeting(),people=makePeople();
    meeting.update(0,cycle*settings.cycleSeconds*1000,0,people,player);
    assert.equal(meeting.active?.members.length,settings.topics[cycle].participants.length,settings.topics[cycle].id);
    assert.equal(new Set(meeting.active.members.map(m=>m.seatId)).size,meeting.active.members.length);
  }
  const {meeting,world,walls,furniture}=makeMeeting(),people=makePeople();
  let mostSeated=0;
  for(let frame=0;frame<1600;frame++){
    const now=frame*100;for(const p of people)p.moving=false;
    meeting.update(.1,now,now,people,player);
    mostSeated=Math.max(mostSeated,people.filter(p=>p.meeting?.phase==='sit').length);
    if(frame%20===0)for(const p of people)assert.equal(isBlocked(p.x,p.y,world,walls,furniture),false,p.id);
  }
  assert.equal(mostSeated,5);
  for(const p of people){assert.ok(!p.meeting,p.id);assert.ok(Math.hypot(p.x-p.homeX,p.y-p.homeY)<.08,p.id);}
});
