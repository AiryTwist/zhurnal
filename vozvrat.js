/* Возврат на то же место и обновление без переоткрытия.
   Место: раздел, открытые экраны, месяц, прокрутка и недописанный текст. Пишется каждые 2 секунды и при уходе, действует час. В тренажёре не пишется.
   Обновление: раз в минуту и при возвращении смотрим номер версии и перечитываемся сами, когда человек ничего не пишет и ничего не открыто поверх. */
const PK_ = ["v","mon","stack","ys","op","pp","pt","pk","who","whl","sv","every","edge","sx","ew","ed","q","np","pc"], HOUR = 36e5;
let PL = null, plSig = "", plAt = 0, newV = "", touchAt = Date.now(), upBox = false, upSeen = 0;
const noPlace = () => { PL = null; plSig = ""; try { sessionStorage.removeItem("zh:place"); localStorage.removeItem("zh:place"); } catch(e){} };
// поля формы: что изменено по сравнению с нарисованным. Пароли и файлы не трогаем
const fields = () => { const n = {}; return [...app.querySelectorAll("input,textarea,select")].filter(e => !["password","file","range","color"].includes(e.type)).map(e => { const c = e.type==="checkbox" || e.type==="radio", b = e.id?"#"+e.id:(e.name||e.type)+(c?"="+e.value:""); n[b] = (n[b]||0)+1; const d = e.tagName==="SELECT"?(Math.max(0,[...e.options].findIndex(o => o.defaultSelected))):c?e.defaultChecked:e.defaultValue, v = e.tagName==="SELECT"?e.selectedIndex:c?e.checked:e.value; return {e,k:b+"~"+n[b],c,v:e.tagName==="SELECT"?e.value:v,ch:v!==d}; }); };
const typed_ = () => fields().filter(x => x.ch && !["find","gfind"].includes(x.e.id));
const canPlace = () => S && D && !J.demo && !J.solo && !J.inv && !PL;
function savePlace(force){ if(!canPlace()) return; const o = {}; PK_.forEach(k => { if(J[k]!==undefined) o[k] = J[k]; }); const i = o.stack.findIndex(x => ["imp","hi"].includes(x[0])); if(i>=0) o.stack = o.stack.slice(0,i);
  if(J.sx){ o.sx = {...J.sx}; app.querySelectorAll("[data-days]").forEach(e => { o.sx[e.dataset.days+e.dataset.mon] = e.scrollLeft; }); } const f = $("#full"); o.y = i>=0?0:Math.round(scrollY); o.f = f?[f.scrollLeft,f.scrollTop]:null; o.d = i>=0?[]:typed_().map(x => [x.k,x.v]); o.u = S.t.slice(0,12);
  const s = JSON.stringify(o); if(!force && s===plSig && Date.now()-plAt<60000) return; plSig = s; plAt = Date.now(); const t = JSON.stringify({at:plAt,o}); try { sessionStorage.setItem("zh:place",t); localStorage.setItem("zh:place",t); } catch(e){} }
function restore(){ history.replaceState({n:history.state?.n||0},""); if(!S) return; if(location.hash==="#msg"){ history.replaceState({n:0},"",location.pathname); return toMsg(1); }
  let r = null; for(const st of [sessionStorage,localStorage]) try { const x = JSON.parse(st.getItem("zh:place")); if(x && Date.now()-x.at<HOUR && x.at<=Date.now()+6e4 && x.o.u===S.t.slice(0,12)){ r = x.o; break; } } catch(e){}
  if(!r) return; PK_.forEach(k => { if(r[k]!==undefined) J[k] = r[k]; }); if(!V[J.v]) J.v = UI.start||"day"; const bad = J.stack.findIndex(x => typeof SUB[x[0]]!=="function"); if(bad>=0) J.stack = J.stack.slice(0,bad);
  // «Назад» ведёт по тем же экранам: подкладываем их в историю, если телефон её потерял
  for(let n = history.state?.n||0; n<J.stack.length; n++) history.pushState({n:n+1},""); PL = {y:r.y,f:r.f,d:r.d||[],mon:J.mon}; J.boot = 1; }
