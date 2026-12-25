import test from 'node:test';
import assert from 'node:assert/strict';
import { memorySymbols, makeMemoryDeck, slideNeighbors, slideMove, slideSolved, makeSlideBoard,
  handResult, makeSequence, sequenceSymbols } from '../src/pantry-games.js';

test('memory deck contains exactly six pairs',()=>{
  const deck=makeMemoryDeck(()=>.4);
  assert.equal(deck.length,12);
  for(const symbol of memorySymbols)assert.equal(deck.filter(v=>v===symbol).length,2);
});

test('sliding boards are unsolved, reachable and reject diagonal moves',()=>{
  assert.deepEqual(slideNeighbors(0).sort((a,b)=>a-b),[1,3]);
  const solved=[1,2,3,4,5,6,7,8,0];
  assert.equal(slideMove(solved,4),false);
  assert.equal(slideMove(solved,7),true);
  assert.equal(slideSolved(solved),false);
  assert.equal(slideMove(solved,8),true);
  assert.equal(slideSolved(solved),true);
  for(const random of [()=>0,()=>.4,()=>.9]) {
    const board=makeSlideBoard(random);
    assert.equal(slideSolved(board),false);
    assert.deepEqual([...board].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8]);
    let inversions=0;
    for(let i=0;i<9;i++)for(let j=i+1;j<9;j++)if(board[i] && board[j] && board[i]>board[j])inversions++;
    assert.equal(inversions%2,0);
  }
});

test('hand game resolves all choices and sequences stay in range',()=>{
  for(let a=0;a<3;a++)for(let b=0;b<3;b++) {
    assert.equal(handResult(a,b),a===b ? 'draw' : (a+2)%3===b ? 'player' : 'opponent');
  }
  const seq=makeSequence(5,()=>.99);
  assert.equal(seq.length,5);
  assert.ok(seq.every(n=>n>=0 && n<sequenceSymbols.length));
});
