/* Связь с Google-таблицей клуба: отметки из журнала сами встают в её клетки.
   В таблице стоит маленькая программа (Apps Script, текст в GT_CODE), её вставляет руководитель. Она умеет только читать листы и писать в указанные клетки, если имя и число на своих местах.
   Где чья клетка, решает журнал: таблицу разбирает тот же parse, что и при загрузке. Адрес и пароль программы лежат в базе зашифрованными вместе со ссылкой на таблицу. */
const GT_OK = u => /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]{20,}\/exec$/.test(u||"") || LOCAL && /^http:\/\/127\./.test(u||""), gtCfg = () => J.demo && !BOX?.lz?null:ls.get("gs"), gtOn = () => GT_OK(gtCfg()?.s);
const GT_CODE = pass => `// Журнал ДЮКА: пишет отметки в эту таблицу. Пароль ниже никому не показывай.
var PASS = "${pass}";
function doPost(e) {
  var o = {}, out; try { o = JSON.parse(e.postData.contents); } catch (x) {}
  if (o.p !== PASS) return say({ err: "no" });
  var lock = LockService.getScriptLock(); if (!lock.tryLock(25000)) return say({ err: "busy" });
  try { out = work(o); SpreadsheetApp.flush(); } catch (x) { out = { err: "bad", t: String(x) }; } finally { lock.releaseLock(); }
  return say(out);
}
function doGet() { return say({ ok: 1 }); }
function say(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function plain(v, tz) {
  if (Object.prototype.toString.call(v) === "[object Date]") { var a = Utilities.formatDate(v, tz, "yyyy-MM-dd").split("-"); return Math.round((Date.UTC(+a[0], a[1] - 1, +a[2]) - Date.UTC(1899, 11, 30)) / 864e5); }
  return typeof v === "string" ? v.replace(/\\s+/g, " ").trim() : typeof v === "boolean" ? "" : v;
}
function work(o) {
  var B = SpreadsheetApp.getActiveSpreadsheet(), tz = B.getSpreadsheetTimeZone(), all = function (h) { return h.getDataRange().getValues().map(function (r) { return r.map(function (v) { return plain(v, tz); }); }); };
  if (o.op === "read") return { url: B.getUrl(), l: B.getSheets().map(function (h) { return { n: h.getName(), G: all(h) }; }) };
  var h = B.getSheetByName(o.h); if (!h) return { err: "moved" }; var G = all(h), ok = function (y, c, v) { return G[y] && (G[y][c] === undefined ? "" : G[y][c]) === v; }, i, q;
  if (o.op === "cells") {
    for (i = 0; i < o.l.length; i++) { q = o.l[i]; if (!ok(q.y, q.nc, q.nm) || !ok(q.hy, q.c, q.hv)) return { err: "moved" }; }
    for (i = 0; i < o.l.length; i++) { q = o.l[i]; if (q.f) { if (h.getMaxColumns() < q.c + 1) h.insertColumnAfter(h.getMaxColumns()); h.getRange(q.y + 1, q.c, q.f, 1).copyTo(h.getRange(q.y + 1, q.c + 1, q.f, 1), { formatOnly: true }); } h.getRange(q.y + 1, q.c + 1).setValue(q.v); }
    return { ok: o.l.length };
  }
  if (!ok(o.y, o.nc, o.nm)) return { err: "moved" };
  var last = o.to;
  if (o.op === "add") {
    h.insertRowsAfter(o.y + 1, o.names.length); var w = h.getMaxColumns();
    for (i = 0; i < o.names.length; i++) { h.getRange(o.y + 1, 1, 1, w).copyTo(h.getRange(o.y + 2 + i, 1, 1, w), { formatOnly: true }); h.getRange(o.y + 2 + i, o.nc + 1).setValue(o.names[i]); if (o.nc) h.getRange(o.y + 2 + i, o.nc).setValue(0); }
    last += o.names.length;
  } else if (o.op === "down") { if (h.getMaxRows() < o.to + 2) h.insertRowAfter(h.getMaxRows()); if (o.to > o.y) h.moveRows(h.getRange(o.y + 1, 1), o.to + 2); } else return { err: "bad" };
  if (o.nc) { var R = h.getRange(o.from + 1, o.nc, last - o.from + 1, 1), V = R.getValues(); if (V.every(function (r) { return typeof r[0] === "number" && r[0] < 1000; })) R.setValues(V.map(function (r, k) { return [k + 1]; })); }
  return { ok: 1 };
}
`;
// ---------- адрес: общий для клуба
async function glAsk(){ if(J.demo || J.glOk) return; J.glOk = 1; try { const r = await rpc("jr_gl",{p_t:S.t,p_v:null}); if(r.v){ const v = await unseal(K,r.v), o = typeof v==="string"?{u:v}:v; if(G_OK(o.u)) ls.set("gl",o.u); ls.set("gs",GT_OK(o.s)?{s:o.s,p:o.p}:null); gtLater(); } else if(gUrl() && head()) await glSave(gUrl()); } catch(e){ if(!/http 40/.test(e.message)) J.glOk = 0; else gtLater(); } }
async function glSave(u,g=gtCfg()){ ls.set("gl",u); ls.set("gs",g||null); try { const r = await rpc("jr_gl",{p_t:S.t,p_v:await seal(K,g?{u,...g}:u)}); return !r.err; } catch(e){ return false; } }