// при запуске экран рисуется дважды: сначала сохранённое, потом свежее из базы. Набранное между ними не теряем
const snap = () => { const f = $("#full"); return {y:scrollY,f:f?[f.scrollLeft,f.scrollTop]:null,d:typed_().map(x => [x.k,x.v]),mon:J.mon,a:app.contains(document.activeElement) && document.activeElement.id}; };
// после первой отрисовки с данными: прокрутка и недописанное
function placed(){ if(!PL || !D || D.gap) return; const p = PL; PL = null; if(p.mon!==J.mon) return;
  if(p.d.length){ const F = fields(); p.d.forEach(([k,v]) => { const x = F.find(x => x.k===k); if(!x) return; if(x.c) x.e.checked = v; else x.e.value = v; x.e.dispatchEvent(new Event("input",{bubbles:true})); }); }
  if(p.f && $("#full")) [$("#full").scrollLeft,$("#full").scrollTop] = p.f; scrollTo(0,p.y||0); if(p.a) document.getElementById(p.a)?.focus({preventScroll:true}); }
function toMsg(first){ if(!S || J.demo || J.inv) return; if(first){ J.stack = [["bug"]]; history.pushState({n:1},""); return; } if(J.stack.at(-1)?.[0]==="bug") return draw(1); A.open("bug"); }
setInterval(() => { if(!document.hidden) savePlace(); },2000); addEventListener("pagehide",() => savePlace(1));

const writing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || typed_().length>0;
const canUp = () => !J.demo && !J.inv && !J.pend && !J.busy && !J.link && !J.imp && !J.kimp && !J.skip && !PL && !$("#pop") && !writing();
function reload_(){ if(!newV || document.hidden || !canUp()) return; let was = null; try { was = JSON.parse(sessionStorage.getItem("zh:re")); } catch(e){} if(was?.v===newV && Date.now()-was.at<6e5) return; try { sessionStorage.setItem("zh:re",JSON.stringify({v:newV,at:Date.now()})); } catch(e){ return; } savePlace(1); location.reload(); }
const quiet_ = () => { $("#upd")?.remove(); if(newV) setTimeout(reload_,300); };
async function fresh(now){ if(J.demo || document.hidden) return; try { const v = (await (await fetch("sw.js",{cache:"no-store"})).text()).match(/zhurnal-(\d+)/); if(v && +v[1]>+VER.slice(8)) newV = v[0]; } catch(e){} if(newV && (now || Date.now()-touchAt>20000)) reload_(); }
for(const t of ["pointerdown","keydown","wheel","touchmove"]) addEventListener(t,() => { touchAt = Date.now(); },{passive:true,capture:true});
document.addEventListener("visibilitychange",() => { if(document.hidden) savePlace(1); else fresh(1); }); addEventListener("pageshow",e => { if(e.persisted) fresh(1); }); setInterval(fresh,60000); setTimeout(() => fresh(1),4000);

// один раз после обновления: что нового. Новому человеку не показываем
const NEWS = () => ["В журнале есть кнопка «Сегодня», а из карточки ребёнка открывается его строка","Готовые сообщения родителям и в чат группы. Шаблоны можно менять","«Сегодня»: Н, болеет или соревнования",...(head()?["Разряды и приказы загружаются из PDF, фото или таблицы: «Дети»"]:["Видны только свои группы. Чужая откроется через «Заменяю тренера»"]),"У каждой группы свои праздники, у взносов есть архив",...(!head()?[]:own()?["Глаз у имени в «Аккаунте» открывает копию журнала глазами этого человека"]:["В «Аккаунте» выбирается, кто видит данные твоих групп"])];
const upShow = () => { if(upBox || !D || J.demo || J.inv || $("#pop")) return; const nv = ls.get("nv"); if(nv===VER) return upBox = true; const old_ = nv || HAD; upBox = true; ls.set("nv",VER); if(!old_ || !NEWS().length) return; upSeen = Date.now();
  document.body.insertAdjacentHTML("beforeend",`<div id="upd" role="status" class="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-30 mx-auto flex max-w-md items-start gap-2 rounded-2xl border-2 border-brand bg-white p-4 shadow-xl"><div class="min-w-0 flex-1"><b class="block text-lg leading-tight">Журнал обновился</b><ul class="mt-1.5 grid gap-1 text-black/70">${NEWS().map(t => `<li>${t}</li>`).join("")}</ul></div><button data-a="upx" aria-label="Закрыть" class="-m-2 grid h-12 w-12 shrink-0 place-items-center text-2xl">×</button></div>`); };
const HAD = !!S; A.upx = () => $("#upd")?.remove(); setInterval(upShow,1500); if(!HAD && !/^#(trener|rukovoditel|prostoy)$/.test(location.hash)) ls.set("nv",VER);
// нажатие рядом закрывает плашку и срабатывает само
document.addEventListener("click",e => { const u = $("#upd"); if(u && !u.contains(e.target) && Date.now()-upSeen>1000) u.remove(); },true);
