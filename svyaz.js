/* Мгновенное обновление. После каждого сохранения журнал посылает остальным пустой сигнал «есть новое», и они сами перечитывают базу как обычно, со своими правами.
   В сигнале нет ни имён, ни отметок. Имя канала считается из ключа клуба, посторонний его не узнает. Нет связи с каналом — остаётся прежняя проверка раз в 30 секунд. */
const WS_ = LOCAL ? localStorage.getItem("zh-ws") : "wss://hjvofrxnoovkqckzagif.supabase.co/realtime/v1/websocket?apikey="+KEY+"&vsn=1.0.0";
let WSK = null, wsT = "", wsOk = false, wsN = 1, wsWait = 2000, wsLoad, wsKey = "";
const wsSend = (topic,event,payload) => { try { if(WSK?.readyState===1) WSK.send(JSON.stringify({topic,event,payload,ref:String(++wsN),join_ref:"1"})); } catch(e){} };
const ping = () => { if(wsOk && !J.demo) wsSend(wsT,"broadcast",{type:"broadcast",event:"ch",payload:{}}); };
function wsNews(){ clearTimeout(wsLoad); wsLoad = setTimeout(() => { if(document.hidden || !S || J.inv || J.demo) return; if(J.busy) return wsNews(); load(1); },150); }
async function wsStart(){ if(!WS_ || !S || J.demo || J.inv || !navigator.onLine){ if(WSK && (!S || J.demo)) WSK.close(); return; } if(WSK && wsKey===S.k) return; if(WSK){ WSK.close(); return; }
  const k = wsKey = S.k; WSK = 1; const t = "realtime:zh-"+(await sha("live|"+k)).slice(0,32); let w; try { w = WSK = new WebSocket(WS_); } catch(e){ WSK = null; return; } wsT = t;
  w.onopen = () => wsSend(t,"phx_join",{config:{broadcast:{ack:false,self:false},presence:{key:""},postgres_changes:[],private:false}});
  w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch(x){ return; } if(m.topic!==t) return; if(m.event==="phx_reply" && m.payload?.status==="ok" && !wsOk){ wsOk = true; wsWait = 2000; wsNews(); } else if(m.event==="broadcast") wsNews(); else if(m.event==="phx_error" || m.event==="phx_close") w.close(); };
  w.onclose = () => { if(WSK===w) WSK = null; wsOk = false; setTimeout(wsStart,wsWait); wsWait = Math.min(60000,wsWait*2); }; }
setInterval(() => { if(wsOk) wsSend("phoenix","heartbeat",{}); else wsStart(); },25000);
addEventListener("online",wsStart); document.addEventListener("visibilitychange",() => { if(!document.hidden) wsStart(); });
