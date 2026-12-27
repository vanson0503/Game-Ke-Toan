import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAT_WINDOW_MS,recentChat} from '../server/chat-history.js';

test('chat history contains only messages from the last ten minutes',()=>{
  const now=Date.now(),message=offset=>({text:String(offset),at:new Date(now-offset).toISOString()});
  const messages=[message(CHAT_WINDOW_MS),message(CHAT_WINDOW_MS-1),message(0),message(-1),{at:'invalid'}];
  assert.deepEqual(recentChat(messages,now),messages.slice(1,3));
});
