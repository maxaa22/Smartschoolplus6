/* Smart School+ — новий інтерфейс */
(function(){
'use strict';
const $ = (s, r) => (r||document).querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = API.LS;

/* ================= іконки (Phosphor) ================= */
const ICON = {
  home:'house', news:'newspaper', chat:'chat-circle-dots', menu:'dots-three-circle', back:'caret-left', chev:'caret-right',
  left:'caret-left', right:'caret-right', book:'book-open-text', hw:'notebook', user:'student', users:'address-book',
  chart:'chart-bar', star:'ranking', table:'table', cal:'calendar-blank', diary:'calendar-dots', bell:'bell-simple-ringing',
  clock:'clock', check:'check', checks:'checks', x:'x', send:'arrow-up', trash:'trash', copy:'copy', share:'export',
  web:'globe-simple', logout:'sign-out', gear:'gear-six', help:'question', agent:'headset', food:'fork-knife', moon:'palette',
  test:'exam', award:'certificate', thumb:'hand-heart', info:'info', plus:'plus', calc:'calculator', target:'target',
  wifi:'wifi-slash', search:'magnifying-glass', file:'file-text', refresh:'arrow-clockwise', edit:'pencil-simple',
  sparkle:'sparkle', sun:'sun', dark:'moon-stars', auto:'circle-half', clip:'paperclip', open:'arrow-square-out', bolt:'lightning'
};
// v: 'regular' | 'bold' | 'fill'
const ic = (n, cls, v) => { const set = (window.PH || {})[ICON[n] || n] || (window.PH || {}).info || {}; v = v || (n==='back'||n==='left'||n==='right'||n==='send' ? 'bold' : 'regular');
  return `<svg viewBox="0 0 256 256" class="${cls||''}" aria-hidden="true">${set[v] || set.regular || ''}</svg>`; };

/* ================= утиліти ================= */
const pad = n => String(n).padStart(2,'0');
const ymd = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
function pdate(s){
  if(!s) return null; if(s instanceof Date) return s;
  s = String(s);
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if(m) return new Date(+m[1], +m[2]-1, +m[3], +(m[4]||12), +(m[5]||0), +(m[6]||0));
  m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})/); if(m) return new Date(+m[3], +m[2]-1, +m[1], 12);
  const d = new Date(s); return isNaN(d) ? null : d;
}
const MON = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const WD = ['Нд','Пн','Вт','Ср','Чт','Пт','Сб'];
const WDF = ['Неділя','Понеділок','Вівторок','Середа','Четвер','Пʼятниця','Субота'];
const fdate = (s, withTime) => { const d = pdate(s); if(!d) return esc(s||''); return d.getDate()+' '+MON[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():'')+(withTime?' о '+pad(d.getHours())+':'+pad(d.getMinutes()):''); };
const fdm = d => pad(d.getDate())+'.'+pad(d.getMonth()+1);
const monday = d => { const x = new Date(d); x.setHours(12,0,0,0); x.setDate(x.getDate()-((x.getDay()+6)%7)); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const sameDay = (a, b) => a && b && a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
const fname = s => String(s||'').split('\n').join(' ').trim();
const initials = s => fname(s).split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase() || '?';
const nm = o => o ? (o.name || o.title || fname(o.fullName) || '') : '';
const txt = v => v == null ? '' : (typeof v === 'object' ? nm(v) : String(v));
const num = v => { const n = parseFloat(String(v==null?'':v).replace(',','.')); return isNaN(n) ? null : n; };
// домашнє завдання в API — HTML-рядок (в оригіналі RenderHTML source=homework)
const hwHtml = l => { const h = l && l.homework; if(!h) return ''; if(typeof h === 'string') return h; return h.text || h.html || h.homework || ''; };
const hasHw = l => stripHtml(hwHtml(l)).length > 0 || /<img/i.test(hwHtml(l));
// пропуск/запізнення зберігаються в оцінках (marks[].absent / marks[].late)
const isAbsent = l => !!(l && (l.absent || (l.marks||[]).some(m => m && m.absent)));
const isLate = l => !!(l && (l.late || (l.marks||[]).some(m => m && m.late)));
const realMarks = l => (l && l.marks || []).filter(m => markInfo(m));
const stripHtml = s => String(s||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
function safeHtml(html){
  // прибираємо скрипти/обробники подій з HTML сервера
  const t = document.createElement('template'); t.innerHTML = String(html||'');
  t.content.querySelectorAll('script,style,iframe,object,embed').forEach(n => n.remove());
  t.content.querySelectorAll('*').forEach(n => { [...n.attributes].forEach(a => { if(/^on/i.test(a.name) || /javascript:/i.test(a.value)) n.removeAttribute(a.name); }); });
  t.content.querySelectorAll('img[src]').forEach(n => n.setAttribute('src', API.fileUrl(n.getAttribute('src'))));
  t.content.querySelectorAll('a[href]').forEach(n => n.setAttribute('data-ext', API.fileUrl(n.getAttribute('href'))));
  return t.innerHTML;
}
function avatar(name, img, cls){
  return `<div class="av ${cls||''}">${img ? `<img src="${esc(API.fileUrl(img))}" onerror="this.remove()">` : ''}${img?'':esc(initials(name))}</div>`;
}
const colors = ['#2f8cff','#7a5cff','#16a364','#e08a00','#e5484d','#00a3c4','#d946ef','#0ea5a4','#f97316','#6366f1','#84cc16','#ec4899'];
const colorFor = s => { let h=0; String(s).split('').forEach(c=>h=(h*31+c.charCodeAt(0))|0); return colors[Math.abs(h)%colors.length]; };

/* оцінка — та сама логіка, що й markText в оригіналі */
function markInfo(m){
  if(!m) return null;
  const mt = m.markType || {};
  const max = m.max || mt.max;
  const def = mt.maxDefault || max || 12;
  if(m.mark !== undefined && m.mark !== null && m.mark !== ''){
    const n = parseFloat(String(m.mark).replace(',','.'));
    let t = String(m.mark); if(max && def && (+max) !== (+def)) t += '/'+max;
    let c = 'i';
    if(!isNaN(n)){ const r = n / (+max || +def || 12); c = r >= .75 ? 'g' : r >= .5 ? 'm' : 'r'; }
    return {t, c, n: isNaN(n) ? null : n, max: +max || +def || 12};
  }
  if(m.level) return {t: m.level.short || m.level.name, c:'i'};
  if(m.exemption) return {t:'звільн.', c:'m'};
  if(m.notCertification) return {t:'н/а', c:'r'};
  if(m.notRated) return {t:'н/о', c:'n'};
  if(m.learn) return {t:'вивч.', c:'g'};
  if(m.sformov) return +m.sformov > 0 ? {t:'сформ.', c:'g'} : {t:'не сформ.', c:'r'};
  if(m.credit) return +m.credit > 0 ? {t:'залік', c:'g'} : {t:'незалік', c:'r'};
  return null;
}
const markHtml = (m, sm) => { const i = markInfo(m); return i ? `<span class="mk ${i.c} ${sm?'sm':''}">${esc(i.t)}</span>` : ''; };
const avgColor = (a, max) => { const r = a/(max||12); return r >= .75 ? 'var(--good)' : r >= .5 ? 'var(--mid)' : 'var(--bad)'; };
function ring(val, max, label){
  const r = 26, c = 2*Math.PI*r, p = Math.max(0, Math.min(1, (val||0)/(max||12)));
  return `<div class="ring"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" stroke="var(--hair)" stroke-width="7" fill="none"/><circle cx="32" cy="32" r="${r}" stroke="${avgColor(val,max)}" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-p)}" style="--c:${c}"/></svg><span data-count="${label!=null?'':(val||0)}">${label!=null?label:(val?(+val).toFixed(2).replace(/\.?0+$/,''):'—')}</span></div>`;
}


let toastT;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('on'); if(window.LiquidGlass) LiquidGlass.refract(t); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function openExt(url){ if(!url) return; if(window.Native && Native.openUrl) Native.openUrl(url); else window.open(url, '_blank'); }
function share(text){
  if(window.Native && Native.share) return Native.share(text);
  if(navigator.share) return navigator.share({text}).catch(()=>{});
  copy(text);
}
function copy(text){
  if(window.Native && Native.copy){ Native.copy(text); toast('Скопійовано'); return; }
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Скопійовано'), () => toast('Не вдалося скопіювати'));
}
document.addEventListener('click', e => { const a = e.target.closest('a[data-ext], a[href^="http"]'); if(a){ e.preventDefault(); openExt(a.getAttribute('data-ext') || a.href); } });
const glassInit = el => { if(window.LiquidGlass && el) LiquidGlass.init(el); };

/* ================= тема ================= */
// [акцент, другий колір градієнта] — системні кольори iOS
const ACCENTS = [['#0088FF','#6155F5'],['#6155F5','#CB30E0'],['#FF2D55','#FF8D28'],['#34C759','#00C3D0'],['#FF8D28','#FF383C'],['#00C3D0','#0088FF']];
const hexRgb = h => { const n = parseInt(h.slice(1),16); return [(n>>16)&255,(n>>8)&255,n&255].join(','); };
function applyTheme(){
  const t = LS.get('theme','auto');
  const dark = t==='dark' || (t==='auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const h = document.documentElement;
  h.setAttribute('data-theme', dark ? 'dark' : 'light');
  const g = LS.get('glass',''); if(g) h.setAttribute('data-glass', g); else h.removeAttribute('data-glass');
  h.dataset.lens = LS.get('lens', true) ? 'on' : 'off';
  const a = ACCENTS[LS.get('accent',0)] || ACCENTS[0];
  h.style.setProperty('--accent', a[0]); h.style.setProperty('--accent-rgb', hexRgb(a[0])); h.style.setProperty('--accent2', a[1]);
  if(window.Native && Native.setBars) Native.setBars(dark ? '#000000' : '#F2F2F7', !dark);
  if(window.LiquidGlass) LiquidGlass.refreshAll();
}
if(window.matchMedia){ const mq = matchMedia('(prefers-color-scheme: dark)'); if(mq.addEventListener) mq.addEventListener('change', applyTheme); }

/* ================= навігація ================= */
const app = $('#app');
const ST = { user:null, pupils:[], pupilId: LS.get('pupil', null), tab:'home', stack:[], roots:{}, config:{}, badges:{} };
let stackEl, tabbarEl;

/* Екран: суцільний контент на весь екран + плаваючі скляні кнопки зверху.
   o: {title, sub, root, inline, noTabs, chat, onRefresh, ptr} */
function page(o){
  const el = document.createElement('div');
  el.className = 'screen' + (o.root ? ' root' : '') + (o.inline ? ' inline' : '') + (o.noTabs ? ' no-tabs' : '') + (o.chat ? ' chat' : '');
  el._t0 = Date.now();
  el.innerHTML = `<div class="scroller"><div class="ptr"><div class="spin"></div></div><div class="lt"><h1 class="large-title"></h1><div class="lt-sub"></div></div><div class="body ${o.cls||''}"></div></div>
    <div class="scroll-edge is-hidden"></div>
    <div class="navbar">${o.root ? '<span class="nb-sp"></span>' : `<button class="glass icon-btn is-pressable" data-back aria-label="Назад">${ic('back','', 'bold')}</button>`}<div class="nb-title"></div><div class="nb-acts"></div></div>`;
  const scroller = el.querySelector('.scroller'), edge = el.querySelector('.scroll-edge');
  const back = el.querySelector('[data-back]'); if(back) back.onclick = () => nav.back();
  const scr = { el, scroller, body: el.querySelector('.body'), refresh: o.onRefresh,
    title(t, sub){
      el.querySelector('.large-title').textContent = t || '';
      el.querySelector('.lt-sub').textContent = sub || '';
      el.querySelector('.lt-sub').style.display = sub ? '' : 'none';
      const nt = el.querySelector('.nb-title'); nt.classList.remove('has-cap'); nt.innerHTML = esc(t||'') + (sub ? `<small>${esc(sub)}</small>` : '');
    },
    capsule(html){ const nt = el.querySelector('.nb-title'); nt.classList.add('has-cap'); nt.innerHTML = `<div class="glass chat-cap">${html}</div>`; glassInit(nt); },
    action(icon, fn, badge){ const b = document.createElement('button'); b.className = 'glass icon-btn is-pressable'; b.innerHTML = ic(icon, '', 'bold') + (badge?`<span class="badge">${badge}</span>`:''); b.onclick = fn; el.querySelector('.nb-acts').appendChild(b); glassInit(b); return b; } };
  scr.title(o.title, o.sub);
  let ticking = false;
  scroller.addEventListener('scroll', () => { if(ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false;
    const y = scroller.scrollTop; edge.classList.toggle('is-hidden', y < 4); el.classList.toggle('is-scrolled', y > 40); }); }, {passive:true});
  if(o.ptr !== false && o.onRefresh) attachPTR(scr, o.onRefresh);
  glassInit(el);
  return scr;
}

function attachPTR(scr, cb){
  const b = scr.scroller, ind = scr.el.querySelector('.ptr'); let y0 = null, d = 0;
  b.addEventListener('touchstart', e => { y0 = b.scrollTop <= 0 ? e.touches[0].clientY : null; d = 0; }, {passive:true});
  b.addEventListener('touchmove', e => { if(y0===null) return; d = Math.max(0, e.touches[0].clientY - y0); ind.style.transition='none'; ind.style.height = Math.min(64, d/2.4)+'px'; }, {passive:true});
  b.addEventListener('touchend', async () => { ind.style.transition=''; if(y0!==null && d > 120){ ind.style.height='48px'; try{ await cb(); }finally{ ind.style.height='0'; } } else ind.style.height='0'; y0 = null; });
  scr.ptr = ind;
}

const topScreen = () => ST.stack[ST.stack.length-1] || ST.roots[ST.tab];
function syncTabbar(){ const s = topScreen(); if(tabbarEl) tabbarEl.classList.toggle('is-hidden', !!(s && (s.el.classList.contains('no-tabs') || s.el.classList.contains('chat')))); }

const nav = {
  push(name, params){
    const s = SCREENS[name](params||{});
    s.name = name;
    ST.stack.push(s); stackEl.appendChild(s.el);
    const prev = ST.stack[ST.stack.length-2] || ST.roots[ST.tab];
    if(prev) setTimeout(() => { if(topScreen() === s) prev.el.style.visibility = 'hidden'; }, 460);
    syncTabbar();
    return s;
  },
  back(){
    if(closeSheet()) return true;
    if(ST.stack.length){
      const s = ST.stack.pop();
      const top = topScreen();
      if(top){ top.el.style.visibility = ''; if(top.onShow) top.onShow(); }
      s.el.classList.add('out'); setTimeout(() => s.el.remove(), 280);
      syncTabbar();
      return true;
    }
    if(ST.tab !== 'home'){ nav.tab('home'); return true; }
    return false;
  },
  tab(t){
    ST.stack.forEach(s => s.el.remove()); ST.stack = [];
    const same = ST.tab === t && ST.roots[t];
    ST.tab = t;
    Object.keys(ST.roots).forEach(k => ST.roots[k].el.style.display = k===t ? '' : 'none');
    if(!ST.roots[t]){ const s = SCREENS['tab_'+t](); ST.roots[t] = s; stackEl.appendChild(s.el); }
    else { const r = ST.roots[t]; r.el.style.visibility=''; if(same) r.scroller.scrollTo({top:0, behavior:'smooth'}); else if(r.onShow) r.onShow(); }
    const tabs = tabbarEl.querySelectorAll('.tab'); let act = null;
    tabs.forEach(b => { const on = b.dataset.t===t; b.classList.toggle('is-active', on); if(on) act = b; });
    if(act && tabbarEl._lgMove) tabbarEl._lgMove(act);
    syncTabbar();
  }
};
window.addEventListener('resize', () => { const a = tabbarEl && tabbarEl.querySelector('.tab.is-active'); if(a && tabbarEl._lgMove) tabbarEl._lgMove(a, true); });
window.SS = { onBack(){ if(closeMenu()) return; if(!nav.back()){ if(window.Native && Native.exit) Native.exit(); } } };
window.addEventListener('keydown', e => { if(e.key==='Escape') window.SS.onBack(); });

/* автооновлення, коли повертаєшся в застосунок */
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if(document.hidden){ hiddenAt = Date.now(); return; }
  if(hiddenAt && Date.now() - hiddenAt > 60000){ const s = topScreen(); if(s && s.refresh) s.refresh(); refreshBadges(); }
});