// ---------- очередь: что ещё не дошло до таблицы. Хранится на телефоне, без связи ничего не теряется
const gtQ = () => ls.get("gq")||[], gtKey = x => x.k?x.k+(x.d||(x.a?"a":"q")):"x"+x.g+x.d, gtPut = L => { if(!gtOn() || !L.length) return; const n = new Set(L.map(gtKey)); ls.set("gq",[...gtQ().filter(x => !n.has(gtKey(x))),...L]); gtLater(); };
const gtMarks = L => gtPut(L.filter(x => KD(x.k)).map(x => ({k:x.k,g:KD(x.k).gid,d:x.d,v:x.v})));
// перевод: в прежней группе слово «Перевели», в новой сразу строка с именем (a)
const gtMove = (k,from,to) => [{k,g:from,q:"Перевели"},{k,g:to,q:"",a:1}];
const gtSet = (op,a) => { if(op==="cancel") gtPut([{g:a.g,d:a.d,on:!!a.on}]); else if(op==="leave" && KD(a.k) && !KD(a.k).c.t) gtPut([{k:a.k,g:KD(a.k).gid,q:"Бросил(а)"}]); else if(op==="back" && KD(a.k)) gtPut([{k:a.k,g:KD(a.k).gid,q:""}]); else if(op==="kid" && KD(a.id) && KD(a.id).gid!==a.gid) gtPut(gtMove(a.id,KD(a.id).gid,a.gid)); };
let gtT; const gtLater = (ms=2500) => { clearTimeout(gtT); if(gtOn() && gtQ().length) gtT = setTimeout(gtPush,ms); }; addEventListener("online",() => gtLater()); document.addEventListener("visibilitychange",() => { if(!document.hidden) gtLater(); });
async function gtCall(o,c=gtCfg()){ const r = await fetch(c.s,{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({p:c.p,...o})}); if(!r.ok) throw Error("http"); const t = await r.text(); let j; try { j = JSON.parse(t); } catch(e){ throw Error("page"); } if(j.err && j.err!=="moved") throw Object.assign(Error(j.err),{t:j.t}); return j; }
// почему не подключилось: словами, чтобы было понятно, что поправить
async function gtWhy(e,s){ if(!navigator.onLine) return "Нет интернета. Попробуй ещё раз"; if(e.message==="no") return "Пароль не подошёл. Скопируй программу ещё раз, вставь её и сделай новое развёртывание"; if(e.message==="busy") return "Таблица занята. Попробуй ещё раз через минуту";
  if(e.message==="bad") return /null/.test(e.t||"")?"Программа работает, но не видит таблицу: она создана отдельно. Её нужно вставить через саму таблицу: «Расширения» → «Apps Script»":`Программа работает, но таблица не прочиталась. Пришли мне эту строку: ${e.t||"без текста"}`; if(e.message==="http") return "По этому адресу программы нет. Скопируй адрес веб-приложения ещё раз, целиком";
  let ok = false; try { ok = (await (await fetch(s,{credentials:"omit",referrerPolicy:"no-referrer"})).text()).includes('"ok"'); } catch(x){} return ok?"Программа отвечает, но таблицу не отдаёт. Открой Apps Script, проверь, что вставлен весь текст, и сделай новое развёртывание":"Google не пускает к программе. Чаще всего в «У кого есть доступ» стоит не «Все» или не нажато «Предоставить доступ»"; }
