export const CHAT_WINDOW_MS=10*60*1000;

export function recentChat(messages,now=Date.now()) {
  return messages.filter(message=>{
    const at=Date.parse(message?.at);
    return Number.isFinite(at) && at>now-CHAT_WINDOW_MS && at<=now;
  });
}