/* ================= шит (скло), алерт, контекстне меню ================= */
function openSheet(title, html, onMount){
  const root = $('#sheet-root');
  root.classList.remove('closing');
  root.innerHTML = `<div class="scrim"></div><section class="glass is-thick sheet" data-lg-refract="off"><div class="grab"></div>${title?`<div class="sh">${title}</div>`:''}<div class="sb">${html}</div></section>`;
  root.querySelector('.scrim').onclick = closeSheet;
  const sh = root.querySelector('.sheet'); let y0 = null;
  sh.querySelector('.grab').addEventListener('touchstart', e => y0 = e.touches[0].clientY, {passive:true});
  sh.addEventListener('touchmove', e => { if(y0!==null){ const d = e.touches[0].clientY-y0; if(d>0){ sh.style.animation='none'; sh.style.transform=`translateY(${d}px)`; } } }, {passive:true});
  sh.addEventListener('touchend', () => { if(y0!==null){ const d = parseFloat((sh.style.transform.match(/[\d.]+/)||[0])[0]); if(d>100) closeSheet(); else { sh.style.transition='transform .5s var(--spring)'; sh.style.transform=''; } } y0=null; });
  glassInit(root);
  if(onMount) onMount(root.querySelector('.sb'), sh);
  return root.querySelector('.sb');
}
function closeSheet(){
  const root = $('#sheet-root');
  if(root.innerHTML && !root.classList.contains('closing')){
    root.classList.add('closing');
    setTimeout(() => { if(root.classList.contains('closing')){ root.innerHTML = ''; root.classList.remove('closing'); } }, 280);
    return true;
  }
  return false;
}
// алерт iOS: дві кнопки-капсули поруч
function confirmBox(title, text, okText, danger){
  return new Promise(res => {
    const root = $('#sheet-root'); root.classList.remove('closing');
    root.innerHTML = `<div class="scrim"></div><div class="glass is-thick alert" data-lg-refract="off"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="actions"><button class="a-cancel">Скасувати</button><button class="a-ok ${danger?'danger':''}">${esc(okText||'Так')}</button></div></div>`;
    glassInit(root);
    const done = v => { closeSheet(); res(v); };
    root.querySelector('.scrim').onclick = () => done(false);
    root.querySelector('.a-cancel').onclick = () => done(false);
    root.querySelector('.a-ok').onclick = () => done(true);
  });
}
// контекстне меню: скло з темним краєм біля елемента
let menuRoot = null;
function openMenu(anchor, items){
  closeMenu();
  menuRoot = document.createElement('div');
  menuRoot.innerHTML = `<div class="menu-scrim"></div><div class="glass is-thick menu" data-lg-refract="off">${items.map((it,i) => it === '-' ? '<div class="menu-sep"></div>' :
    `<button class="menu-item ${it.danger?'is-destructive':''}" data-i="${i}"><span>${esc(it.label)}</span>${ic(it.icon)}</button>`).join('')}</div>`;
  document.body.appendChild(menuRoot);
  const m = menuRoot.querySelector('.menu'), r = anchor.getBoundingClientRect(), W = innerWidth, H = innerHeight, mw = 230, mh = m.offsetHeight;
  let left = Math.min(Math.max(12, r.left + r.width/2 - mw/2), W - mw - 12), top = r.bottom + 10;
  if(top + mh > H - 20) top = Math.max(20, r.top - mh - 10);
  m.style.left = left+'px'; m.style.top = top+'px'; m.style.width = mw+'px';
  m.style.setProperty('--ox', (r.left + r.width/2 - left)+'px'); m.style.setProperty('--oy', top > r.top ? '0%' : '100%');
  // копія повідомлення лишається чіткою над розмитим фоном
  const cl = anchor.cloneNode(true); cl.classList.add('lift'); cl.classList.remove('new');
  Object.assign(cl.style, {position:'fixed', left:r.left+'px', top:r.top+'px', width:r.width+'px', margin:'0', zIndex:'61', maxWidth:'none'});
  menuRoot.insertBefore(cl, m);
  anchor.style.visibility = 'hidden';
  menuRoot._anchor = anchor;
  glassInit(menuRoot);
  menuRoot.querySelector('.menu-scrim').onclick = closeMenu;
  m.onclick = e => { const b = e.target.closest('[data-i]'); if(!b) return; const it = items[+b.dataset.i]; closeMenu(); if(it && it.fn) it.fn(); };
}
function closeMenu(){ if(!menuRoot) return false; if(menuRoot._anchor) menuRoot._anchor.style.visibility = ''; menuRoot.remove(); menuRoot = null; return true; }

/* ================= загальні блоки ================= */
const skel = (n) => Array.from({length:n||4}, () => '<div class="skel"></div>').join('');
const empty = (text, icon) => `<div class="empty">${ic(icon||'info')}<div>${esc(text)}</div></div>`;
function errorBox(e, retry){
  const paid = e && (e.status === 403 || e.status === 402);
  const div = document.createElement('div');
  div.innerHTML = `<div class="empty">${ic(e && e.network ? 'wifi' : 'info')}<div style="margin-bottom:16px">${esc(e && e.message || 'Помилка')}</div>
    ${retry?'<button class="btn ghost" data-r>'+ic('refresh')+'Спробувати ще</button>':''}
    ${paid?'<div class="sp"></div><button class="btn ghost" data-w>'+ic('web')+'Відкрити у Web-версії</button>':''}</div>`;
  if(retry) div.querySelector('[data-r]').onclick = retry;
  if(paid) div.querySelector('[data-w]').onclick = () => openExt(API.webUrl());
  return div;
}
const offlineBanner = r => r && r.offline ? `<div class="banner">${ic('wifi')}Немає інтернету — показано збережені дані${r.savedAt?' від '+fdate(new Date(r.savedAt), true):''}</div>` : '';

/* ===== Швидке завантаження: спершу збережене (миттєво), потім свіже з сервера =====
   load(scr, async (G) => { const r = await G(path); ...малюємо... })
   1) G віддає дані з кешу — екран з'являється одразу;
   2) G йде на сервер — якщо дані змінились, екран перемальовується. */
async function load(scr, fn){
  const sig = {}; let shown = false;
  const G1 = path => { const c = API.peek(path); if(!c) return Promise.reject({nocache:true}); sig[path] = JSON.stringify(c.d); return Promise.resolve({data:c.d, headers:c.h||{}, cached:true, savedAt:c.t}); };
  try{ await fn(G1); shown = true; }catch(e){ if(!e || !e.nocache) console.error(e); }
  const G2 = async (path, o) => { const r = await API.get(path, o);
    if(shown && !r.offline && sig[path] !== undefined && JSON.stringify(r.data) === sig[path]) throw {unchanged:true};
    if(shown && r.offline) throw {unchanged:true, offline:true};
    return r; };
  try{ await fn(G2); }
  catch(e){
    if(e && e.unchanged){ if(e.offline) toast('Немає інтернету — показано збережені дані'); return; }
    if(shown){ if(e && e.network) toast('Немає інтернету — показано збережені дані'); else console.error(e); return; }
    console.error(e); scr.body.innerHTML = ''; scr.body.appendChild(errorBox(e, () => { scr.body.innerHTML = skel(4); load(scr, fn); }));
  }
}
// те саме для одного запиту з власним малюванням
function swr(path, render, onError){
  const c = API.peek(path); const s = c ? JSON.stringify(c.d) : null;
  if(c){ try{ render({data:c.d, headers:c.h||{}, cached:true, savedAt:c.t}); }catch(e){ console.error(e); } }
  return API.get(path).then(r => { if(!c || r.offline || JSON.stringify(r.data) !== s) render(r); return r; })
    .catch(e => { if(c){ if(e && e.network) toast('Немає інтернету — показано збережені дані'); } else if(onError) onError(e); else console.error(e); });
}

/* ================= ВХІД ================= */
function showLogin(){
  app.innerHTML = '';
  const el = document.createElement('div'); el.className = 'login';
  el.innerHTML = `<div class="logo">${ic('book','', 'fill')}</div><h2>Smart School<span style="color:var(--accent)">+</span></h2><p class="sub">Електронний щоденник у новому вигляді</p>
    <div>
      <div class="sec-t" style="margin-top:0">Ваша школа</div>
      <button class="field proj" data-proj><span class="ell" data-pn>${esc(LS.get('projectName','') || 'Оберіть місто та проєкт')}</span>${ic('chev','chev')}</button>
      <div class="sec-t">Вхід</div>
      <input class="field" data-u placeholder="Логін" autocapitalize="none" autocomplete="username">
      <input class="field" data-p placeholder="Пароль" type="password" autocomplete="current-password">
      <div class="sp"></div>
      <button class="btn" data-go>Увійти</button>
      <button class="link" data-restore>Забули пароль?</button>
    </div>
    <button class="link" data-demo style="margin-top:auto">Подивитися демо без входу</button>`;
  app.appendChild(el);
  const go = el.querySelector('[data-go]');
  el.querySelector('[data-proj]').onclick = () => pickProject(name => { el.querySelector('[data-pn]').textContent = name; });
  el.querySelector('[data-p]').addEventListener('keydown', e => { if(e.key==='Enter') go.click(); });
  el.querySelector('[data-u]').addEventListener('keydown', e => { if(e.key==='Enter') el.querySelector('[data-p]').focus(); });
  go.onclick = async () => {
    const u = el.querySelector('[data-u]').value.trim(), p = el.querySelector('[data-p]').value;
    if(!API.S.frontend){ toast('Спершу оберіть свою школу'); return; }
    if(!u || !p){ toast('Введіть логін і пароль'); return; }
    go.disabled = true; go.innerHTML = '<div class="spin"></div>';
    try{ API.setDemo(false); await API.login(u, p); LS.del('user'); LS.del('pupils'); await startApp(); }
    catch(e){ toast(e.message || 'Не вдалося увійти'); go.disabled = false; go.textContent = 'Увійти'; }
  };
  el.querySelector('[data-demo]').onclick = async () => { API.setDemo(true); await API.login(); startApp(); };
  el.querySelector('[data-restore]').onclick = () => { if(!API.S.frontend){ toast('Спершу оберіть свою школу'); return; } restoreFlow(); };
}

async function pickProject(done){
  const sb = openSheet('Ваше місто', skel(3));
  try{
    const cities = await API.cities();
    const list = (Array.isArray(cities)?cities:[]).map(c => ({id:c.id, name:c.name}));
    const render = (q) => { sb.querySelector('[data-l]').innerHTML = list.filter(c => !q || c.name.toLowerCase().includes(q)).map(c => `<div class="li" data-id="${esc(c.id)}" data-n="${esc(c.name)}"><div class="grow">${esc(c.name)}</div>${ic('chev','chev')}</div>`).join('') || empty('Нічого не знайдено'); };
    sb.innerHTML = `<div class="search">${ic('search')}<input placeholder="Пошук міста"></div><div class="list" data-l></div>`;
    sb.querySelector('input').oninput = e => render(e.target.value.toLowerCase().trim());
    render('');
    sb.querySelector('[data-l]').onclick = async e => {
      const li = e.target.closest('.li'); if(!li) return;
      const s2 = openSheet(esc(li.dataset.n), skel(2));
      try{
        const pr = await API.projects(li.dataset.id);
        const arr = Array.isArray(pr) ? pr : [];
        s2.innerHTML = arr.length ? `<div class="list">${arr.map((p,i) => `<div class="li" data-i="${i}"><div class="grow">${esc(p.name)}</div>${ic('chev','chev')}</div>`).join('')}</div>` : empty('Для цього міста немає проєктів');
        s2.onclick = ev => { const x = ev.target.closest('.li'); if(!x) return; const p = arr[+x.dataset.i];
          API.setProject(p.frontend_url, p.backend_url); LS.set('projectName', li.dataset.n+' · '+p.name); closeSheet(); done(li.dataset.n+' · '+p.name); };
      }catch(err){ s2.innerHTML = ''; s2.appendChild(errorBox(err)); }
    };
  }catch(e){ sb.innerHTML = ''; sb.appendChild(errorBox(e)); }
}

