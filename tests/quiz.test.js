import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { quizPool, pickQuiz } from '../src/quiz.js';

const read=async name=>JSON.parse(await readFile(new URL('../data/quiz/'+name,import.meta.url),'utf8'));
const questions=await read('questions.json'), sources=await read('sources.json');

test('bank has 1000 unique questions, valid answers and sources',()=>{
  assert.equal(questions.length,1000);
  assert.equal(new Set(questions.map(q=>q.id)).size,1000);
  assert.equal(new Set(questions.map(q=>q.question)).size,1000);
  assert.equal(quizPool(questions,{type:'theory'}).length,500);
  assert.equal(quizPool(questions,{type:'scenario'}).length,500);
  for(const q of questions) {
    assert.equal(new Set(q.options).size,4,q.id);
    assert.ok(Number.isInteger(q.answer) && q.answer>=0 && q.answer<4,q.id);
    assert.ok(sources[q.source] && q.explanation,q.id);
  }
});

test('filtered selection avoids repeats until the selected pool is exhausted',()=>{
  const filter={type:'scenario',level:'hard'};
  const pool=quizPool(questions,filter);
  let seen=[];
  for(let i=0;i<pool.length;i++) {
    const result=pickQuiz(questions,filter,seen,()=>0);
    assert.equal(result.question.id,pool[i].id);
    seen=result.seen;
  }
  const next=pickQuiz(questions,filter,seen,()=>0);
  assert.equal(next.question.id,pool[0].id);
  assert.equal(next.seen.length,1);
});