async function gtRead(c){ const r = await gtCall({op:"read"},c); return Object.assign(r.l.map(s => ({n:s.n,G:s.G})),{url:r.url}); }

// ---------- чья клетка: группы и дети таблицы против журнала
const like = (a,b) => { const x = norm(a).split(" "), y = norm(b).split(" "); return x[0]===y[0] && !!x[1] && !!y[1] && (x[1].replace(".","").startsWith(y[1].replace(".","")) || y[1].replace(".","").startsWith(x[1].replace(".",""))) && (!x[2] || !y[2] || x[2][0]===y[2][0]); };
const kidIn = (g,n) => g.K.find(k => norm(k.n)===norm(n)) || (L => L.length===1?L[0]:undefined)(g.K.filter(k => like(k.n,n)));
const gtMap = S_ => { const B = []; S_.filter(s => !/^(все тренеры|расписание|итоги|копия)$/i.test(s.n.trim())).forEach(s => { const L = parse(s).L, c = {}; s.G.flat().forEach(v => { if(typeof v==="string" && ["•",".","✓"].includes(v)) c[v] = (c[v]||0)+1; }); const dot = Object.entries(c).sort((a,b) => b[1]-a[1])[0]?.[0]||"•"; L.forEach(g => { if(!g.l && !g.a && !g.t) g.t = s.n; B.push({s,g,dot,L}); }); }); return B; };
const gtFind = (B,gid,d) => { const G = GR(gid); if(!G) return null; const mine_ = D.k.filter(k => k.gid===gid || k.h.some(h => h.g===gid)), nm = norm(autoN(G.o)); return B.filter(b => !d || b.g.C?.has(d)).map(b => [mine_.filter(k => kidIn(b.g,k.n)).length,norm(autoN(b.g))===nm || norm(autoN(b.g))===norm(G.n),b]).filter(([n,e,b]) => n && (e || n*2>=Math.min(b.g.K.length,mine_.length)) || e && !mine_.length).sort((a,b) => b[0]-a[0] || b[1]-a[1])[0]?.[2]||null; };
// строки одного куска группы: дети, у которых тот же ряд с числами
const gtRows = (b,d) => { const L = b.g.K.filter(k => k.R[d]).map(k => ({k,r:k.R[d]})), hy = L.length?Math.max(...L.map(x => x.r[4])):0; return L.filter(x => x.r[4]===hy).sort((a,b) => a.r[0]-b.r[0]); };
const cell_ = (b,r,v) => ({y:r[0],c:r[1],nc:r[2],nm:r[3],hy:r[4],hv:b.s.G[r[4]][r[1]]??"",v}), now_ = (b,r) => b.s.G[r[0]]?.[r[1]]??"";
// нового числа в таблице ещё нет: дописываем его справа от последнего, если там пусто и таблица после этого читается правильно
function gtDay(B,gid,d){ const b = gtFind(B,gid); if(!b || !b.g.C) return null; const D_ = [...b.g.C].sort(), last = D_.at(-1); if(!last || d<=last) return null; const rs = gtRows(b,last); if(!rs.length) return null; const [,c0,nc,,hy] = rs[0].r, c = c0+1, G = b.s.G, to = rs.at(-1).r[0]; for(let y = hy; y<=to; y++) if((G[y]?.[c]??"")!=="") return null; const w = WD[dt(d).getDay()], n = +d.slice(8);
  for(const v of [`${p2(n)}.${d.slice(5,7)} ${w}`,`${n} ${w}`,n]){ const g2 = G.map((r,y) => { if(y!==hy) return r; const q = Array.from(r,x => x??""); while(q.length<=c) q.push(""); q[c] = v; return q; }), t = gtFind(gtMap([{n:b.s.n,G:g2}]),gid,d); if(t && [...t.g.C].sort().join()===[...D_,d].join()) return {b,l:[{y:hy,c,nc,nm:G[hy][nc]??"",hy,hv:"",v,f:to-hy+1}]}; } return null; }