function restoreFlow(){
  const sb = openSheet('Відновлення пароля', `<p class="muted small" style="margin:0 6px 14px">Введіть e-mail або номер телефону, вказаний у профілі. Ми надішлемо код.</p><input class="field" data-e placeholder="E-mail або телефон" autocapitalize="none"><button class="btn" data-n>Надіслати код</button>`);
  sb.querySelector('[data-n]').onclick = async () => {
    const v = sb.querySelector('[data-e]').value.trim(); if(!v) return;
    try{
      const isMail = v.includes('@');
      await API.restore(isMail ? {email:v} : {mobile:v});
      sb.innerHTML = `<p class="muted small" style="margin:0 6px 14px">Введіть код із повідомлення.</p><input class="field" data-c placeholder="Код" inputmode="numeric"><button class="btn" data-n>Далі</button>`;
      sb.querySelector('[data-n]').onclick = async () => {
        const code = sb.querySelector('[data-c]').value.trim(); if(!code) return;
        try{
          const r = await API.restore({email:v, code});
          const token = r && (r.token || (r.data && r.data.token));
          sb.innerHTML = `<input class="field" data-p1 type="password" placeholder="Новий пароль"><input class="field" data-p2 type="password" placeholder="Повторіть пароль"><button class="btn" data-n>Зберегти</button>`;
          sb.querySelector('[data-n]').onclick = async () => {
            const a = sb.querySelector('[data-p1]').value, b = sb.querySelector('[data-p2]').value;
            if(!a || a!==b){ toast('Паролі не збігаються'); return; }
            try{ await API.restore({password:a, token}); closeSheet(); toast('Пароль змінено. Увійдіть з новим паролем'); }catch(e){ toast(e.message); }
          };
        }catch(e){ toast(e.message); }
      };
    }catch(e){ toast(e.message); }
  };
}

/* ================= СТАРТ ================= */
function setPupils(list){
  ST.pupils = Array.isArray(list) ? list : [];
  if(!ST.pupils.some(p => String(p.id) === String(ST.pupilId))) ST.pupilId = ST.pupils[0] ? ST.pupils[0].id : null;
}
async function startApp(){
  app.innerHTML = '';
  stackEl = document.createElement('div'); stackEl.className = 'stack'; app.appendChild(stackEl);
  tabbarEl = document.createElement('nav'); tabbarEl.className = 'glass tabbar'; tabbarEl.dataset.manual = '1';
  tabbarEl.innerHTML = [['home','home','Головна'],['diary','diary','Щоденник'],['news','news','Новини'],['chat','chat','Діалоги'],['more','menu','Ще']]
    .map(t => `<button class="tab ${t[0]==='home'?'is-active':''}" data-t="${t[0]}">${ic(t[1],'','fill')}<span>${t[2]}</span><span class="badge" data-b="${t[0]}" style="display:none"></span></button>`).join('');
  app.appendChild(tabbarEl);
  glassInit(tabbarEl);
  tabbarEl.onclick = e => { const b = e.target.closest('.tab'); if(b) nav.tab(b.dataset.t); };
  ST.roots = {}; ST.stack = []; ST.tab = 'home';

  // Швидкий старт: якщо вже входили — показуємо одразу, а профіль оновлюємо у фоні
  const cachedUser = LS.get('user', null);
  if(cachedUser && cachedUser.token === API.S.token){
    ST.user = cachedUser;
    if(ST.user.parentID) setPupils(LS.get('pupils', [])); else { ST.pupilId = ST.user.pupilID; ST.pupils = []; }
    nav.tab('home');
    refreshProfile(true);
  } else {
    const ok = await refreshProfile(false); if(!ok) return;
    nav.tab('home');
  }
  setTimeout(refreshBadges, 2500);
  setTimeout(() => API.get('common/config').then(r => ST.config = r.data || {}).catch(() => {}), 3500);
}
async function refreshProfile(background){
  const pupilsReq = API.get('index/pupils').catch(e => null); // для батьків; учням сервер просто відмовить
  try{
    const r = await API.get('auth/info', {timeout: background ? 20000 : 12000});
    ST.user = Object.assign({}, r.data, {token: API.S.token});
  }catch(e){
    if(e.status === 401 || !API.isLogged()){ showLogin(); return false; }
    if(!background) ST.user = LS.get('user', null) || {token: API.S.token};
    return true;
  }
  LS.set('user', ST.user);
  if(ST.user.parentID){
    const before = JSON.stringify(ST.pupils.map(p => p.id));
    const r = await pupilsReq; if(r && Array.isArray(r.data)){ setPupils(r.data); LS.set('pupils', ST.pupils); } else if(!background) setPupils([]);
    if(background && before !== JSON.stringify(ST.pupils.map(p => p.id)) && ST.roots.home && ST.roots.home.refresh) ST.roots.home.refresh();
  } else { ST.pupilId = ST.user.pupilID; ST.pupils = []; }
  return true;
}
API.onUnauthorized = () => { toast('Сесія завершилась. Увійдіть знову'); LS.del('user'); showLogin(); };

async function refreshBadges(){
  try{
    const r = await API.get('message/dialogs');
    const n = (Array.isArray(r.data)?r.data:[]).reduce((a, d) => a + (+d.newMessagesCount||0), 0);
    setBadge('chat', n);
  }catch(e){}
  try{
    const r = await API.get('index/news');
    const arr = Array.isArray(r.data) ? r.data : [];
    const seen = LS.get('seenNews', null);
    if(seen === null && arr[0]) LS.set('seenNews', arr.map(x=>x.id));
    else setBadge('news', arr.filter(x => !(seen||[]).includes(x.id)).length);
  }catch(e){}
}
function setBadge(t, n){ const b = tabbarEl && tabbarEl.querySelector(`[data-b="${t}"]`); if(!b) return; b.style.display = n ? '' : 'none'; b.textContent = n > 99 ? '99+' : n; }


/* ================= ЕКРАНИ ================= */
const SCREENS = {};

/* ---------- Головна ---------- */
SCREENS.tab_home = () => {
  const scr = page({title:'Головна', root:true, onRefresh: () => render()});
  scr.body.innerHTML = skel(4);
  let busy = false, lastSig = null;
  const paths = pid => { const mon = monday(new Date()); return ['index/pupil&id='+pid, 'index/timetable', 'journal/index&id='+pid+'&dateFrom='+ymd(mon)+'&dateTo='+ymd(addDays(mon,6))]; };
  // 1) миттєво — зі збереженого; 2) свіже з сервера, перемальовуємо лише якщо щось змінилось
  async function render(){
    const pid = ST.pupilId;
    if(!pid){ scr.body.innerHTML = empty(ST.user && ST.user.parentID ? 'До вашого профілю ще не приєднано жодного учня. Це можна зробити у Web-версії.' : 'Немає даних учня', 'users'); return; }
    const [p1, p2, p3] = paths(pid);
    const c1 = API.peek(p1), c2 = API.peek(p2), c3 = API.peek(p3);
    if(c1 && lastSig === null){ draw(pid, {data:c1.d}, {data:c2 ? c2.d : []}, {data:c3 ? c3.d : []}); lastSig = JSON.stringify([c1.d, c2 && c2.d, c3 && c3.d]); }
    if(busy) return; busy = true;
    try{
      const [pr, tt, wk] = await Promise.all([
        API.get(p1),
        API.get(p2).catch(() => ({data: c2 ? c2.d : []})),
        API.get(p3).catch(() => ({data: c3 ? c3.d : []}))
      ]);
      if(pid !== ST.pupilId) return;
      const sig = JSON.stringify([pr.data, tt.data, wk.data]);
      if(sig !== lastSig || pr.offline){ lastSig = sig; draw(pid, pr, tt, wk); }
    }catch(e){
      if(lastSig === null){ scr.body.innerHTML=''; scr.body.appendChild(errorBox(e, render)); }
      else if(e && e.network) toast('Немає інтернету — показано збережені дані');
    }finally{ busy = false; }
  }
  function draw(pid, pr, tt, wk){
    const pupil = pr.data || {};
    ST.pupil = pupil;
    const lessons = Array.isArray(wk.data) ? wk.data : [];
    const bells = []; (Array.isArray(tt.data)?tt.data:[]).forEach(s => (s.timetable||[]).forEach(b => bells.push(b)));
    const today = new Date();
    const todayL = lessons.filter(l => sameDay(pdate(l.date), today)).sort((a,b)=>(+a.number||0)-(+b.number||0));
    const tomorrow = lessons.filter(l => { const d = pdate(l.date); return d && d > today && !sameDay(d, today); }).sort((a,b)=> (pdate(a.date)-pdate(b.date)) || ((+a.number||0)-(+b.number||0)));
    const recentMarks = [];
    lessons.slice().sort((a,b)=>pdate(b.date)-pdate(a.date)).forEach(l => (l.marks||[]).forEach(m => { if(markInfo(m)) recentMarks.push({l, m}); }));
    const nums = recentMarks.map(x => markInfo(x.m)).filter(i => i && i.n!=null);
    const weekAvg = nums.length ? nums.reduce((a,i)=>a+(i.max && i.max!==12 ? i.n/i.max*12 : i.n),0)/nums.length : null;
    const teacher = pupil.class && pupil.class.teacher;
    const hasMany = ST.pupils.length > 1;
    const firstName = pupil.firstname || fname(pupil.fullName).split(' ')[1] || fname(pupil.fullName);
    const hr = today.getHours(); const greet = hr<5?'Доброї ночі':hr<12?'Доброго ранку':hr<18?'Доброго дня':'Доброго вечора';
    const absN = lessons.filter(isAbsent).length;

    let html = offlineBanner(pr);
    html += `<div class="hero">
      ${hasMany ? `<div class="chips" style="margin-bottom:16px">${ST.pupils.map(p => `<button class="chip ${String(p.id)===String(pid)?'on':''}" data-pupil="${esc(p.id)}">${esc(p.firstname || fname(p.fullName))}</button>`).join('')}</div>` : ''}
      <div class="row">${avatar(pupil.fullName, pupil.image, 'lg')}
        <div class="grow"><div class="small muted">${greet}!</div><div class="hero-name ell">${esc(fname(pupil.fullName) || firstName)}</div>
        <div class="small muted ell">${pupil.class ? esc(pupil.class.name)+' клас' : ''}${teacher ? ' · кл. керівник '+esc(fname(teacher.fullName).split(' ').slice(0,2).join(' ')) : ''}</div></div></div>
      ${teacher && teacher.id ? `<div class="row" style="margin-top:16px"><button class="chip" data-teacher>Написати кл. керівнику</button></div>` : ''}
    </div>`;

    const nowCard = nowInfo(todayL, bells);
    if(nowCard) html += nowCard;

    const showList = todayL.length ? todayL : tomorrow.filter(l => sameDay(pdate(l.date), pdate(tomorrow[0] && tomorrow[0].date)));
    const listTitle = todayL.length ? 'Сьогодні' : (showList.length ? WDF[pdate(showList[0].date).getDay()] : 'Сьогодні');
    html += `<div class="sec-t">${listTitle}<button data-go="daybook">Щоденник</button></div>`;
    if(showList.length){
      html += `<div class="list">${showList.map(l => `<div class="li" data-lesson="${esc(l.id)}">
        <div class="ic" style="--c:${colorFor(nm(l.predmet))}"><b>${esc(l.number||'')}</b></div>
        <div class="grow"><div class="b ell">${esc(nm(l.predmet))}</div><div class="xs muted ell">${hasHw(l) ? 'Д/з: '+esc(stripHtml(hwHtml(l)).slice(0,60)) : (bellText(bells, l.number) || esc(txt(l.topic)))}</div></div>
        <div class="marks">${realMarks(l).map(m => markHtml(m, true)).join('')}${isAbsent(l)?'<span class="pill r">н</span>':''}</div></div>`).join('')}</div>`;
    } else html += `<div class="card muted small" style="text-align:center">Уроків немає — можна відпочити</div>`;

    html += `<div class="sec-t">Оцінки цього тижня</div>`;
    if(recentMarks.length){
      html += `<div class="card"><div class="row" style="margin-bottom:10px">${ring(weekAvg, 12)}<div class="grow"><div class="b" style="font-size:17px">Середній бал тижня</div><div class="small muted">${nums.length} ${plural(nums.length,'оцінка','оцінки','оцінок')} · ${absN} ${plural(absN,'пропуск','пропуски','пропусків')}</div></div></div>
        ${recentMarks.slice(0,8).map(x => `<div class="row" style="padding:8px 0;border-top:.5px solid var(--sep)" data-lesson="${esc(x.l.id)}">${markHtml(x.m, true)}<div class="grow ell small"><b>${esc(nm(x.l.predmet))}</b> <span class="muted">· ${WD[pdate(x.l.date).getDay()]}${x.m.markType && x.m.markType.name ? ' · '+esc(x.m.markType.name) : ''}</span></div></div>`).join('')}</div>`;
    } else html += `<div class="card muted small" style="text-align:center">Цього тижня оцінок ще немає</div>`;

    html += `<div class="sec-t">Розділи</div><div class="card"><div class="tiles">${tiles().map((t,i) => `<button class="tile" data-tile="${i}"><div class="ti" style="--c:${t[2]}">${ic(t[1],'','fill')}</div>${t[0]}</button>`).join('')}</div></div>`;
    scr.body.innerHTML = html;
    scr.body.onclick = e => {
      const pc = e.target.closest('[data-pupil]'); if(pc){ if(String(pc.dataset.pupil) === String(ST.pupilId)) return; ST.pupilId = pc.dataset.pupil; LS.set('pupil', ST.pupilId); dropDiary(); lastSig = null; scr.body.innerHTML = skel(4); render(); return; }
      const l = e.target.closest('[data-lesson]'); if(l){ lessonSheet(lessons.find(x => String(x.id)===l.dataset.lesson), pid); return; }
      if(e.target.closest('[data-teacher]')){ nav.push('dialog', {id:teacher.id, title:fname(teacher.fullName), image:teacher.image}); return; }
      if(e.target.closest('[data-go="daybook"]')){ nav.tab('diary'); return; }
      const t = e.target.closest('[data-tile]'); if(t) tiles()[+t.dataset.tile][3]();
    };
  }
  function tiles(){
    const pid = ST.pupilId, cls = ST.pupil && ST.pupil.class ? ST.pupil.class.id : '';
    return [
      ['Щоденник','book','#0088FF', () => nav.tab('diary')],
      ['Домашні','hw','#6155F5', () => nav.push('daybook', {id:pid, mode:'homework'})],
      ['Оцінки','chart','#34C759', () => nav.push('stats', {id:pid})],
      ['Підсумкові','table','#FF8D28', () => nav.push('total', {id:pid})],
      ['Пропуски','cal','#FF383C', () => nav.push('attendance', {id:pid})],
      ['Рейтинг','star','#CB30E0', () => nav.push('rating', {id:pid, cls})],
      ['Табель','award','#00C3D0', () => nav.push('reportcard', {id:pid, cls})],
      ['Поведінка','thumb','#FF2D55', () => nav.push('discipline', {id:pid, cls})],
      ['Дзвінки','bell','#5856D6', () => nav.push('timetable')],
      ['Індивідуальні','user','#00C0E8', () => nav.push('daybook', {id:pid, mode:'individuals'})],
      ['Тестування','test','#30B94D', () => openExt(API.webUrl())],
      ['Web-версія','web','#8E8E93', () => openExt(API.webUrl())]
    ];
  }
  render();
  return scr;
};
// щоденник як окрема вкладка; при зміні дитини — перебудовуємо
function dropDiary(){ if(ST.roots.diary){ ST.roots.diary.el.remove(); delete ST.roots.diary; } }
SCREENS.tab_diary = () => SCREENS.daybook({id: ST.pupilId, mode:'index', root:true});

