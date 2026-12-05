/* Демо-режим: вигадані дані, щоб подивитися інтерфейс без входу */
(function(){
'use strict';
const pad = n => String(n).padStart(2,'0');
const ymd = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const monday = d => { const x = new Date(d); const w = (x.getDay()+6)%7; x.setDate(x.getDate()-w); x.setHours(12,0,0,0); return x; };
const mt = {id:1, name:'Поточна', max:12, maxDefault:12};
const subjects = [
  ['Українська мова','Коваленко Олена Петрівна'],['Алгебра','Мельник Ігор Васильович'],['Англійська мова','Шевчук Анна Сергіївна'],
  ['Історія України','Бондар Тарас Миколайович'],['Фізика','Ткаченко Віктор Іванович'],['Біологія','Кравець Ірина Олегівна'],
  ['Геометрія','Мельник Ігор Васильович'],['Інформатика','Лисенко Дмитро Андрійович'],['Українська література','Коваленко Олена Петрівна'],['Фізкультура','Савчук Олег Романович']
];
const progs = subjects.map((s,i)=>({id:100+i, predmet:{name:s[0]}, group:{name:i===2?'Група 1':''}, teacher:{fullName:s[1]}}));
const bells = [['08:30','09:15'],['09:25','10:10'],['10:25','11:10'],['11:25','12:10'],['12:20','13:05'],['13:15','14:00'],['14:10','14:55']];
function rnd(seed){ let s = seed; return () => (s = (s*9301+49297)%233280)/233280; }

function week(fromStr){
  const mon = monday(new Date(fromStr||Date.now()));
  const r = rnd(mon.getDate()*31+mon.getMonth());
  const out = []; let id = mon.getDate()*1000;
  for(let d=0; d<5; d++){
    const day = new Date(mon); day.setDate(mon.getDate()+d);
    const n = 5 + Math.floor(r()*2);
    for(let l=0; l<n; l++){
      const p = progs[Math.floor(r()*progs.length)];
      const marks = [];
      if(r() < .38) marks.push({id:++id, mark: String(6+Math.floor(r()*7)), markType: mt, notice: r()<.2 ? {type:1, text:'Чудова робота на уроці'} : null});
      out.push({id:++id, date: ymd(day), number:l+1, predmet:p.predmet, group:p.group, teacher:p.teacher,
        time: bells[l][0], topic: 'Тема: '+['Повторення','Самостійна робота','Нова тема','Практикум','Контрольна робота'][Math.floor(r()*5)],
        marks: r()<.06 ? marks.concat([{id:++id, absent:1, markType:mt}]) : marks,
        homework: r()<.55 ? '<p>§'+(10+Math.floor(r()*20))+', вправи '+(1+Math.floor(r()*9))+'–'+(10+Math.floor(r()*5))+'. Повторити правила.</p>' : '',
        media: []});
    }
  }
  return out;
}

const DEMO = {
  login(){ API.setToken('demo'); return Promise.resolve({token:'demo', parentID:7}); },
  get(path){
    const q = {}; (path.split('&').slice(1)).forEach(p => { const [k,v] = p.split('='); q[k] = decodeURIComponent(v||''); });
    const base = path.split('&')[0];
    const today = new Date();
    let data, headers = {};
    switch(base){
      case 'auth/info': data = {id:1, parentID:7, humanID:900, username:'demo-parent', fullName:'Петренко Наталія', emailConfirmed:true, token:'demo'}; break;
      case 'common/config': data = {foodMenuMode:'simple', freeOfCharge:true}; break;
      case 'index/pupils': data = [
        {id:11, firstname:'Марія', lastname:'Петренко', fullName:'Петренко\nМарія Олександрівна', class:{id:5, name:'8-А'}},
        {id:12, firstname:'Андрій', lastname:'Петренко', fullName:'Петренко\nАндрій Олександрович', class:{id:3, name:'5-Б'}}]; break;
      case 'index/pupil': {
        const p = q.id==='12' ? {id:12, firstname:'Андрій', fullName:'Петренко\nАндрій Олександрович', class:{id:3, name:'5-Б', teacher:{id:301, fullName:'Савчук Олег Романович'}}}
                              : {id:11, firstname:'Марія', fullName:'Петренко\nМарія Олександрівна', class:{id:5, name:'8-А', teacher:{id:300, fullName:'Коваленко Олена Петрівна'}}};
        data = Object.assign(p, {activated:true, humanID:800+p.id}); break; }
      case 'index/timetable': data = [{name:'Перша зміна', timetable: bells.map((b,i)=>({id:i+1, number:i+1, from:b[0]+':00', to:b[1]+':00'}))}]; break;
      case 'journal/index': case 'journal/homework': case 'journal/individuals':
        data = base==='journal/individuals' ? [] : week(q.dateFrom); if(base==='journal/homework') data = data.filter(x=>x.homework); break;
      case 'journal/lesson': case 'journal/individual': {
        const all = week(); data = all.find(x=>String(x.id)===q.id) || all[0]; data = Object.assign({}, data, {classroom:'каб. 214', class:{name:'8-А'}}); break; }
      case 'journal/independent-marks': data = []; break;
      case 'statistics/index': {
        const r = rnd(7);
        data = progs.map(p => { const n = 4+Math.floor(r()*8); const ms = Array.from({length:n},()=>6+Math.floor(r()*7));
          return Object.assign({}, p, {educationProgramID:p.id, average: ms.reduce((a,b)=>a+b,0)/n, countMarks:n, countLate:Math.floor(r()*2), countAbsents:Math.floor(r()*4), marks: ms.join(', ')}); });
        headers = {'x-date-from': ymd(new Date(today.getFullYear(), today.getMonth()>7?8:0, 1)), 'x-date-to': ymd(today)}; break; }
      case 'statistics/predmet': {
        if(q.page && q.page!=='1'){ data = []; break; }
        const r = rnd(+q.educationProgram); const n = 4+Math.floor(r()*8);
        data = Array.from({length:n},(x,i)=>{ const d = new Date(today); d.setDate(d.getDate()-i*4-1);
          return {lessonID:5000+i, columnID:0, date: ymd(d), mark:String(6+Math.floor(r()*7)), markType:mt, topic:'Урок '+(n-i), absent:false, late:false}; }); break; }
      case 'statistics/total': {
        const types = [{id:1,name:'I семестр',max:12,maxDefault:12},{id:2,name:'II семестр',max:12,maxDefault:12}];
        data = {markTypes:types, educationPrograms:progs, data: progs.map((p,i)=>({id:i, educationProgramID:p.id, markTypeID:1, mark:String(7+(i*3)%6), date: ymd(today)}))}; break; }
      case 'statistics/attendance': data = ['Вересень','Жовтень','Листопад','Грудень'].map((l,i)=>({label:l, value:[2,5,1,3][i]})); break;
      case 'common/periods': data = [{id:1, name:'I семестр', current:true},{id:2, name:'II семестр'}]; break;
      case 'rating/index': {
        const r = rnd(3);
        data = progs.map(p => ({predmet:p.predmet, all:{avg:(8+r()*3).toFixed(2), max:'11.80', rating:1+Math.floor(r()*40), places:112}, rating:{avg:(8+r()*3).toFixed(2), max:'11.60', rating:1+Math.floor(r()*12), places:28}})); break; }
      case 'report-card/index': data = progs.map((p,i)=>Object.assign({id:p.id}, p, {marks:{1:{national:String(7+i%5), markType:mt}, 2:{national:String(8+i%4), markType:mt}, year:{national:String(8+i%4), markType:mt}}})); break;
      case 'report-card/discipline': data = {discipline:{total:'Добра', labels:{}, icons:{}}, data: progs.slice(0,5).map((p,i)=>Object.assign({id:i, value:['Зразкова','Добра','Задовільна'][i%3]}, p, {teacher:{name:p.teacher.fullName}}))}; break;
      case 'index/news': data = [
        {id:3, title:'Осінні канікули: розклад та рекомендації', date:'27.10.2026', content:'<p>Шановні батьки! Осінні канікули триватимуть з 28 жовтня по 3 листопада. Бажаємо гарного відпочинку!</p>'},
        {id:2, title:'Батьківські збори 8-х класів', date:'15.10.2026', content:'<p>Запрошуємо на батьківські збори в четвер о 18:00 в актовій залі.</p>'},
        {id:1, title:'День відкритих дверей у школі', date:'01.10.2026', content:'<p>Приходьте познайомитися з вчителями та гуртками.</p>'}]; break;
      case 'message/dialogs': data = [
        {human:{id:300, fullName:'Коваленко\nОлена Петрівна'}, message:{text:'Добрий день! Нагадую про батьківські збори.', date:ymd(today)+' 10:12:00'}, newMessagesCount:1},
        {human:{id:302, fullName:'Мельник\nІгор Васильович'}, message:{text:'Дякую, отримав.', date:'2026-11-20 16:40:00'}, newMessagesCount:0}]; break;
      case 'message/dialog': data = [
        {id:3, human:{id:300}, text:'Добрий день! Нагадую про батьківські збори в четвер о 18:00.', date:ymd(today)+' 10:12:00', status:0},
        {id:2, human:{id:900}, text:'Дякую, будемо обовʼязково.', date:'2026-11-24 19:01:00', status:1},
        {id:1, human:{id:300}, text:'Марія сьогодні гарно відповідала на уроці 👏', date:'2026-11-24 14:30:00', status:1}]; break;
      case 'message/selection': data = {teachers: progs.slice(0,6).map((p,i)=>({id:300+i, fullName:p.teacher.fullName, predmets:[{name:p.predmet.name}]})), pupils:[], parents:[]}; break;
      case 'support/index': data = [{id:1, topic:'Не відображаються оцінки', date:'2026-11-10 12:00:00', status:'Закрито', countNewMessages:0}]; break;
      case 'support/ticket': data = {topic:'Не відображаються оцінки', messages:[{message:'<p>Добрий день, не бачу оцінок за жовтень.</p>', date:'2026-11-10 12:00:00', user:{fullName:'Петренко Наталія'}},{manager:1, user_name:'Підтримка', message:'<p>Вітаємо! Проблему виправлено, оновіть сторінку.</p>', date:'2026-11-10 13:20:00'}]}; break;
      case 'food/simple/index': data = {date: ymd(today), data:[{branch:{id:1, name:'Корпус №1 (вул. Шкільна, 5)'}, url:'https://example.com/menu.pdf'},{branch:{id:2, name:'Корпус №2 (початкова школа)'}, url:''}]}; break;
      default: data = [];
    }
    return new Promise(res => setTimeout(() => res({data, headers, offline:false}), 250));
  },
  post(path, obj){
    if(path==='message/save') return Promise.resolve({data:{id:Date.now(), human:{id:900}, text:obj.text, date:new Date().toISOString().replace('T',' ').slice(0,19), status:0}});
    return Promise.resolve({data:{success:true}});
  }
};
window.DEMO = DEMO;
})();