// один шаг: клетки одного листа, или новые дети одной группы, или одна строка вниз
function gtStep(Q0,B){ const Q_ = [...Q0].sort((a,b) => (a.d||"9")<(b.d||"9")?-1:(a.d||"9")>(b.d||"9")?1:0); const cells = new Map(), done = [], miss = []; let add = null, down = null, day = null; const wr = (b,r,v) => { const L = cells.get(b.s)||[]; cells.set(b.s,L); L.push(cell_(b,r,v)); };
  for(const x of Q_){ if(cells.size && [...cells.values()].reduce((a,L) => a+L.length,0)>250) break; const k = x.k && KD(x.k);
    if(x.k && (!k || !GR(x.g))){ done.push(x); continue; }
    if(x.d && x.k){ const b = gtFind(B,x.g,x.d); if(!b){ if(!x.v){ done.push(x); continue; } const h = day || gtDay(B,x.g,x.d); if(h){ day = h; continue; } miss.push([x,`${GR(x.g).n}: в таблице нет числа ${dm(x.d)}`]); continue; } const t = kidIn(b.g,k.n); if(!t?.R[x.d]){ if(!x.v){ done.push(x); continue; } add ||= {b,d:x.d,g:x.g,n:new Set()}; if(add.b===b && add.d===x.d) add.n.add(k.n); continue; }
      const r = t.R[x.d], was = MV[norm(String(now_(b,r)))]||""; if(x.v?was!==x.v:was && was!=="off") wr(b,r,x.v?{"+":b.dot,n:"Н",b:"Б",s:"С"}[x.v]:""); done.push(x); continue; }
    if(x.d){ const b = gtFind(B,x.g,x.d); if(!b){ miss.push([x,`${GR(x.g)?.n||"Группа"}: в таблице нет числа ${dm(x.d)}`]); continue; } gtRows(b,x.d).forEach(({k:t,r}) => { const v = now_(b,r), q = MV[norm(String(v))]||""; if(x.on?v==="" && !t.q:q==="off") wr(b,r,x.on?"В":""); }); done.push(x); continue; }
    // бросил, перевели, вернули
    const b = gtFind(B,x.g), t = b && kidIn(b.g,k.n); if(x.a && !b){ miss.push([x,`${k.n}: в таблице не нашлась группа «${GR(x.g).n}»`]); continue; } if(x.a && !t){ const C = [...b.g.C].sort(), d = C.find(d => d>=today())||C.at(-1); add ||= {b,d,g:x.g,n:new Set()}; if(add.b===b && add.d===d) add.n.add(k.n); continue; }
    if(!t){ done.push(x); continue; } const ds = Object.keys(t.R).sort(), word = ds.filter(d => QT(now_(b,t.R[d])));
    if(!x.q){ word.forEach(d => wr(b,t.R[d],"")); done.push(x); continue; }
    if(Q_.some(q => q.k===x.k && q.d)) continue;   // сначала его отметки
    if(!word.length){ const l = ds.filter(d => MV[norm(String(now_(b,t.R[d])))] && MV[norm(String(now_(b,t.R[d])))]!=="off").at(-1)||"", d = ds.find(d => d>l && (l || d.slice(0,7)>=month())); if(d){ wr(b,t.R[d],x.q); continue; } }
    const at_ = word.at(-1)||ds.at(-1), rs = gtRows(b,at_), me_ = t.R[at_], to = rs.at(-1).r[0], below = rs.filter(z => z.r[0]>me_[0]), side = b.L.some(g => g!==b.g && g.K.some(z => Object.values(z.R).some(r => r[2]!==me_[2] && r[0]>=rs[0].r[0] && r[0]<=to)));
    if(side || !below.some(z => !z.k.q)){ done.push(x); continue; } down ||= {x,b,o:{op:"down",y:me_[0],nc:me_[2],nm:me_[3],from:rs[0].r[0],to}}; }
  if(day && !cells.size) cells.set(day.b.s,day.l);
  if(!cells.size && add){ const rs = gtRows(add.b,add.d), a = rs.filter(z => !z.k.q).at(-1)||rs.at(-1); add.o = {op:"add",y:a.r[0],nc:a.r[2],nm:a.r[3],from:rs[0].r[0],to:rs.at(-1).r[0],names:[...add.n]}; }
  return {cells,done,miss,add,down}; }