function plural(n, a, b, c){ n = Math.abs(n)%100; const n1 = n%10; if(n>10&&n<20) return c; if(n1>1&&n1<5) return b; if(n1===1) return a; return c; }
function bellText(bells, num){ const b = bells.find(x => String(x.number)===String(num)); return b ? hm(b.from)+'–'+hm(b.to) : ''; }
const hm = s => String(s||'').split(':').slice(0,2).join(':');
const toMin = s => { const p = String(s||'').split(':'); return (+p[0])*60 + (+p[1]||0); };
function nowInfo(todayL, bells){
  if(!todayL.length || !bells.length) return '';
  const now = new Date(), m = now.getHours()*60 + now.getMinutes();
  const withB = todayL.map(l => ({l, b: bells.find(x => String(x.number)===String(l.number))})).filter(x => x.b);
  if(!withB.length) return '';
  const cur = withB.find(x => m >= toMin(x.b.from) && m < toMin(x.b.to));
  const next = withB.find(x => toMin(x.b.from) > m);
  if(cur){
    const total = toMin(cur.b.to)-toMin(cur.b.from), left = toMin(cur.b.to)-m;
    return `<div class="card now">${ring(total-left, total, left+'хв')}<div class="grow"><div class="xs b" style="color:var(--accent);letter-spacing:.2px">ЗАРАЗ · ${esc(cur.l.number)} УРОК</div><div class="b" style="font-size:18px;letter-spacing:-.4px">${esc(nm(cur.l.predmet))}</div><div class="small muted">до кінця ${left} хв${next?' · далі '+esc(nm(next.l.predmet)):''}</div></div></div>`;
  }
  if(next){
    const left = toMin(next.b.from)-m;
    if(left > 180) return '';
    return `<div class="card now"><div class="ti">${ic('clock','','fill')}</div><div class="grow"><div class="xs b" style="color:var(--accent);letter-spacing:.2px">ДАЛІ · ${esc(next.l.number)} УРОК О ${hm(next.b.from)}</div><div class="b" style="font-size:18px;letter-spacing:-.4px">${esc(nm(next.l.predmet))}</div><div class="small muted">${left < 60 ? 'через '+left+' хв' : 'через '+Math.floor(left/60)+' год '+(left%60)+' хв'}</div></div></div>`;
  }
  return '';
}

/* ---------- Урок (деталі) ---------- */
async function lessonSheet(base, pupilId, individual){
  if(!base) return;
  const sb = openSheet(esc(nm(base.predmet)), skel(2));
  let d = base;
  try{ const r = await API.get('journal/'+(individual?'individual':'lesson')+'&id='+base.id+'&pupil='+pupilId); if(r.data && typeof r.data === 'object' && !Array.isArray(r.data)) d = Object.assign({}, base, r.data); }catch(e){}
  const hwText = stripHtml(hwHtml(d));
  const teacher = d.teacher || {};
  let h = `<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:12px">
    <span class="pill i">${ic('cal')}${fdate(d.date)}</span>${d.number?`<span class="pill i">${esc(d.number)} урок</span>`:''}
    ${d.class && txt(d.class) ? `<span class="pill i">${esc(txt(d.class))}</span>`:''}${d.group && txt(d.group) ? `<span class="pill i">${esc(txt(d.group))}</span>`:''}${txt(d.classroom)?`<span class="pill i">каб. ${esc(txt(d.classroom).replace(/^каб\.?\s*/i,''))}</span>`:''}</div>`;
  if(realMarks(d).length || isAbsent(d) || isLate(d)){
    h += `<div class="card tight"><div class="xs b muted" style="margin-bottom:8px">ОЦІНКИ ТА ПРИМІТКИ</div>`;
    realMarks(d).forEach(m => { h += `<div class="row" style="margin-bottom:8px">${markHtml(m)}<div class="grow small">${esc(m.markType && m.markType.name || 'Оцінка')}${m.notice && m.notice.text ? `<div class="${m.notice.type>0?'':'muted'}" style="color:${m.notice.type>0?'var(--good)':m.notice.type<0?'var(--bad)':''}">${esc(m.notice.text)}</div>`:''}</div></div>`; });
    if(isAbsent(d)) h += `<span class="pill r">${ic('x')}Учень був відсутній</span> `;
    if(isLate(d)) h += `<span class="pill m">${ic('clock')}Учень запізнився</span>`;
    h += `</div>`;
  }
  if(d.topic) h += `<div class="card tight"><div class="xs b muted">ТЕМА УРОКУ</div><div style="margin-top:4px">${esc(txt(d.topic))}</div></div>`;
  h += `<div class="card tight"><div class="xs b muted">ДОМАШНЄ ЗАВДАННЯ</div><div class="html" style="margin-top:4px">${hasHw(d) ? safeHtml(hwHtml(d)) : '<span class="muted">Не задано</span>'}</div>
    ${d.homework && typeof d.homework === 'object' && d.homework.created ? `<div class="xs faint" style="margin-top:6px">Створено: ${fdate(d.homework.created, true)}${d.homework.updated && d.homework.updated!==d.homework.created ? ' · оновлено: '+fdate(d.homework.updated, true) : ''}</div>`:''}
    ${hwText ? `<div class="row" style="margin-top:10px;gap:8px"><button class="chip" data-copy>${'Копіювати'}</button><button class="chip" data-share>Поділитися</button></div>`:''}</div>`;
  const media = [].concat(d.media||[], (d.homework && typeof d.homework === 'object' && d.homework.media)||[]);
  if(media.length) h += `<div class="list">${media.map(m => `<a class="li" data-ext="${esc(API.fileUrl(m.link||m.url||m.path))}">${ic('file','chev')}<div class="grow ell">${esc(m.name||'Файл')}</div></a>`).join('')}</div>`;
  if(teacher.fullName) h += `<div class="list"><div class="li" data-msg>${avatar(teacher.fullName, teacher.image, 'sm')}<div class="grow"><div class="b ell">${esc(fname(teacher.fullName))}</div><div class="xs muted">Написати викладачу</div></div>${ic('chat','chev')}</div></div>`;
  sb.innerHTML = h;
  sb.onclick = e => {
    if(e.target.closest('[data-copy]')) copy(nm(d.predmet)+': '+hwText);
    if(e.target.closest('[data-share]')) share('Д/З '+nm(d.predmet)+' ('+fdate(d.date)+'): '+hwText);
    if(e.target.closest('[data-msg]') && teacher.id){ closeSheet(); nav.push('dialog', {id:teacher.id, title:fname(teacher.fullName), image:teacher.image}); }
  };
}

/* ---------- Щоденник / Домашні / Індивідуальні ---------- */
SCREENS.daybook = (p) => {
  const titles = {index:'Щоденник', homework:'Домашні завдання', individuals:'Індивідуальні заняття'};
  const scr = page({title:titles[p.mode]||'Щоденник', root: !!p.root, onRefresh: () => fetchWeek()});
  let mon = monday(new Date()), sel = new Date(), data = [], lastRes = null;
  if(sel.getDay()===0 || sel.getDay()===6){ mon = addDays(mon, sel.getDay()===0 ? 1 : 7); sel = new Date(mon); } // на вихідних — показуємо наступний тиждень
  scr.action('cal', () => { const t = new Date(); if(t.getDay()===0 || t.getDay()===6){ mon = monday(addDays(t, t.getDay()===0 ? 1 : 2)); sel = new Date(mon); } else { mon = monday(t); sel = t; } fetchWeek(); });
  const wrap = document.createElement('div'); scr.body.appendChild(wrap);
  // тиждень: спершу збережений (миттєво), потім свіжий; сусідні тижні підвантажуємо наперед
  const wpath = m => 'journal/'+p.mode+'&id='+p.id+'&dateFrom='+ymd(m)+'&dateTo='+ymd(addDays(m,6));
  let req = 0;
  function fixSel(){ if(!data.some(l => sameDay(pdate(l.date), sel))){ const first = data.map(l=>pdate(l.date)).filter(Boolean).sort((a,b)=>a-b)[0]; if(first && !(sel >= mon && sel <= addDays(mon,6))) sel = first; } }
  function fetchWeek(){
    const my = ++req, m0 = new Date(mon), path = wpath(mon), c = API.peek(path), sig = c ? JSON.stringify(c.d) : null;
    if(c){ lastRes = {data:c.d}; data = Array.isArray(c.d) ? c.d : []; fixSel(); draw(); }
    else { data = []; wrap.innerHTML = head() + skel(4); bindHead(); }
    setTimeout(() => [-7, 7].forEach(dd => { const pp = wpath(addDays(m0, dd)); if(!API.peek(pp)) API.get(pp).catch(() => {}); }), 150);
    return API.get(path).then(r => {
      if(my !== req) return;
      if(!c || r.offline || JSON.stringify(r.data) !== sig){ lastRes = r; data = Array.isArray(r.data) ? r.data : []; fixSel(); draw(); }
    }).catch(e => {
      if(my !== req) return;
      if(c){ if(e && e.network) toast('Немає інтернету — показано збережені дані'); }
      else { wrap.innerHTML = head(); wrap.appendChild(errorBox(e, fetchWeek)); bindHead(); }
    });
  }
  function head(){
    const days = Array.from({length:7}, (x,i) => addDays(mon, i));
    const end = addDays(mon,6);
    return `<div class="weeknav"><button class="nbtn" data-pw>${ic('left')}</button><div class="grow">${mon.getDate()} ${MON[mon.getMonth()]} – ${end.getDate()} ${MON[end.getMonth()]}</div><button class="nbtn" data-nw>${ic('right')}</button></div>
      <div class="week card">${days.map(d => { const has = data.some(l => sameDay(pdate(l.date), d));
        return `<button class="day ${sameDay(d, sel)?'on':''} ${sameDay(d,new Date())?'today':''}" data-d="${ymd(d)}">${WD[d.getDay()]}<b>${d.getDate()}</b>${has?'<i></i>':''}</button>`; }).join('')}</div>`;
  }
  function bindHead(){
    wrap.querySelector('[data-pw]').onclick = () => { mon = addDays(mon,-7); sel = new Date(mon); fetchWeek(); };
    wrap.querySelector('[data-nw]').onclick = () => { mon = addDays(mon,7); sel = new Date(mon); fetchWeek(); };
    wrap.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { sel = pdate(b.dataset.d); draw(); });
  }
  function draw(){
    const ls = data.filter(l => sameDay(pdate(l.date), sel)).sort((a,b)=>(+a.number||0)-(+b.number||0));
    const mCount = ls.reduce((a,l)=>a+realMarks(l).length,0), hCount = ls.filter(hasHw).length;
    let h = offlineBanner(lastRes) + head();
    h += `<div class="sec-t">${WDF[sel.getDay()]}, ${sel.getDate()} ${MON[sel.getMonth()]}<span style="text-transform:none;letter-spacing:0;font-weight:600">${ls.length?`${ls.length} ${plural(ls.length,'урок','уроки','уроків')}`:''}${mCount?` · ${mCount} ${plural(mCount,'оцінка','оцінки','оцінок')}`:''}${hCount?` · ${hCount} д/з`:''}</span></div>`;
    if(!ls.length) h += empty(p.mode==='homework' ? 'На цей день домашніх завдань немає' : 'На обраний день розклад не сформовано', 'cal');
    ls.forEach(l => {
      h += `<div class="lesson" data-l="${esc(l.id)}"><div class="num"><b>${esc(l.number||'')}</b><span>${esc(hm(typeof l.time==='string'?l.time:'')||'')}</span></div>
        <div class="grow"><div class="row" style="align-items:flex-start"><div class="grow"><div class="ttl">${esc(nm(l.predmet))}</div>${txt(l.group) ? `<div class="xs muted">${esc(txt(l.group))}</div>`:''}</div>
          <div class="marks">${realMarks(l).map(m=>markHtml(m)).join('')}</div></div>
          ${isAbsent(l)?`<div style="margin-top:6px"><span class="pill r">${ic('x')}Відсутній</span></div>`:''}${isLate(l)?`<div style="margin-top:6px"><span class="pill m">${ic('clock')}Запізнився</span></div>`:''}
          ${(l.marks||[]).filter(m=>m.notice && m.notice.text).map(m=>`<div class="small row" style="gap:6px;margin-top:6px;color:${m.notice.type>0?'var(--good)':m.notice.type<0?'var(--bad)':'var(--muted)'}">${ic('chat','', 'fill').replace('<svg ','<svg style="width:15px;height:15px" ')}${esc(m.notice.text)}</div>`).join('')}
          ${l.topic && p.mode!=='homework' ? `<div class="small muted" style="margin-top:6px">${esc(txt(l.topic))}</div>`:''}
          ${hasHw(l) ? `<div class="hw"><b>Домашнє завдання</b><div class="html">${safeHtml(hwHtml(l))}</div></div>`:''}
          ${(l.media||[]).length ? `<div class="xs row" style="gap:4px;margin-top:8px;color:var(--accent)">${ic('clip').replace('<svg ','<svg style="width:15px;height:15px" ')}Файли: ${l.media.length}</div>`:''}
        </div></div>`;
    });
    if(p.mode==='index') h += `<button class="btn ghost" data-ind style="margin-top:6px">${ic('table')}Підсумкові та незалежні оцінки</button>`;
    wrap.innerHTML = h; bindHead();
    wrap.querySelectorAll('[data-l]').forEach(el => el.onclick = e => { if(e.target.closest('a')) return; lessonSheet(data.find(x => String(x.id)===el.dataset.l), p.id, p.mode==='individuals'); });
    const ind = wrap.querySelector('[data-ind]'); if(ind) ind.onclick = () => nav.push('independent', {id:p.id, from:mon, to:addDays(mon,6)});
  }
  // свайп для перемикання днів
  let sx = null;
  scr.body.addEventListener('touchstart', e => sx = [e.touches[0].clientX, e.touches[0].clientY], {passive:true});
  scr.body.addEventListener('touchend', e => { if(!sx) return; const dx = e.changedTouches[0].clientX - sx[0], dy = e.changedTouches[0].clientY - sx[1]; sx = null;
    if(Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)*1.5){ const nd = addDays(sel, dx<0 ? 1 : -1); if(nd < mon || nd > addDays(mon,6)){ mon = monday(nd); sel = nd; fetchWeek(); } else { sel = nd; draw(); } } });
  fetchWeek();
  return scr;
};

