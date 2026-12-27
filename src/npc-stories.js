export function restoreNpcStories(raw,stories) {
  if(!raw || typeof raw!=='object' || Array.isArray(raw))return {};
  const result={};
  for(const [id,value] of Object.entries(raw)){
    const total=stories[id]?.chapters?.length;
    if(!total || !value || typeof value!=='object')continue;
    const chapter=Number.isInteger(value.chapter) ? Math.max(0,Math.min(total,value.chapter)) : 0;
    const lastDay=Number.isInteger(value.lastDay) ? Math.max(0,value.lastDay) : 0;
    result[id]={chapter,lastDay};
  }
  return result;
}

export function hearNpcStory(profile,stories,id) {
  const story=stories[id];if(!story?.chapters?.length)return null;
  profile.npcStories ||= {};
  const progress=profile.npcStories[id] ||= {chapter:0,lastDay:0};
  const next=progress.chapter<story.chapters.length && progress.lastDay!==profile.day;
  if(next){progress.chapter++;progress.lastDay=profile.day;}
  const index=Math.max(0,Math.min(story.chapters.length-1,progress.chapter-1));
  return {title:story.title,text:story.chapters[index],chapter:progress.chapter,
    total:story.chapters.length,newChapter:next,complete:progress.chapter>=story.chapters.length};
}
