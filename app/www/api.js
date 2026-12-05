/* Smart School+ — робота з сервером Smart School (ті самі запити, що й в оригінальній програмі) */
(function(){
'use strict';
const PROJECT_API_URL = 'https://pay.smart-school.com.ua/frontend/web/index.php?r=api/';
const LS = {
  get(k, d){ try{ const v = localStorage.getItem('ss_'+k); return v===null ? d : JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('ss_'+k, JSON.stringify(v)); }catch(e){} },
  del(k){ try{ localStorage.removeItem('ss_'+k); }catch(e){} }
};

/* ---------- транспорт: нативний міст Android (без CORS) або fetch ---------- */
const pending = {}; let seq = 0; const inflight = {};
window.__nativeResp = function(id, status, headersJson, body){
  const p = pending[id]; if(!p) return; delete pending[id];
  let headers = {}; try{ headers = JSON.parse(headersJson||'{}'); }catch(e){}
  const h = {}; Object.keys(headers).forEach(k => h[k.toLowerCase()] = headers[k]);
  if(status <= 0) p.reject(new NetError(body || 'Немає зʼєднання')); else p.resolve({status, headers:h, text:body||''});
};
function NetError(msg){ this.message = msg; this.network = true; }
NetError.prototype = Object.create(Error.prototype);

function encodeForm(obj){
  // так само, як FormData в оригіналі: масиви -> key[], обʼєкти -> key[sub]
  const parts = [];
  const add = (k, v) => parts.push(encodeURIComponent(k)+'='+encodeURIComponent(v==null?'':v));
  Object.keys(obj||{}).forEach(k => {
    const v = obj[k];
    if(Array.isArray(v)) v.forEach(x => add(k+'[]', x));
    else if(v && typeof v === 'object') Object.keys(v).forEach(s => add(k+'['+s+']', v[s]));
    else add(k, v);
  });
  return parts.join('&');
}

function http(method, url, headers, body, timeout){
  timeout = timeout || 15000;
  if(window.Native && Native.request){
    return new Promise((resolve, reject) => {
      const id = 'r'+(++seq);
      pending[id] = {resolve, reject};
      setTimeout(() => { if(pending[id]){ delete pending[id]; reject(new NetError('Час очікування вичерпано')); } }, timeout+2000);
      Native.request(id, method, url, JSON.stringify(headers||{}), body||'', timeout);
    });
  }
  const ctrl = window.AbortController ? new AbortController() : null;
  const t = ctrl ? setTimeout(() => ctrl.abort(), timeout) : 0;
  return fetch(url, {method, headers, body: body||undefined, credentials:'omit', signal: ctrl && ctrl.signal})
    .then(r => r.text().then(text => { clearTimeout(t); const h={}; r.headers.forEach((v,k)=>h[k.toLowerCase()]=v); return {status:r.status, headers:h, text}; }))
    .catch(e => { clearTimeout(t); throw new NetError(e && e.name==='AbortError' ? 'Час очікування вичерпано' : 'Немає зʼєднання з сервером'); });
}

function parse(res){
  let data = null;
  try{ data = res.text ? JSON.parse(res.text) : {}; }catch(e){ data = {}; }
  return data;
}

/* ---------- стан сесії ---------- */
const S = {
  frontend: LS.get('frontend',''), backend: LS.get('backend',''), token: LS.get('token',''),
  get apiUrl(){ return this.frontend + 'index.php?r=api/v1/'; },
  demo: LS.get('demo', false)
};

const API = {
  S, LS, PROJECT_API_URL, NetError, encodeForm,
  onUnauthorized: null,
  peek(path){ return S.demo ? null : cacheGet('c:'+path); },
  isLogged(){ return !!(S.token && (S.frontend || S.demo)); },

  setProject(frontend, backend){
    if(frontend && frontend.slice(-1) !== '/') frontend += '/';
    if(backend && backend.slice(-1) !== '/') backend += '/';
    S.frontend = frontend; S.backend = backend;
    LS.set('frontend', frontend); LS.set('backend', backend);
  },
  setToken(t){ S.token = t; if(t) LS.set('token', t); else LS.del('token'); },
  setDemo(on){ S.demo = on; LS.set('demo', on); },

  /* GET з кешем: якщо немає інтернету — віддаємо останні збережені дані */
  // однакові запити, що йдуть одночасно, об'єднуються в один
  get(path, opts){
    if(S.demo) return window.DEMO.get(path);
    if(inflight[path]) return inflight[path];
    const pr = API._get(path, opts).finally(() => { delete inflight[path]; });
    inflight[path] = pr;
    return pr;
  },
  async _get(path, opts){
    opts = opts || {};
    const key = 'c:'+path;
    try{
      const res = await http('GET', S.apiUrl + path, {Authorization:'Bearer '+S.token}, null, opts.timeout);
      if(res.status === 401 || (res.status > 400 && res.status < 500 && res.status !== 403 && res.status !== 404 && res.status !== 422)){
        if(res.status === 401){ API.logout(); if(API.onUnauthorized) API.onUnauthorized(); }
      }
      const data = parse(res);
      if(res.status < 200 || res.status >= 300){
        const err = new Error((data && (data.message || data.error)) || ('Помилка сервера ('+res.status+')'));
        err.status = res.status; err.data = data; throw err;
      }
      if(!opts.nocache) cacheSet(key, data, res.headers);
      return {data, headers: res.headers, offline:false};
    }catch(e){
      if(e.network){
        const c = cacheGet(key);
        if(c) return {data:c.d, headers:c.h||{}, offline:true, savedAt:c.t};
      }
      throw e;
    }
  },

  async post(path, obj){
    if(S.demo) return window.DEMO.post(path, obj);
    const res = await http('POST', S.apiUrl + path,
      {Authorization:'Bearer '+S.token, 'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'}, encodeForm(obj));
    const data = parse(res);
    if(res.status === 401){ API.logout(); if(API.onUnauthorized) API.onUnauthorized(); }
    if(res.status < 200 || res.status >= 300){
      const err = new Error((data && (data.message || data.error)) || ('Помилка сервера ('+res.status+')'));
      err.status = res.status; err.data = data; throw err;
    }
    return {data, headers: res.headers};
  },

  /* список міст / проєктів (шкіл-мереж) — як у ProjectsScreen */
  async cities(){
    const r = await http('GET', PROJECT_API_URL + 'cities', {});
    return parse(r);
  },
  async projects(region){
    const r = await http('GET', PROJECT_API_URL + 'projects&region=' + encodeURIComponent(region), {});
    return parse(r);
  },

  async login(username, password){
    if(S.demo) return window.DEMO.login();
    const res = await http('POST', S.apiUrl + 'auth', {'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'}, encodeForm({username, password}));
    const data = parse(res);
    if(data && (data.pupilID || data.parentID) && data.token){
      API.setToken(data.token);
      return data;
    }
    const msg = (data && (data.message || (data.errors && Object.values(data.errors).flat().join('\n')))) || 'Невірний логін або пароль';
    throw new Error(msg);
  },

  async restore(obj){
    const res = await http('POST', S.apiUrl + 'auth/restore', {'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8'}, encodeForm(obj));
    const data = parse(res);
    if(res.status < 200 || res.status >= 300 || (data && data.error)) throw new Error((data && (data.message||data.error)) || 'Помилка');
    return data;
  },

  logout(){
    API.setToken(''); LS.del('supportAgreement');
    Object.keys(localStorage).forEach(k => { if(k.indexOf('ss_c:')===0) localStorage.removeItem(k); });
  },

  webUrl(redirect){
    // як «Перейти до Web-версії» в оригіналі
    let u = S.frontend + '?r=token-login/index';
    if(redirect) u += '&redirect=' + encodeURIComponent(redirect);
    return u + '&token=' + encodeURIComponent(S.token);
  },
  fileUrl(p){
    if(!p) return '';
    if(/^https?:/i.test(p)) return p;
    return (S.backend || S.frontend) + String(p).replace(/^\//,'');
  }
};

function cacheSet(k, d, h){
  try{ localStorage.setItem('ss_'+k, JSON.stringify({d, h:{'x-date-from':h['x-date-from'],'x-date-to':h['x-date-to']}, t:Date.now()})); }
  catch(e){ // місце закінчилось — чистимо кеш
    Object.keys(localStorage).forEach(x => { if(x.indexOf('ss_c:')===0) localStorage.removeItem(x); });
  }
}
function cacheGet(k){ try{ return JSON.parse(localStorage.getItem('ss_'+k)); }catch(e){ return null; } }

window.API = API;
})();