SCREENS.independent = (p) => {
  const scr = page({title:'Незалежні оцінки', sub:fdm(p.from)+' – '+fdm(p.to)});
  scr.body.innerHTML = skel(3);
  load(scr, async (G) => {
    const r = await G('journal/independent-marks&id='+p.id+'&dateFrom='+ymd(p.from)+'&dateTo='+ymd(p.to));
    const arr = Array.isArray(r.data) ? r.data : [];
    scr.body.innerHTML = offlineBanner(r) + (arr.length ? arr.map(x => `<div class="card tight row">${markHtml(x)}<div class="grow"><div class="b">${esc(nm(x.predmet) || (x.markType && x.markType.name) || '')}</div><div class="xs muted">${x.markType && x.markType.name ? esc(x.markType.name)+' · ' : ''}${x.date?fdate(x.date):''}</div></div></div>`).join('') : empty('За цей тиждень незалежних і підсумкових оцінок немає','table'));
  });
  return scr;
};

/* ---------- Період ---------- */
function periodPicker(cur, cb){
  const sb = openSheet('Період', `<div class="chips" style="flex-wrap:wrap;margin-bottom:14px">
    <button class="chip" data-q="month">Цей місяць</button><button class="chip" data-q="sem">Семестр</button><button class="chip" data-q="year">Навчальний рік</button><button class="chip" data-q="week">Тиждень</button></div>
    <div class="xs b muted" style="margin:0 4px 4px">З</div><input class="field" type="date" data-f value="${cur.from?ymd(cur.from):''}">
    <div class="xs b muted" style="margin:0 4px 4px">ПО</div><input class="field" type="date" data-t value="${cur.to?ymd(cur.to):''}">
    <button class="btn" data-ok>Застосувати</button>`);
  const now = new Date(), y = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear()-1;
  sb.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    let f, t = now;
    if(b.dataset.q==='month') f = new Date(now.getFullYear(), now.getMonth(), 1);
    if(b.dataset.q==='week') f = monday(now);
    if(b.dataset.q==='year') f = new Date(y, 8, 1);
    if(b.dataset.q==='sem') f = now.getMonth() >= 8 ? new Date(y, 8, 1) : new Date(y+1, 0, 1);
    sb.querySelector('[data-f]').value = ymd(f); sb.querySelector('[data-t]').value = ymd(t);
  });
  sb.querySelector('[data-ok]').onclick = () => { const f = pdate(sb.querySelector('[data-f]').value), t = pdate(sb.querySelector('[data-t]').value); if(!f||!t){ toast('Оберіть дати'); return; } closeSheet(); cb({from:f, to:t}); };
}
const rangeQ = per => per.from && per.to ? '&dateFrom='+ymd(per.from)+'&dateTo='+ymd(per.to) : '';
const rangeFromHeaders = (h, per) => { if(!per.from && h && h['x-date-from']) per.from = pdate(h['x-date-from']); if(!per.to && h && h['x-date-to']) per.to = pdate(h['x-date-to']); };
const rangeLabel = per => per.from && per.to ? fdm(per.from)+'.'+String(per.from.getFullYear()).slice(2)+' – '+fdm(per.to)+'.'+String(per.to.getFullYear()).slice(2) : '';

/* ---------- Оцінки та статистика ---------- */
SCREENS.stats = (p) => {
  const scr = page({title:'Оцінки та статистика', onRefresh: () => go()});
  const per = {}; let sort = LS.get('statSort','name'), q = '';
  scr.action('cal', () => periodPicker(per, r => { per.from = r.from; per.to = r.to; go(); }));
  scr.body.innerHTML = skel(5);
  function go(){
    return load(scr, async (G) => {
      const r = await G('statistics/index&id='+p.id+rangeQ(per));
      rangeFromHeaders(r.headers, per);
      scr.title('Оцінки та статистика', rangeLabel(per));
      const arr = Array.isArray(r.data) ? r.data : [];
      arr.forEach(x => x._avg = num(x.average));
      const all = arr.filter(x => x._avg > 0);
      const avg = all.length ? all.reduce((a,x)=>a+x._avg,0)/all.length : 0;
      const totalMarks = arr.reduce((a,x)=>a+(+x.countMarks||0),0), totalAbs = arr.reduce((a,x)=>a+(+x.countAbsents||0),0);
      const best = all.slice().sort((a,b)=>b._avg-a._avg)[0], worst = all.slice().sort((a,b)=>a._avg-b._avg)[0];
      const draw = () => {
        let list = arr.filter(x => !q || nm(x.predmet).toLowerCase().includes(q));
        if(sort==='avg') list = list.slice().sort((a,b)=>(b._avg||0)-(a._avg||0));
        else if(sort==='low') list = list.slice().sort((a,b)=>(a._avg||99)-(b._avg||99));
        else list = list.slice().sort((a,b)=>nm(a.predmet).localeCompare(nm(b.predmet),'uk'));
        lst.innerHTML = list.length ? list.map(x => `<div class="card tight" data-ep="${esc(x.educationProgramID)}"><div class="row">${ring(x._avg, 12)}<div class="grow"><div class="b">${esc(nm(x.predmet))}</div>${x.group&&x.group.name?`<div class="xs muted">${esc(x.group.name)}</div>`:''}<div class="xs muted ell">${esc(fname(x.teacher && x.teacher.fullName))}</div>
          <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><span class="pill i">${+x.countMarks||0} ${plural(+x.countMarks||0,'оцінка','оцінки','оцінок')}</span>${+x.countAbsents?`<span class="pill r">${x.countAbsents} н</span>`:''}${+x.countLate?`<span class="pill m">${x.countLate} запізн.</span>`:''}</div></div>${ic('chev','chev')}</div>
          ${x.marks ? `<div class="small muted html" style="margin-top:8px;word-break:break-word">${safeHtml(x.marks)}</div>`:''}</div>`).join('') : empty('Немає даних за цей період','chart');
        lst.querySelectorAll('[data-ep]').forEach(el => el.onclick = () => { const x = arr.find(y => String(y.educationProgramID)===el.dataset.ep);
          nav.push('statDetails', {pupil:p.id, ep:x.educationProgramID, title:nm(x.predmet), per:{from:per.from, to:per.to}, avg:x._avg, count:+x.countMarks||0}); });
      };
      scr.body.innerHTML = offlineBanner(r) + `<div class="card"><div class="row">${ring(avg, 12)}<div class="grow"><div class="b" style="font-size:17px">Середній бал по предметах</div><div class="small muted">${totalMarks} ${plural(totalMarks,'оцінка','оцінки','оцінок')} · ${totalAbs} ${plural(totalAbs,'пропуск','пропуски','пропусків')}</div></div></div>
        ${best && worst && best!==worst ? `<div class="stat"><div><b style="color:var(--good)">${best._avg.toFixed(2)}</b><span class="ell" style="display:block">${esc(nm(best.predmet))}</span></div><div><b>${all.length}</b><span>предметів</span></div><div><b style="color:${avgColor(worst._avg)}">${worst._avg.toFixed(2)}</b><span class="ell" style="display:block">${esc(nm(worst.predmet))}</span></div></div>`:''}</div>
        <div class="search">${ic('search')}<input placeholder="Пошук предмета" value="${esc(q)}"></div>
        <div class="seg"><button data-s="name">А–Я</button><button data-s="avg">Найкращі</button><button data-s="low">Слабкі місця</button></div><div data-list></div>`;
      const lst = scr.body.querySelector('[data-list]');
      scr.body.querySelectorAll('[data-s]').forEach(b => { b.classList.toggle('on', b.dataset.s===sort); b.onclick = () => { sort = b.dataset.s; LS.set('statSort', sort); scr.body.querySelectorAll('[data-s]').forEach(x=>x.classList.toggle('on', x===b)); draw(); }; });
      scr.body.querySelector('.search input').oninput = e => { q = e.target.value.toLowerCase().trim(); draw(); };
      draw();
    });
  }
  go();
  return scr;
};