let gtB = null, gtAt = 0; const gtDrop = L => { const n = new Set(L.map(x => JSON.stringify(x))); ls.set("gq",gtQ().filter(x => !n.has(JSON.stringify(x)))); };
async function gtPush(){ if(J.gt || !gtOn() || !D || !S || J.inv || !navigator.onLine || !gtQ().length) return; J.gt = 1; let bad = 0, wait = 0; const lost = [], box = BOX, cfg = gtCfg(), same = x => { if(box!==BOX || !D) throw Error("gone"); return x; };   // вошли в копию или вышли из неё: эта очередь уже не наша
  try { for(let i = 0; i<60 && gtQ().length && bad<4; i++){ if(!gtB || Date.now()-gtAt>12e4){ gtB = gtMap(same(await gtRead(cfg))); gtAt = Date.now(); }
      const q = gtQ(), P_ = gtStep(q,gtB); let moved = false;
      for(const [s,l] of P_.cells){ const r = same(await gtCall({op:"cells",h:s.n,l},cfg)); if(r.err){ moved = true; break; } l.forEach(c => { while(s.G.length<=c.y) s.G.push([]); s.G[c.y][c.c] = c.v; }); }
      if(moved){ gtB = null; bad++; continue; } if(P_.cells.size) gtB = gtMap([...new Set(gtB.map(b => b.s))]);
      if(P_.miss.length){ lost.push(...P_.miss.map(m => m[1])); gtDrop(P_.miss.map(m => m[0])); } gtDrop(P_.done); if(P_.cells.size || P_.done.length) continue;
      const X = P_.add?[P_.add.b,P_.add.o]:P_.down?[P_.down.b,P_.down.o]:null; if(!X) break; const r = same(await gtCall({h:X[0].s.n,...X[1]},cfg)); gtB = null; if(r.err){ bad++; continue; } if(!P_.add) gtDrop([P_.down.x]); }
    if(bad>3) wait = 6e4; ls.set("gm",{t:Date.now(),l:[...new Set([...lost,...(lost.length?ls.get("gm")?.l||[]:[])])].slice(0,8)}); } catch(e){ gtB = null; if(box!==BOX || !D){ J.gt = 0; gtLater(); return; } wait = 6e4; ls.set("gm",{...(ls.get("gm")||{l:[]}),e:e.message==="no"?"no":"net"}); }
  J.gt = 0; if(gtQ().length) gtLater(wait||1500); if(J.stack.at(-1)?.[0]==="xl" && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) draw(); }

// ---------- настройка у руководителя
const gtBox = () => { if(J.demo && !BOX?.lz) return `<p class="mt-4 rounded-2xl bg-white p-4 text-black/65 shadow-sm">Google-таблица к пробному журналу не подключается: отметки отсюда в неё не уходят</p>`; const st = (n,t) => `<li class="flex gap-3 py-2"><span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">${n}</span><div class="min-w-0 flex-1">${t}</div></li>`, b_ = (a,t,x="") => `<button data-a="${a}" ${x} class="mt-2 min-h-11 w-full bg-sand px-2 text-sm ${btn}">${t}</button>`, m = ls.get("gm"), n = gtQ().length;
  if(gtOn()) return `<div class="mt-4 border-t border-black/8 pt-3"><b class="block">Отметки идут в Google-таблицу${J.demo?" «КОПИЯ»":""}</b><span class="block text-sm text-black/65">${n?`Ждут отправки: ${n}`:"Всё отправлено"}. ${m?.e==="no"?"Пароль программы не подошёл: подключи заново.":m?.e?"Таблица пока не отвечает, попробую ещё раз сама.":"Новая отметка появляется в таблице через несколько секунд."}</span>${m?.l?.length?`<p class="mt-2 rounded-xl bg-amber-100 p-3 text-sm">Не попало в таблицу:<br>${m.l.map(esc).join("<br>")}</p>`:""}${b_("gtall",`Отправить всё за ${monName(J.mon,0).toLowerCase()}`)}${b_("gtoff","Отключить","data-sure")}</div>`;
  return `<div class="mt-4 border-t border-black/8 pt-3">${J.demo?`<p class="mb-3 rounded-xl bg-amber-100 p-3 text-sm">Сюда подключается только таблица «КОПИЯ для пробы». Настоящую таблицу клуба копия журнала не примет.</p>`:""}<b class="block">Чтобы отметки сами шли в Google-таблицу</b><span class="block text-sm text-black/65">Настраивается один раз, удобнее с компьютера. Нужны права на изменение таблицы.</span><ol class="mt-1 divide-y divide-black/8 text-sm">${st(1,`Скопируй программу.${b_("gtcopy","Скопировать программу")}`)}${st(2,"Открой таблицу: «Расширения» → «Apps Script». Удали там всё, вставь скопированное и сохрани.")}${st(3,"Справа вверху «Начать развёртывание» → «Новое развёртывание», тип «Веб-приложение». «Запуск от имени»: я. «У кого есть доступ»: все. Нажми «Начать развёртывание» и разреши доступ.")}${st(4,`Скопируй «URL веб-приложения» и вставь сюда.${fld("gs_","Адрес веб-приложения","","url",'placeholder="https://script.google.com/…/exec" autocomplete="off"')}<button data-a="gton" class="mt-2 w-full bg-brand py-3 text-white ${btn}">Подключить</button>`)}</ol></div>`; };
