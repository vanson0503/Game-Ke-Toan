import {readFileSync} from 'node:fs';

export const caseScenarios=JSON.parse(readFileSync(new URL('../config/case-scenarios.json',import.meta.url),'utf8'));
const byId=new Map(caseScenarios.map(item=>[item.id,item]));

export function caseTargets(scenario,stepId,characters,furniture){
  const step=scenario.steps.find(item=>item.id===stepId);
  if(!step)return [];
  return [step.target,...(step.alternates || [])].flatMap(target=>{
    const [kind,id]=target.split(':');
    if(kind==='npc')return characters.find(item=>item.id===id) || [];
    const item=furniture.find(item=>item.id===id);
    return item ? {id:'object:'+id,x:item.x+item.w/2,y:item.y+item.h/2,w:item.w,h:item.h} : [];
  });
}

export function performCaseAction(progress,relations,request,position,characters,furniture){
  const scenario=byId.get(request?.caseId);
  if(!scenario)return {ok:false,error:'Không tìm thấy hồ sơ.'};
  const previous=progress[scenario.id] || {clues:[],attempts:[],completed:false};
  const state={clues:[...previous.clues],attempts:[...previous.attempts],completed:previous.completed===true};
  if(state.completed)return {ok:false,error:'Hồ sơ này đã hoàn thành.'};
  if(request.kind==='clue'){
    const step=scenario.steps.find(item=>item.id===request.id);
    if(!step)return {ok:false,error:'Không tìm thấy bước xử lý.'};
    if(state.clues.includes(step.id))return {ok:false,error:'Bạn đã ghi nhận manh mối này.'};
    if(!step.requires.every(id=>state.clues.includes(id)))return {ok:false,error:'Hãy tìm các dữ kiện trước đó.'};
    const targets=caseTargets(scenario,step.id,characters,furniture);
    const matched=position && targets.find(target=>Math.hypot(position.x-target.x,position.y-target.y)<=4);
    if(!matched)
      return {ok:false,error:'Hãy đến gần đồng nghiệp hoặc thiết bị để kiểm tra.'};
    state.clues.push(step.id);progress[scenario.id]=state;
    if(characters.some(person=>person.id===matched.id))
      relations[matched.id]=Math.min(100,(relations[matched.id] || 0)+1);
    return {ok:true,state,reply:step.reply,clue:step.clue,completed:false};
  }
  if(request.kind==='choice'){
    const choice=scenario.choices.find(item=>item.id===request.id);
    if(!choice)return {ok:false,error:'Lựa chọn không hợp lệ.'};
    if(!choice.requires.every(id=>state.clues.includes(id)))return {ok:false,error:'Cần thêm chứng cứ trước khi kết luận.'};
    if(!choice.correct){
      if(!state.attempts.includes(choice.id))state.attempts.push(choice.id);
      progress[scenario.id]=state;
      return {ok:true,state,reply:choice.reply,lesson:scenario.lesson,completed:false};
    }
    state.completed=true;state.completedAt=new Date().toISOString();progress[scenario.id]=state;
    for(const id of scenario.npcs || [])relations[id]=Math.min(100,(relations[id] || 0)+4);
    return {ok:true,state,reply:choice.reply,lesson:scenario.lesson,completed:true,reward:scenario.reward};
  }
  return {ok:false,error:'Hành động không hợp lệ.'};
}