SCREENS.statDetails = (p) => {
  const scr = page({title:p.title, sub:rangeLabel(p.per)});
  let items = [], page_ = 1, done = false, loading = false;
  const extra = LS.get('whatif:'+p.ep, []);
  scr.body.innerHTML = skel(4);
  async function more(){
    if(loading || done) return; loading = true;
    try{
      const r = await API.get('statistics/predmet&id='+p.pupil+'&educationProgram='+p.ep+rangeQ(p.per)+'&page='+page_);
      const arr = Array.isArray(r.data) ? r.data : [];
      if(!arr.length) done = true; else { items = items.concat(arr); page_++; if(arr.length < 10) done = true; }
      draw(r);
    }catch(e){ if(!items.length){ scr.body.innerHTML=''; scr.body.appendChild(errorBox(e, more)); } }
    loading = false;
  }
  function draw(r){
    const nums = items.map(x => markInfo(x)).filter(i => i && i.n!=null);
    // середній бал і кількість беремо з сервера (як у списку предметів); якщо їх нема — рахуємо самі
    const realN = p.count || nums.length;
    const real = p.avg != null && p.avg > 0 ? p.avg : (nums.length ? nums.reduce((a,i)=>a+i.n,0)/nums.length : 0);
    const baseSum = real * realN;
    const sum = baseSum + extra.reduce((a,b)=>a+b,0);
    const cnt = realN + extra.length;
    const whatIf = cnt ? sum/cnt : 0;
    const target = LS.get('target:'+p.ep, Math.min(12, Math.ceil(real)||10));
    const need = (() => { // скільки оцінок «12» (або 11/10) треба, щоб вийти на ціль
      if(!realN || real >= target) return null;
      const res = [];
      [12,11,10].forEach(v => { if(v <= target) return; const k = Math.ceil((target*realN - baseSum) / (v - target) - 1e-9); if(k>0 && k<60) res.push(k+' × '+v); });
      return res;
    })();
    let h = offlineBanner(r);
    h += `<div class="card"><div class="row">${ring(real, 12)}<div class="grow"><div class="b">Середній бал</div><div class="small muted">${realN} ${plural(realN,'оцінка','оцінки','оцінок')}</div></div></div></div>`;
    // НОВЕ: калькулятор «Що, якщо?»
    h += `<div class="card calc"><div class="row" style="margin-bottom:10px">${ic('calc')}<div class="b grow">Калькулятор «Що, якщо?»</div>${extra.length?'<button class="xs b" style="color:var(--accent)" data-clr>Очистити</button>':''}</div>
      <div class="small muted" style="margin-bottom:10px">Додайте уявні оцінки — побачите, як зміниться середній бал.</div>
      <div class="marks" style="margin-bottom:10px">${[4,5,6,7,8,9,10,11,12].map(v => `<span class="mk sm t" data-add="${v}">+${v}</span>`).join('')}</div>
      ${extra.length ? `<div class="marks" style="margin-bottom:10px">${extra.map((v,i)=>`<span class="mk sm ${v/12>=.75?'g':v/12>=.5?'m':'r'}" data-rm="${i}">${v} ✕</span>`).join('')}</div>
        <div class="row"><span class="grow small">Новий середній бал:</span><b style="font-size:20px;color:${avgColor(whatIf)}">${whatIf.toFixed(2)}</b><span class="small" style="color:${whatIf>=real?'var(--good)':'var(--bad)'}">${whatIf>=real?'▲':'▼'} ${Math.abs(whatIf-real).toFixed(2)}</span></div>`:''}
    </div>`;
    // НОВЕ: ціль
    h += `<div class="card"><div class="row" style="margin-bottom:10px">${ic('target')}<div class="b grow">Моя ціль</div><div class="stepper"><button data-t="-1">−</button><b style="font-size:20px;min-width:26px;text-align:center">${target}</b><button data-t="1">+</button></div></div>
      <div class="small">${!realN ? '<span class="muted">Поки немає оцінок для розрахунку.</span>' : real >= target ? `<span style="color:var(--good)">Ціль досягнута! Зараз ${real.toFixed(2)}.</span>` : need && need.length ? `Щоб вийти на <b>${target}</b>, потрібно ще: <b>${need.join('</b> або <b>')}</b>` : '<span class="muted">Ціль недосяжна лише високими оцінками — спробуйте меншу.</span>'}</div></div>`;
    h += `<div class="sec-t">Усі оцінки</div>`;
    h += items.length ? items.map(x => `<div class="card tight"><div class="row">${markHtml(x) || (x.absent?'<span class="mk r">н</span>':x.late?'<span class="mk m">з</span>':'<span class="mk n">—</span>')}<div class="grow"><div class="b small">${fdate(x.date)}${x.markType && x.markType.name ? ' · '+esc(x.markType.name):''}</div>${x.topic?`<div class="xs muted">${esc(txt(x.topic))}</div>`:''}${x.notice && x.notice.text?`<div class="xs" style="color:${x.notice.type>0?'var(--good)':x.notice.type<0?'var(--bad)':'var(--muted)'}">${esc(x.notice.text)}</div>`:''}</div>
      ${x.absent?'<span class="pill r">відсутній</span>':''}${x.late?'<span class="pill m">запізнився</span>':''}</div></div>`).join('') : empty('Оцінок за цей період немає','chart');
    if(!done) h += `<button class="btn ghost" data-more>Показати ще</button>`;
    scr.body.innerHTML = h;
    scr.body.onclick = e => {
      const a = e.target.closest('[data-add]'); if(a){ extra.push(+a.dataset.add); LS.set('whatif:'+p.ep, extra); draw(r); return; }
      const rm = e.target.closest('[data-rm]'); if(rm){ extra.splice(+rm.dataset.rm,1); LS.set('whatif:'+p.ep, extra); draw(r); return; }
      if(e.target.closest('[data-clr]')){ extra.length = 0; LS.set('whatif:'+p.ep, extra); draw(r); return; }
      const t = e.target.closest('[data-t]'); if(t){ LS.set('target:'+p.ep, Math.max(1, Math.min(12, target + (+t.dataset.t)))); draw(r); return; }
      if(e.target.closest('[data-more]')) more();
    };
  }
  more();
  return scr;
};

/* ---------- Підсумкові ---------- */
SCREENS.total = (p) => {
  const scr = page({title:'Підсумкові оцінки', onRefresh: () => go()});
  const per = {};
  scr.action('cal', () => periodPicker(per, r => { per.from = r.from; per.to = r.to; go(); }));
  scr.body.innerHTML = skel(5);
  function go(){
    return load(scr, async (G) => {
      const r = await G('statistics/total&id='+p.id+rangeQ(per));
      rangeFromHeaders(r.headers, per); scr.title('Підсумкові оцінки', rangeLabel(per));
      const d = r.data || {};
      const marks = (d.data||[]).map(m => Object.assign({}, m, {markType: (d.markTypes||[]).find(t => +t.id === +m.markTypeID) || m.markType}));
      const progs = (d.educationPrograms||[]).filter(e => marks.some(m => +m.educationProgramID === +e.id));
      scr.body.innerHTML = offlineBanner(r) + (progs.length ? progs.map(e => { const ms = marks.filter(m => +m.educationProgramID === +e.id);
        return `<div class="card tight"><div class="b">${esc(nm(e.predmet))}</div><div class="xs muted" style="margin-bottom:8px">${e.group&&e.group.name?esc(e.group.name)+' · ':''}${esc(fname(e.teacher&&e.teacher.fullName))}</div>
          ${ms.map(m => `<div class="row" style="padding:5px 0">${markHtml(m, true)}<span class="grow small">${esc(m.markType && m.markType.name || '')}</span><span class="xs faint">${m.date?fdate(m.date):''}</span></div>`).join('')}</div>`; }).join('')
        : empty('Підсумкових оцінок за цей період немає','table'));
    });
  }
  go();
  return scr;
};

/* ---------- Пропуски ---------- */
SCREENS.attendance = (p) => {
  const scr = page({title:'Пропуски занять', onRefresh: () => go()});
  const per = {}; let interval = 2;
  scr.action('cal', () => periodPicker(per, r => { per.from = r.from; per.to = r.to; go(); }));
  scr.body.innerHTML = skel(3);
  function go(){
    return load(scr, async (G) => {
      const r = await G('statistics/attendance&id='+p.id+'&interval='+interval+rangeQ(per));
      rangeFromHeaders(r.headers, per); scr.title('Пропуски занять', rangeLabel(per));
      const arr = Array.isArray(r.data) ? r.data : [];
      const max = Math.max(1, ...arr.map(x => +x.value||0)), total = arr.reduce((a,x)=>a+(+x.value||0),0);
      scr.body.innerHTML = offlineBanner(r) + `<div class="seg"><button data-i="2" class="${interval===2?'on':''}">По місяцях</button><button data-i="1" class="${interval===1?'on':''}">По днях</button></div>
        <div class="card"><div class="row" style="margin-bottom:14px"><div class="grow"><div class="small muted">Всього пропусків</div><div style="font:700 34px/40px var(--font-display);letter-spacing:-.8px">${total}</div></div>${ic('cal')}</div>
        ${arr.length ? `<div class="chart">${arr.map(x => `<div class="r"><span class="ell">${esc(x.label)}</span><div class="bar"><i style="width:${(+x.value||0)/max*100}%"></i></div><b>${esc(x.value)}</b></div>`).join('')}</div>` : '<div class="muted small">Пропусків немає</div>'}</div>`;
      scr.body.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { interval = +b.dataset.i; go(); });
    });
  }
  go();
  return scr;
};

/* ---------- Періоди (семестри) для рейтингу / поведінки ---------- */
async function periodsChips(container, current, onPick, showYear){
  try{
    const r = await API.get('common/periods');
    const arr = (Array.isArray(r.data)?r.data:[]).slice();
    if(showYear !== false) arr.unshift({id:'0', name:'Навчальний рік'});
    if(current.v === undefined){ const c = arr.find(x => x.current); current.v = c ? String(c.id) : String(arr[0] ? arr[0].id : '0'); }
    container.innerHTML = `<div class="chips" style="margin-bottom:12px">${arr.map(x => `<button class="chip ${String(x.id)===current.v?'on':''}" data-pid="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>`;
    container.onclick = e => { const b = e.target.closest('[data-pid]'); if(b){ current.v = b.dataset.pid; container.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c===b)); onPick(); } };
  }catch(e){ if(current.v === undefined) current.v = '0'; }
}

/* ---------- Рейтинг ---------- */
SCREENS.rating = (p) => {
  const scr = page({title:'Рейтинг за предметами'});
  const cur = {}; const top = document.createElement('div'), lst = document.createElement('div');
  scr.body.append(top, lst); lst.innerHTML = skel(4);
  scr.action('info', () => openSheet('Як рахується рейтинг', `<p class="muted">Рейтинговий номер — місце учня за середнім балом серед усіх учнів паралелі (верхній рядок) та серед учнів класу (нижній). Наприклад «3 з 28» — третє місце з 28.</p>`));
  const go = async () => {
    lst.innerHTML = skel(4);
    try{
      const r = await API.get('rating/index&pupil='+p.id+'&class='+p.cls+'&period='+cur.v);
      const arr = Array.isArray(r.data) ? r.data : [];
      lst.innerHTML = offlineBanner(r) + (arr.length ? arr.map(x => { const a = x.all||{}, c = x.rating||{};
        return `<div class="card tight"><div class="b" style="margin-bottom:8px">${esc(nm(x.predmet))}</div>
          ${a.rating||c.rating ? `<div class="stat" style="margin-top:0"><div><b>${esc(c.rating||'—')}<span class="xs muted">/${esc(c.places||'')}</span></b><span>місце в класі</span></div><div><b>${esc(a.rating||'—')}<span class="xs muted">/${esc(a.places||'')}</span></b><span>у паралелі</span></div><div><b style="color:${avgColor(+c.avg||+a.avg)}">${esc(c.avg||a.avg||'—')}</b><span>сер. бал (макс ${esc(c.max||a.max||'')})</span></div></div>
          ${c.places ? `<div class="bar" style="margin-top:10px"><i style="width:${Math.max(4,(1-(c.rating-1)/c.places)*100)}%"></i></div>`:''}` : '<div class="muted small">Немає даних</div>'}</div>`; }).join('') : empty('Немає даних рейтингу','star'));
    }catch(e){ lst.innerHTML=''; lst.appendChild(errorBox(e, go)); }
  };
  periodsChips(top, cur, go).then(go);
  return scr;
};

/* ---------- Табель ---------- */
const RC_LABELS = {1:'І семестр',2:'ІІ семестр',3:'ІІІ семестр',4:'IV семестр',5:'V семестр',6:'VI семестр',year:'Річна',practice:'Навч. практика',exam:'ДПА',total:'Підсумкова'};
const RC_KEYS = ['1','2','3','4','5','6','year','practice','exam','total'];
SCREENS.reportcard = (p) => {
  const scr = page({title:'Табель успішності', onRefresh: () => go()});
  scr.body.innerHTML = skel(5);
  const go = () => load(scr, async (G) => {
    const r = await G('report-card/index&id='+p.id+'&class='+p.cls);
    const arr = Array.isArray(r.data) ? r.data : [];
    scr.body.innerHTML = offlineBanner(r) + (arr.length ? arr.map(x => { const mk = x.marks || {}; const ks = RC_KEYS.filter(k => mk[k] && (mk[k].national != null || mk[k].bolonga || mk[k].letter || markInfo(mk[k])));
      return `<div class="card tight"><div class="b">${esc(nm(x.predmet))}</div><div class="xs muted" style="margin-bottom:8px">${txt(x.group)?esc(txt(x.group))+' · ':''}${esc(fname(x.teacher&&x.teacher.fullName))}</div>
        ${ks.length ? `<div class="marks">${ks.map(k => { const m = mk[k]; const mm = Object.assign({}, m, m.national != null ? {mark: m.national} : {}); const extra = [m.bolonga, m.letter].filter(Boolean).join(' | ');
          return `<div class="rc">${markHtml(mm, true)||'<span class="mk sm n">—</span>'}<div class="xs muted" style="margin-top:3px">${esc(RC_LABELS[k])}</div>${extra?`<div class="xs faint">${esc(extra)}</div>`:''}</div>`; }).join('')}</div>` : '<div class="small muted">Оцінок ще немає</div>'}</div>`; }).join('') : empty('Табель ще не сформовано','award'));
  });
  go();
  return scr;
};

/* ---------- Поведінка ---------- */
SCREENS.discipline = (p) => {
  const scr = page({title:'Поведінка учня'});
  const cur = {}; const top = document.createElement('div'), lst = document.createElement('div');
  scr.body.append(top, lst); lst.innerHTML = skel(3);
  const go = async () => {
    lst.innerHTML = skel(3);
    try{
      const r = await API.get('report-card/discipline&id='+p.id+'&class='+p.cls+'&period='+cur.v);
      const d = r.data || {}; const disc = d.discipline || {}; const arr = Array.isArray(d.data) ? d.data : (Array.isArray(d) ? d : []);
      const label = v => (disc.labels && disc.labels[v]) || v;
      lst.innerHTML = offlineBanner(r) + (disc.total ? `<div class="hero" style="padding:16px"><div class="small muted">Загальна оцінка поведінки</div><div style="font-size:24px;font-weight:800">${esc(label(disc.total))}</div></div>` : '')
        + (arr.length ? arr.map(x => `<div class="card tight"><div class="row"><div class="grow">${x.isMainTeacher?'<div class="xs b" style="color:var(--accent)">КЛАСНИЙ КЕРІВНИК</div>':''}<div class="b">${esc(nm(x.predmet)||'')}</div><div class="xs muted">${x.group&&x.group.name?esc(x.group.name)+' · ':''}${esc(fname((x.teacher||{}).name || (x.teacher||{}).fullName))}</div></div><span class="pill i">${esc(label(x.value)||'—')}</span></div></div>`).join('') : empty('Немає оцінок поведінки','thumb'));
    }catch(e){ lst.innerHTML=''; lst.appendChild(errorBox(e, go)); }
  };
  periodsChips(top, cur, go).then(go);
  return scr;
};

/* ---------- Розклад дзвінків ---------- */
SCREENS.timetable = () => {
  const scr = page({title:'Розклад дзвінків'});
  scr.body.innerHTML = skel(4);
  load(scr, async (G) => {
    const r = await G('index/timetable');
    const arr = Array.isArray(r.data) ? r.data : [];
    const m = new Date().getHours()*60 + new Date().getMinutes();
    scr.body.innerHTML = offlineBanner(r) + (arr.length ? arr.map(s => `<div class="sec-t">${esc(s.name||'')}</div><div class="list">${(s.timetable||[]).map(b => { const on = m >= toMin(b.from) && m < toMin(b.to);
      return `<div class="li" style="${on?'background:color-mix(in srgb,var(--accent) 12%,transparent)':''}"><div class="ic" style="--c:${on?'var(--accent)':'var(--faint)'}"><b>${esc(b.number)}</b></div><div class="grow b">${esc(b.number)} урок</div><div class="b">${hm(b.from)} – ${hm(b.to)}</div>${on?'<span class="pill i">зараз</span>':''}</div>`; }).join('')}</div>`).join('') : empty('Розклад дзвінків не заповнено','bell'));
  });
  return scr;
};