Object.assign(A,{
 async gtcopy(){ let p = ls.get("gp"); if(!p){ p = b64(crypto.getRandomValues(new Uint8Array(24))); ls.set("gp",p); } if(J.demo) gsc({p}); try { await navigator.clipboard.writeText(GT_CODE(p)); J.msg = "Программа скопирована"; } catch(e){ J.msg = "Не получилось скопировать. Попробуй с компьютера"; } draw(); J.msg = ""; },
 async gton(){ const s = val("gs_"), p = ls.get("gp"), no = t => { J.msg = t; draw(1); J.msg = ""; }; if(!p) return no("Сначала нажми «Скопировать программу» и вставь её в таблицу"); if(!GT_OK(s)) return no("Это не адрес веб-приложения. Он начинается с https://script.google.com и кончается на /exec"); if(J.busy) return; J.busy = 1; J.msg = "Проверяю связь…"; draw(1); let S_; try { S_ = await gtRead({s,p}); } catch(e){ J.busy = 0; const w = await gtWhy(e,s); no(w); const f = $("#gs_"); if(f) f.value = s; return; } if(!J.demo===isCopy(S_)){ J.busy = 0; return no(J.demo?"Это не копия: в таблице нет листа «КОПИЯ». Настоящую таблицу сюда подключать нельзя":"Это таблица «КОПИЯ» для пробного журнала. Сюда нужна настоящая таблица клуба"); } if(J.demo) gsc({u:G_OK(S_.url)?S_.url:null,s,p}); const B = gtMap(S_), n = groups().filter(g => gtFind(B,g.id)).length, u = G_OK(S_.url)?S_.url:gUrl(); const ok = await glSave(u,{s,p}); J.busy = 0; ls.set("gm",null); no(`Связь есть. Групп узнала: ${n} из ${groups().length}.${ok?"":" Но для других телефонов она пока не сохранилась: вставь новый код в Supabase и подключи ещё раз."}`); },
 async gtoff(){ if(J.demo) gsc({s:null,u:null}); await glSave(gUrl(),null); ls.set("gs",null); ls.set("gq",[]); draw(1); },
 gtall(){ const t = today(); gtPut([...Object.values(D.m).filter(m => m.day<=t && KD(m.kid) && GR(m.gid)).map(m => ({k:m.kid,g:m.gid,d:m.day,v:m.v})),...D.x.map(x => ({g:x.g,d:x.d,on:true})),...D.k.flatMap(k => k.e===J.mon && !k.c.t?[{k:k.id,g:k.gid,q:k.c.q==="p"?"Перевели":"Бросил(а)"}]:!k.e?[...new Set([...Object.values(D.m).filter(m => m.kid===k.id).map(m => m.gid),...(k.h.at(-1)?.m===J.mon && k.h.length>1?[k.h.at(-2).g]:[])])].filter(g => g!==k.gid && GR(g)).flatMap(g => gtMove(k.id,g,k.gid)):[])]); J.msg = "Отправляю, это займёт минуту или две"; draw(1); J.msg = ""; gtLater(50); }
});