/* ---------- Новини ---------- */
SCREENS.tab_news = () => {
  const scr = page({title:'Новини', root:true, big:true, onRefresh: () => go()});
  let arr = [], q = '';
  scr.body.innerHTML = skel(4);
  const go = () => load(scr, async (G) => {
    const r = await G('index/news');
    arr = Array.isArray(r.data) ? r.data : [];
    const seen = LS.get('seenNews', []) || [];
    const draw = () => {
      const list = arr.filter(x => !q || (x.title||'').toLowerCase().includes(q) || stripHtml(x.content).toLowerCase().includes(q));
      box.innerHTML = list.length ? list.map(x => `<div class="card tight" data-n="${esc(x.id)}" style="display:flex;gap:12px">
        ${x.image ? `<img src="${esc(API.fileUrl(x.image))}" style="width:76px;height:76px;border-radius:16px;object-fit:cover;flex-shrink:0" onerror="this.remove()">` : `<div class="ti" style="width:56px;height:56px;border-radius:16px;display:grid;place-items:center;background:${colorFor(x.title)};color:#fff;flex-shrink:0">${ic('news')}</div>`}
        <div class="grow"><div class="b" style="line-height:1.3">${!seen.includes(x.id)?'<span class="pill r" style="padding:1px 7px;margin-right:4px">нове</span>':''}${esc(x.title)}</div><div class="xs muted" style="margin-top:4px">${esc(x.date||'')}</div><div class="small muted" style="margin-top:4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(stripHtml(x.content).slice(0,160))}</div></div></div>`).join('') : empty('Новин немає','news');
    };
    scr.body.innerHTML = offlineBanner(r) + `<div class="search">${ic('search')}<input placeholder="Пошук у новинах" value="${esc(q)}"></div><div data-box></div>`;
    const box = scr.body.querySelector('[data-box]');
    scr.body.querySelector('input').oninput = e => { q = e.target.value.toLowerCase().trim(); draw(); };
    box.onclick = e => { const c = e.target.closest('[data-n]'); if(!c) return; const x = arr.find(y => String(y.id)===c.dataset.n);
      const s = LS.get('seenNews', []) || []; if(!s.includes(x.id)){ s.push(x.id); LS.set('seenNews', s); }
      nav.push('post', {post:x}); };
    draw();
  });
  scr.onShow = () => { const s = LS.get('seenNews', []) || []; setBadge('news', arr.filter(x => !s.includes(x.id)).length); scr.body.querySelectorAll('[data-n]').forEach(c => { if(s.map(String).includes(c.dataset.n)){ const p = c.querySelector('.pill.r'); if(p) p.remove(); } }); };
  go();
  return scr;
};
SCREENS.post = (p) => {
  const x = p.post || {};
  const scr = page({title:'Новина'});
  scr.action('share', () => share(x.title + '\n\n' + stripHtml(x.content)));
  scr.body.innerHTML = `${x.image?`<img src="${esc(API.fileUrl(x.image))}" style="width:100%;border-radius:22px;margin-bottom:14px" onerror="this.remove()">`:''}<div class="card"><div style="font-size:22px;font-weight:800;letter-spacing:-.3px;line-height:1.25">${esc(x.title)}</div><div class="small muted" style="margin:6px 0 12px">${esc(x.date||'')}</div><div class="html">${safeHtml(x.content)}</div></div>`;
  return scr;
};

/* ---------- Діалоги ---------- */
SCREENS.tab_chat = () => {
  const scr = page({title:'Діалоги', root:true, big:true, onRefresh: () => go()});
  scr.action('users', () => nav.push('contacts'));
  scr.body.innerHTML = skel(5);
  const go = () => load(scr, async (G) => {
    const r = await G('message/dialogs');
    const arr = Array.isArray(r.data) ? r.data : [];
    const sig = JSON.stringify(arr) + r.offline; if(sig === scr._sig) return; scr._sig = sig; // нічого не змінилось — не перемальовуємо
    setBadge('chat', arr.reduce((a,d)=>a+(+d.newMessagesCount||0),0));
    scr.body.innerHTML = offlineBanner(r) + (arr.length ? `<div class="list">${arr.map((d,i) => { const h = d.human||{}, m = d.message||{};
      return `<div class="li" data-i="${i}">${avatar(h.fullName, h.image)}<div class="grow"><div class="row"><div class="b grow ell">${esc(fname(h.fullName))}</div><span class="xs faint">${m.date?shortDate(m.date):''}</span></div>
        <div class="row"><div class="small muted grow ell">${esc(stripHtml(m.text))}</div>${+d.newMessagesCount?`<span class="badge" style="position:static;border:0">${esc(d.newMessagesCount)}</span>`:''}</div></div></div>`; }).join('')}</div>`
      : `<div class="empty">${ic('chat')}<div style="margin-bottom:14px">Повідомлень ще немає</div><button class="btn ghost" data-new>${ic('plus')}Написати вчителю</button></div>`);
    scr.body.onclick = e => { const li = e.target.closest('[data-i]'); if(li){ const h = arr[+li.dataset.i].human||{}; nav.push('dialog', {id:h.id, title:fname(h.fullName), image:h.image}); }
      if(e.target.closest('[data-new]')) nav.push('contacts'); };
  });
  scr.onShow = () => go();
  go();
  return scr;
};
function shortDate(s){ const d = pdate(s); if(!d) return ''; const n = new Date(); if(sameDay(d,n)) return pad(d.getHours())+':'+pad(d.getMinutes()); if(sameDay(d, addDays(n,-1))) return 'вчора'; return fdm(d)+(d.getFullYear()!==n.getFullYear()?'.'+String(d.getFullYear()).slice(2):''); }

SCREENS.contacts = () => {
  const scr = page({title:'Новий діалог'});
  scr.body.innerHTML = skel(5);
  load(scr, async (G) => {
    const r = await G('message/selection');
    const d = r.data || {}; let q = '';
    const groups = [['teachers','Вчителі'],['pupils','Учні'],['parents','Батьки']].filter(g => (d[g[0]]||[]).length);
    const desc = x => { const parts = [];
      if(x.classes && x.classes.length) parts.push(x.classes.map(c => (c.year||'')+(c.letter?'-'+c.letter:'')+(c.predmets?': '+c.predmets.map(p=>p.name+(p.group&&p.group.name?' ('+p.group.name+')':'')).join(', '):'')).join('; '));
      else if(x.predmets && x.predmets.length) parts.push(x.predmets.map(p=>p.name+(p.group&&p.group.name?' ('+p.group.name+')':'')).join(', '));
      return parts.join(' '); };
    const draw = () => {
      box.innerHTML = groups.map(g => { const list = d[g[0]].filter(x => !q || fname(x.fullName).toLowerCase().includes(q) || desc(x).toLowerCase().includes(q));
        return list.length ? `<div class="sec-t">${g[1]}</div><div class="list">${list.map(x => `<div class="li" data-id="${esc(x.id)}" data-g="${g[0]}">${avatar(x.fullName, x.image)}<div class="grow"><div class="b ell">${esc(fname(x.fullName))}</div><div class="xs muted ell">${esc(desc(x))}</div></div></div>`).join('')}</div>` : ''; }).join('') || empty('Нікого не знайдено','users');
    };
    scr.body.innerHTML = offlineBanner(r) + `<div class="search">${ic('search')}<input placeholder="Пошук за імʼям або предметом"></div><div data-box></div>`;
    const box = scr.body.querySelector('[data-box]');
    scr.body.querySelector('input').oninput = e => { q = e.target.value.toLowerCase().trim(); draw(); };
    box.onclick = e => { const li = e.target.closest('[data-id]'); if(!li) return; const x = d[li.dataset.g].find(y => String(y.id)===li.dataset.id); nav.push('dialog', {id:x.id, title:fname(x.fullName), image:x.image}); };
    draw();
  });
  return scr;
};

SCREENS.dialog = (p) => {
  const scr = page({title:p.title, inline:true, chat:true, ptr:false});
  scr.capsule(`${avatar(p.title, p.image)}<span>${esc(p.title)}</span>`);
  const myId = ST.user && ST.user.humanID;
  let msgs = [];
  scr.action('trash', async () => {
    if(await confirmBox('Очистити історію?', 'Усі повідомлення з цим співрозмовником буде видалено.', 'Очистити', true)){
      try{ await API.post('message/clear', {sel:p.id}); nav.back(); }catch(e){ toast(e.message); }
    }
  });
  // поле вводу — плаваюча скляна капсула, кнопка «надіслати» — скло з акцентом
  const comp = document.createElement('div'); comp.className = 'composer';
  comp.innerHTML = `<div class="glass cap" data-lg-bezel="12"><textarea rows="1" placeholder="Повідомлення"></textarea></div><button class="glass icon-btn is-prominent is-pressable send" aria-label="Надіслати">${ic('send','', 'bold')}</button>`;
  scr.el.appendChild(comp); glassInit(comp);
  const ta = comp.querySelector('textarea');
  ta.oninput = () => { ta.style.height='auto'; ta.style.height = Math.min(120, ta.scrollHeight)+'px'; };
  comp.querySelector('.send').onclick = async () => {
    const text = ta.value.trim(); if(!text) return;
    const tmp = {id:'tmp'+Date.now(), text, human:{id:myId}, date:new Date().toISOString(), _sending:true, _new:true};
    msgs.push(tmp); ta.value=''; ta.style.height='auto'; draw(); tmp._new = false;
    try{ const r = await API.post('message/save', {sel:p.id, text}); const i = msgs.indexOf(tmp); msgs[i] = (r.data && r.data.id) ? r.data : Object.assign(tmp, {_sending:false}); draw(); }
    catch(e){ tmp._failed = true; tmp._sending = false; draw(); toast(e.message || 'Не вдалося надіслати'); }
  };
  scr.body.innerHTML = skel(3);
  const isMe = m => m.human && myId && String(m.human.id)===String(myId);
  function draw(){
    let last = '';
    scr.body.innerHTML = `<div class="msgs">${msgs.map(m => { const d = pdate(String(m.date||'').replace('T',' ')) || new Date(); const k = ymd(d); let sep = '';
      if(k!==last){ last = k; sep = `<div class="dsep">${sameDay(d,new Date())?'Сьогодні':fdate(d)}</div>`; }
      return sep + `<div class="msg ${isMe(m)?'me':''} ${m._new?'new':''}" data-id="${esc(m.id)}">${esc(m.text)}${(m.media||[]).map(f=>`<div><a data-ext="${esc(API.fileUrl(f.link))}">${esc(f.name||'файл')}</a></div>`).join('')}
        <div class="meta">${pad(d.getHours())}:${pad(d.getMinutes())}${isMe(m)?(m._failed?' · не надіслано':m._sending?ic('clock'):ic(+m.status?'checks':'check','', 'bold')):''}</div></div>`; }).join('') || empty('Напишіть перше повідомлення','chat')}</div>`;
    scr.scroller.scrollTop = scr.scroller.scrollHeight;
  }
  // довге натискання — скляне контекстне меню біля повідомлення
  let pressT;
  scr.body.addEventListener('touchstart', e => { const m = e.target.closest('.msg'); if(!m) return; pressT = setTimeout(() => msgMenu(m), 450); }, {passive:true});
  scr.body.addEventListener('touchend', () => clearTimeout(pressT));
  scr.body.addEventListener('touchmove', () => clearTimeout(pressT), {passive:true});
  scr.body.addEventListener('contextmenu', e => { const m = e.target.closest('.msg'); if(m){ e.preventDefault(); msgMenu(m); } });
  function msgMenu(el){
    const m = msgs.find(x => String(x.id)===String(el.dataset.id)); if(!m) return;
    const items = [{label:'Копіювати', icon:'copy', fn: () => copy(m.text)}, {label:'Поділитися', icon:'share', fn: () => share(m.text)}];
    if(isMe(m) && !String(m.id).startsWith('tmp')) items.push('-', {label:'Видалити', icon:'trash', danger:true, fn: async () => {
      try{ await API.post('message/delete', {id:m.id}); msgs = msgs.filter(x=>x!==m); draw(); toast('Повідомлення видалено'); }catch(err){ toast(err.message); } }});
    openMenu(el, items);
  }
  const path = 'message/dialog&sel='+p.id;
  swr(path, r => { msgs = (Array.isArray(r.data)?r.data:[]).slice().reverse(); draw(); if(!r.cached) refreshBadges(); },
    e => { scr.body.innerHTML=''; scr.body.appendChild(errorBox(e)); });
  return scr;
};

/* ---------- Ще ---------- */
SCREENS.tab_more = () => {
  const scr = page({title:'Ще', root:true});
  const item = (icon, color, title, act, sub) => `<div class="li" data-a="${act}"><div class="ic" style="--c:${color}">${ic(icon,'','fill')}</div><div class="grow"><div>${title}</div>${sub?`<div class="xs muted">${sub}</div>`:''}</div>${ic('chev','chev')}</div>`;
  const draw = () => {
    const u = ST.user || {};
    scr.body.innerHTML = `<div class="card row">${avatar(u.fullName || u.username, u.image, 'lg')}<div class="grow"><div class="b" style="font-size:19px;letter-spacing:-.4px">${esc(fname(u.fullName) || u.username || 'Користувач')}</div><div class="small muted">${u.parentID?'Батьківський профіль':'Профіль учня'}${u.username?' · '+esc(u.username):''}</div>${API.S.demo?'<span class="pill m" style="margin-top:6px">демо-режим</span>':''}</div></div>
      <div class="list">
        ${item('food','#FF8D28','Меню харчування','food')}
        ${item('agent','#34C759','Технічна підтримка','support')}
        ${item('web','#0088FF','Web-версія','web','оплата, опитування, тести, свідоцтва')}
      </div>
      <div class="list">
        ${item('moon','#6155F5','Вигляд','theme','тема, рідке скло, колір')}
        ${item('gear','#8E8E93','Налаштування профілю','settings','логін, пароль, фото, сповіщення')}
        ${item('help','#00C3D0','Питання — відповідь','faq')}
        ${item('sparkle','#CB30E0','Що нового в Smart School+','about')}
      </div>
      <div class="list"><div class="li" data-a="logout" style="color:var(--red)"><div class="ic" style="--c:var(--red)">${ic('logout','','fill')}</div><div class="grow">Вийти</div></div></div>
      <div class="xs faint" style="text-align:center;margin:10px 20px">Smart School+ · неофіційний клієнт · працює з вашим акаунтом Smart School</div>`;
  };
  draw();
  scr.onShow = draw;
  scr.body.onclick = async e => {
    const a = e.target.closest('[data-a]'); if(!a) return;
    switch(a.dataset.a){
      case 'food': nav.push('food'); break;
      case 'support': nav.push('support'); break;
      case 'web': openExt(API.webUrl()); break;
      case 'settings': openExt(API.webUrl()); break;
      case 'faq': openExt('https://smart-school.com.ua/faqs/faq-mobile/'); break;
      case 'theme': themeSheet(); break;
      case 'about': openSheet('Що нового', `<div class="list">${[
        ['clock','#0088FF','Картка «Зараз / Далі»','Який урок іде, скільки хвилин до кінця та що далі.'],
        ['calc','#34C759','Калькулятор «Що, якщо?»','Додайте уявні оцінки й побачте новий середній бал.'],
        ['target','#FF8D28','Ціль по предмету','Скільки високих оцінок треба до бажаного балу.'],
        ['bolt','#FF2D55','Миттєве відкриття','Дані показуються одразу, а свіжі підтягуються у фоні.'],
        ['wifi','#8E8E93','Без інтернету','Останні дані видно навіть офлайн.'],
        ['moon','#6155F5','Рідке скло і теми','Світла/темна тема, прозорість скла, 6 кольорів.'],
        ['share','#00C3D0','Поділитися д/з','Скопіюйте або надішліть завдання одним дотиком.'],
        ['users','#CB30E0','Кілька дітей','Перемикання між дітьми прямо на головній.']
      ].map(f => `<div class="li" style="align-items:flex-start;padding:12px 16px"><div class="ic" style="--c:${f[1]}">${ic(f[0],'','fill')}</div><div class="grow"><div class="b">${f[2]}</div><div class="small muted">${f[3]}</div></div></div>`).join('')}</div>`); break;
      case 'logout':
        if(await confirmBox('Вийти з акаунта?', 'Збережені дані буде видалено з цього пристрою.', 'Вийти', true)){ API.logout(); API.setDemo(false); LS.del('user'); LS.del('pupils'); showLogin(); }
        break;
    }
  };
  return scr;
};

/* Вигляд: тема, повзунок «Рідке скло» (як в iOS 27), лінза, акцент */
function themeSheet(){
  const t = LS.get('theme','auto'), a = LS.get('accent',0), g = LS.get('glass',''), lens = LS.get('lens', true);
  const sb = openSheet('Вигляд', `
    <div class="sec-t" style="margin-top:0">Тема</div>
    <div class="seg"><button data-t="light" class="${t==='light'?'on':''}">Світла</button><button data-t="dark" class="${t==='dark'?'on':''}">Темна</button><button data-t="auto" class="${t==='auto'?'on':''}">Авто</button></div>
    <div class="sec-t">Рідке скло</div>
    <div class="seg"><button data-g="clear" class="${g==='clear'?'on':''}">Прозоріше</button><button data-g="" class="${!g?'on':''}">Типово</button><button data-g="tinted" class="${g==='tinted'?'on':''}">Тонованіше</button></div>
    <div class="list"><div class="opt-row"><div class="grow"><div>Ефект лінзи</div><div class="xs muted">Заломлення на краях скла. Вимкніть, якщо телефон пригальмовує</div></div><span class="switch ${lens?'is-on':''}" data-lens></span></div></div>
    <div class="sec-t">Колір</div>
    <div class="card"><div class="swatches">${ACCENTS.map((c,i) => `<button class="sw ${i===a?'on':''}" data-a="${i}" style="background:linear-gradient(180deg,${c[0]},${c[1]})"></button>`).join('')}</div></div>`);
  glassInit(sb);
  sb.onclick = e => {
    const b = e.target.closest('[data-t]'); if(b){ LS.set('theme', b.dataset.t); applyTheme(); sb.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('on', x===b)); }
    const gl = e.target.closest('[data-g]'); if(gl){ LS.set('glass', gl.dataset.g); applyTheme(); sb.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x===gl)); }
    const c = e.target.closest('[data-a]'); if(c){ LS.set('accent', +c.dataset.a); applyTheme(); sb.querySelectorAll('[data-a]').forEach(x => x.classList.toggle('on', x===c)); }
  };
  sb.querySelector('[data-lens]').addEventListener('change', e => { LS.set('lens', e.target.classList.contains('is-on')); applyTheme(); });
}

/* ---------- Харчування ---------- */
SCREENS.food = () => {
  const scr = page({title:'Меню харчування'});
  let date = new Date();
  const go = () => {
    scr.title('Меню на '+fdm(date));
    scr.body.innerHTML = `<div class="weeknav"><button class="nbtn" data-p>${ic('left')}</button><div class="grow">${WDF[date.getDay()]}, ${date.getDate()} ${MON[date.getMonth()]}</div><button class="nbtn" data-n>${ic('right')}</button></div><div data-c>${skel(3)}</div>`;
    scr.body.querySelector('[data-p]').onclick = () => { date = addDays(date,-1); go(); };
    scr.body.querySelector('[data-n]').onclick = () => { date = addDays(date,1); go(); };
    const c = scr.body.querySelector('[data-c]');
    API.get('food/simple/index&date='+ymd(date)).then(r => {
      const d = r.data || {}; const items = Array.isArray(d) ? d : (Array.isArray(d.data) ? d.data : []);
      // як в оригіналі: для кожної філії — файл меню на день
      c.innerHTML = offlineBanner(r) + (items.length ? items.map((x,i) => `<div class="card row" data-f="${i}"><div class="ic" style="width:48px;height:48px;border-radius:16px;display:grid;place-items:center;background:linear-gradient(135deg,#f97316,#e5484d);color:#fff">${ic('food')}</div>
        <div class="grow"><div class="b">${esc(txt(x.branch) || txt(x.name) || 'Меню')}</div><div class="small" style="color:var(--accent)">${x.url ? 'Натисніть для перегляду файлу меню' : 'Файл меню не додано'}</div></div>${x.url?ic('chev','chev'):''}</div>`).join('')
        : empty('Меню на цей день ще не опубліковано','food'));
      c.querySelectorAll('[data-f]').forEach(el => el.onclick = () => { const x = items[+el.dataset.f]; if(x && x.url) openExt(API.fileUrl(x.url)); });
      c.insertAdjacentHTML('beforeend', `<button class="btn ghost" style="margin-top:8px" data-w>${ic('web')}Замовлення та оплата у Web-версії</button>`);
      c.querySelector('[data-w]').onclick = () => openExt(API.webUrl()); })
      .catch(e => { c.innerHTML=''; c.appendChild(errorBox(e, go)); });
  };
  go();
  return scr;
};

/* ---------- Підтримка ---------- */
SCREENS.support = () => {
  const scr = page({title:'Технічна підтримка', onRefresh: () => go()});
  scr.action('plus', () => nav.push('supportCreate'));
  scr.body.innerHTML = skel(3);
  const go = () => load(scr, async (G) => {
    const r = await G('support/index');
    const arr = Array.isArray(r.data) ? r.data : [];
    const sig = JSON.stringify(arr); if(sig === scr._sig) return; scr._sig = sig;
    scr.body.innerHTML = offlineBanner(r) + (arr.length ? arr.map(x => `<div class="card tight" data-id="${esc(x.id)}"><div class="row"><div class="grow"><div class="b">${esc(txt(x.topic))}</div><div class="xs muted">${x.date?fdate(x.date, true):''}${x.status?' · '+esc(x.status):''}</div></div>${+x.countNewMessages?`<span class="badge" style="position:static;border:0">${esc(x.countNewMessages)}</span>`:''}${ic('chev','chev')}</div></div>`).join('')
      : `<div class="empty">${ic('agent')}<div style="margin-bottom:14px">Ви ще не зверталися до служби технічної підтримки</div><button class="btn" data-new>Додати звернення</button></div>`);
    scr.body.onclick = e => { const c = e.target.closest('[data-id]'); if(c) nav.push('ticket', {id:c.dataset.id}); if(e.target.closest('[data-new]')) nav.push('supportCreate'); };
  });
  scr.onShow = go;
  go();
  return scr;
};
SCREENS.ticket = (p) => {
  const scr = page({title:'Звернення', inline:true, chat:true, ptr:false});
  const comp = document.createElement('div'); comp.className = 'composer';
  comp.innerHTML = `<div class="glass cap" data-lg-bezel="12"><textarea rows="1" placeholder="Повідомлення"></textarea></div><button class="glass icon-btn is-prominent is-pressable send" aria-label="Надіслати">${ic('send','', 'bold')}</button>`;
  scr.el.appendChild(comp); glassInit(comp);
  const ta = comp.querySelector('textarea');
  let data = {};
  const draw = () => {
    scr.title(data.topic || 'Звернення');
    scr.body.innerHTML = `<div class="msgs">${(data.messages||[]).map(m => `<div class="msg ${m.manager?'':'me'}" style="white-space:normal">${m.manager?`<div class="xs b" style="color:var(--accent)">${esc(m.user_name||'Підтримка')}</div>`:''}<div class="html">${safeHtml(m.message)}</div><div class="meta">${m.date?fdate(m.date, true):''}</div></div>`).join('')}</div>`;
    scr.scroller.scrollTop = scr.scroller.scrollHeight;
  };
  comp.querySelector('.send').onclick = async () => {
    const text = ta.value.trim(); if(!text) return;
    try{ await API.post('support/send', {id:p.id, text}); ta.value=''; (data.messages = data.messages||[]).push({message:esc(text), date:new Date()}); draw(); }catch(e){ toast(e.message); }
  };
  scr.body.innerHTML = skel(3);
  swr('support/ticket&id='+p.id, r => { data = r.data || {}; draw(); }, e => { scr.body.innerHTML=''; scr.body.appendChild(errorBox(e)); });
  return scr;
};
SCREENS.supportCreate = () => {
  const scr = page({title:'Нове звернення'});
  scr.body.innerHTML = `<input class="field" data-t placeholder="Тема повідомлення"><textarea class="field" data-x placeholder="Опишіть проблему"></textarea>
    <label class="row card tight" style="cursor:pointer"><span class="switch is-on" data-e></span><span class="grow">Отримувати e-mail сповіщення</span></label><button class="btn" data-s>Надіслати</button>`;
  glassInit(scr.body);
  scr.body.querySelector('[data-s]').onclick = async e => {
    const topic = scr.body.querySelector('[data-t]').value.trim(), text = scr.body.querySelector('[data-x]').value.trim();
    if(!topic || !text){ toast('Заповніть тему і текст'); return; }
    e.target.disabled = true;
    try{ await API.post('support/create', {topic, text, email: scr.body.querySelector('[data-e]').classList.contains('is-on') ? 1 : 0}); toast('Звернення надіслано'); nav.back(); }
    catch(err){ toast(err.message); e.target.disabled = false; }
  };
  return scr;
};

/* ================= анімації появи ================= */
const STAGGER_PARENT = el => el.classList && (el.classList.contains('body') || el.classList.contains('list') || el.classList.contains('tiles') || el.hasAttribute('data-list') || el.hasAttribute('data-box') || el.hasAttribute('data-c') || el.classList.contains('sb') || (el.parentElement && el.parentElement.classList.contains('body') && el.tagName==='DIV' && !el.className));
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(el){
  const to = parseFloat(el.dataset.count); if(!(to > 0)) return;
  const final = el.textContent, dec = (final.split('.')[1]||'').length, t0 = performance.now(), dur = 900;
  const step = now => { const k = Math.min(1, (now - t0)/dur), e = 1 - Math.pow(1-k, 3);
    el.textContent = k < 1 ? (to*e).toFixed(dec) : final; if(k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
if(!reduce) new MutationObserver(muts => {
  const groups = new Map();
  muts.forEach(m => m.addedNodes.forEach(n => {
    if(n.nodeType !== 1) return;
    if(n.classList.contains('skel') || n.classList.contains('screen') || n.classList.contains('msg') || n.classList.contains('dsep') || n.classList.contains('ptr')) return;
    const par = n.parentElement; if(!par || !STAGGER_PARENT(par)) return;
    const sc = par.closest('.screen'); if(!sc || par._anim || Date.now() - (sc._t0||0) > 2500) return;
    if(!groups.has(par)) groups.set(par, []); groups.get(par).push(n);
    n.querySelectorAll && n.querySelectorAll('[data-count]').forEach(countUp);
  }));
  groups.forEach((list, par) => { par._anim = true; }); // анімуємо лише першу появу — без повторного «блимання»
  groups.forEach(list => list.forEach((n, i) => { if(i > 14) return; n.style.animationDelay = (i*38)+'ms'; n.classList.add('rise'); n.addEventListener('animationend', () => { n.classList.remove('rise'); n.style.animationDelay=''; }, {once:true}); }));
}).observe(document.getElementById('app'), {childList:true, subtree:true});

/* ================= запуск ================= */
applyTheme();
if(API.isLogged()) startApp(); else showLogin();
})();
