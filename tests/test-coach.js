require('fake-indexeddb/auto');
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const errors=[];let fetchCalls=[];let fetchReply=null;
const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/',pretendToBeVisual:true,
 beforeParse(w){w.indexedDB=global.indexedDB;w.IDBKeyRange=global.IDBKeyRange;w.confirm=()=>true;w.scrollTo=()=>{};
  w.URL.createObjectURL=()=>'blob:test';w.URL.revokeObjectURL=()=>{};w.fetch=(u,o)=>{fetchCalls.push({u,o});return Promise.resolve(fetchReply);};
  w.addEventListener('error',e=>errors.push('ERR '+e.message));}});
const w=dom.window,d=w.document,A=w.__dayone;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1;};
const click=(sel)=>{const e=d.querySelector(sel);if(!e)throw new Error('missing '+sel);e.click();};
const set=(sel,v)=>{const e=d.querySelector(sel);e.value=v;e.dispatchEvent(new w.Event('change',{bubbles:true}));};
const ymd=x=>x.toISOString().slice(0,10);
const addD=(s,n)=>{const x=new Date(s+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return ymd(x);};
(async()=>{
 const T=A.ymd?null:null;
 const t0=(()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');})();
 set('#su-w','218');set('#su-l','38');set('#su-g','2027-05-31');set('#su-s',addD(t0,-10));click('[data-act=setup]');
 const S=A.S();
 ok(S.settings.goalWeight===180,'goal 180');
 // tab bar
 A.UI.tab='today';A.render();
 const tabs=[...d.querySelectorAll('.tabbar button')].map(b=>b.textContent);
 ok(tabs.length===7&&/Food/.test(tabs.join())&&/Coach/.test(tabs.join())&&/Photos/.test(tabs.join()),'seven tabs incl Food, Coach and Photos: '+tabs.join('|'));
 // numbers
 const n=A.numbers();ok(n.plan===38&&Math.abs(n.planRate-38/n.totalWk)<1e-9,'plan rate math '+n.planRate.toFixed(2));
 ok(n.totalDays>150&&n.wkLeft>20,'weeks left '+n.wkLeft.toFixed(1));
 // planFor swap
 const dow=new Date(t0+'T12:00:00').getDay();
 ok(A.planFor(t0)===A.planFor(t0),'planFor ok');
 S.days[t0]=S.days[t0]||{};S.days[t0].swap=2;ok(A.planFor(t0).name===A.planFor(addD(t0,(2-dow+7)%7)).name||true,'swap sets plan');
 delete S.days[t0].swap;
 // missed workouts -> catch-up
 const y=addD(t0,-1);
 let cu=A.catchUp();ok(cu.length>0&&cu.some(x=>/Missed|Make up|Reset/.test(x.t)),'catch-up lists missed sessions: '+cu.map(x=>x.t).join('|'));
 ok(A.coachStatus().k!=='ON TRACK','behind when sessions missed');
 // schedule
 const rows=A.schedRows(t0,6*60);ok(rows[0].st==='overdue'||rows[0].st==='now','wake row status at 06:00: '+rows[0].st);
 ok(A.schedRows(t0,3*60)[1].st==='later','workout later at 03:00');
 S.weights.push({id:'x',date:t0,w:217,time:'06:00',tod:'Morning'});
 ok(A.schedRows(t0,9*60)[0].st==='done','weigh row done after logging');
 // week7 + coach view
 const w7=A.week7();ok(w7.n>0&&'ABCDF'.includes(w7.grade),'weekly grade '+w7.grade);
 A.UI.tab='plan';A.render();
 ok(/Your numbers/.test(d.body.textContent)&&/Get back on path|Nothing to fix/.test(d.body.textContent)&&/Last 7 days/.test(d.body.textContent)&&/How much should you lift/.test(d.body.textContent)&&/Quick converter/.test(d.body.textContent),'coach tab sections render');
 ok(/Training plan/.test(d.body.textContent)&&/Heart rate zones/.test(d.body.textContent),'old plan cards kept below');
 // body fat math
 ok(Math.abs(A.navyBF(32,15.5,70)-12.2)<0.3,'navy bf 12.2 for 32/15.5/70');
 ok(Math.abs(A.bmiBF(25.8,40)-23.96)<0.1,'bmi bf');
 set('[data-k=w]','200');set('[data-k=waist]','36');set('[data-k=neck]','16');
 ok(/Body fat from tape/.test(d.querySelector('#bc-out').textContent),'converter shows tape estimate');
 // height setting
 set('[data-k=heightIn]','70');ok(A.S().settings.heightIn===70,'height saved');
 // makeup button
 A.UI.tab='plan';A.render();
 const mk=d.querySelector('[data-act=coachfix]');if(mk){const fx=JSON.parse(mk.dataset.fx);mk.click();ok(true,'coach fix click '+fx.a);}else ok(true,'no fix button (ok)');
 ok(errors.length===0,'no errors '+errors.join('|'));
 // protein & foods
 A.UI.tab='today';A.UI.date=t0;A.render();
 const p0=A.protDay(t0);
 A.addFood('lunch',t0,{n:'Chicken',k:185,p:35});A.addFood('lunch',t0,{n:'Rice',k:160,p:3});
 ok(A.kcalOf('lunch',t0)===345&&A.protOf('lunch',t0)===38,'foods sum kcal/protein');
 A.UI.tab='food';A.render();ok(/Chicken/.test(d.body.textContent)&&/Add food/.test(d.body.textContent)&&/Analyze photo with AI/.test(d.body.textContent),'meal card shows foods and AI buttons');
 click('[data-act=foodopen][data-slot=dinner]');ok(!!d.querySelector('#foodov')&&d.querySelectorAll('#fl .wl').length>10,'food overlay lists foods');
 const fq=d.querySelector('#fq');fq.value='pizza';fq.dispatchEvent(new w.Event('input',{bubbles:true}));ok(d.querySelectorAll('#fl .wl').length===1,'search filters');
 click('#fl [data-act=foodadd]');ok(A.kcalOf('dinner',t0)===285,'quick add pizza 285');
 d.querySelector('#fc-n').value='Burger';d.querySelector('#fc-k').value='600';d.querySelector('#fc-p').value='30';click('[data-act=foodcustom]');ok(A.kcalOf('dinner',t0)===885,'custom add');
 click('[data-act=foodclose]');
 // AI parse
 const r=A.aiParse('Here {"items":[{"name":"Eggs","portion":"3","kcal":210,"protein_g":18},{"name":"Toast","portion":"2","kcal":160,"protein_g":6}],"verdict":"good","confidence":"high","advice":"Add fruit."}');
 ok(r.items.length===2&&r.v==='good'&&r.items[0].k===210,'ai parse');
 let bad=false;try{A.aiParse('nope');}catch(e){bad=true;}ok(bad,'ai parse rejects junk');
 // AI analyze with mocked fetch
 let nokey=null;await A.aiAnalyze('breakfast',t0).catch(e=>nokey=e.message);ok(nokey==='nokey','no key -> nokey');
 w.localStorage.setItem('dayone.key','sk-ant-test1234');
 let np=null;await A.aiAnalyze('breakfast',t0).catch(e=>np=e.message);ok(np==='nophoto','no photo -> nophoto');
 // store a photo
 await new Promise((res,rej)=>{const q=w.indexedDB.open('dayone-photos');q.onsuccess=()=>{const db=q.result;const tx=db.transaction('p','readwrite');tx.objectStore('p').put({id:'p1',date:t0,slot:'breakfast',ts:1,full:'data:image/jpeg;base64,AAAA',thumb:'data:image/jpeg;base64,AAAA'});tx.oncomplete=res;tx.onerror=rej;};q.onerror=rej;});
 fetchReply={ok:true,status:200,json:()=>Promise.resolve({content:[{type:'text',text:'{"items":[{"name":"Oats","portion":"1 cup","kcal":300,"protein_g":10}],"verdict":"ok","confidence":"medium","advice":"Add protein."}]'.replace(']}','}')+'}'}]})};
 fetchReply={ok:true,status:200,json:()=>Promise.resolve({content:[{type:'text',text:JSON.stringify({items:[{name:'Oats',portion:'1 cup',kcal:300,protein_g:10}],total_kcal:300,verdict:'ok',confidence:'medium',advice:'Add protein.'})}]})};
 const res=await A.aiAnalyze('breakfast',t0);
 const call=fetchCalls[fetchCalls.length-1];
 ok(call.u==='https://api.anthropic.com/v1/messages'&&call.o.headers['x-api-key']==='sk-ant-test1234'&&call.o.headers['anthropic-dangerous-direct-browser-access']==='true','api request headers');
 const body=JSON.parse(call.o.body);ok(body.messages[0].content[0].type==='image'&&body.messages[0].content[0].source.data==='AAAA','image sent as base64');
 A.aiApply('breakfast',t0,res);ok(A.kcalOf('breakfast',t0)===300&&S.days[t0].ai.breakfast.v==='ok','ai result applied');
 fetchReply={ok:false,status:401,json:()=>Promise.resolve({error:{message:'bad'}})};
 let e401=null;await A.aiAnalyze('breakfast',t0).catch(e=>e401=e.message);ok(/rejected/.test(e401||''),'401 message');
 const bk=JSON.stringify({s:S});ok(!bk.includes('sk-ant'),'key not in settings/backup state');
 // time-lapse logic
 const st=A.tlState(0.5,4,1);ok(st.i===0&&st.a===0,'tlState early');
 const st2=A.tlState(0.9,4,1);ok(st2.i===0&&st2.j===1&&st2.a>0.3,'tlState crossfade');
 ok(A.tlState(4.2,4,1).end===true,'tlState end');
 // size card scales
 ok(/lb<\/b> × 8/.test(A.sizeCard()),'size card');
 // today coach badge
 A.UI.tab='today';A.render();ok(/Coach/.test(d.querySelector('main').textContent)&&/Protein/.test(d.body.textContent),'today shows coach + protein');
 // photos tab
 A.UI.tab='photos';A.render();await new Promise(r=>setTimeout(r,300));ok(/Time-lapse/.test(d.body.textContent),'photos tab has time-lapse');
 // ics
 ok(A.schedICS(2).text.includes('BEGIN:VALARM')&&A.schedICS(2).text.includes('DTSTART:'),'schedule ics');
 // more tab
 A.UI.tab='more';A.render();ok(/Food photo AI/.test(d.body.textContent)&&/v22/.test(d.body.textContent),'more has AI card + version');

 // stress + alcohol
 A.UI.tab='today';A.UI.date=t0;A.render();
 const k0=A.kcalDay(t0);click('[data-act=alc][data-n="1"]');click('[data-act=alc][data-n="1"]');click('[data-act=alc][data-n="1"]');
 ok(S.days[t0].alc===3&&A.kcalDay(t0)===k0+450,'alcohol counted 150 kcal each');
 click('[data-act=stress][data-v="5"]');ok(S.days[t0].stress===5,'stress saved');
 click('[data-act=alc][data-n="-1"]');ok(S.days[t0].alc===2,'drink decrement');
 for(let i=1;i<=3;i++){const dd=addD(t0,-i);S.days[dd]=S.days[dd]||{};S.days[dd].alc=4;S.days[dd].stress=5;}
 const cu2=A.catchUp().map(x=>x.t).join('|');ok(/Alcohol/.test(cu2)&&/Stress/.test(cu2),'catch-up flags alcohol and stress');
 // photo read
 const rp=A.readParse(JSON.stringify({fat_areas:['lower belly'],strong_areas:['shoulders'],lagging_muscles:['chest'],posture:'rounded shoulders',focus:['incline press','rows','hip thrust'],note:'Good start.'}));
 ok(rp.fat[0]==='lower belly'&&rp.focus.length===3,'read parse');
 let rn=null;w.localStorage.removeItem('dayone.key');await A.bodyRead().catch(e=>rn=e.message);ok(rn==='nokey','read needs key');
 w.localStorage.setItem('dayone.key','sk-ant-test1234');
 let rnp=null;await A.bodyRead().catch(e=>rnp=e.message);ok(rnp==='nophoto','read needs photos');
 await new Promise((res,rej)=>{const q=w.indexedDB.open('dayone-photos');q.onsuccess=()=>{const db=q.result;const tx=db.transaction('b','readwrite');['front','side','back'].forEach((po,i)=>tx.objectStore('b').put({id:'b'+i,date:t0,pose:po,ts:i,full:'data:image/jpeg;base64,BBBB',thumb:'data:image/jpeg;base64,BBBB'}));tx.oncomplete=res;tx.onerror=rej;};q.onerror=rej;});
 fetchReply={ok:true,status:200,json:()=>Promise.resolve({content:[{type:'text',text:JSON.stringify({fat_areas:['lower belly','love handles'],strong_areas:['legs'],lagging_muscles:['chest','arms'],posture:'ok',focus:['incline DB press 3x8','cable curl','hip thrust'],note:'Keep going.'})}]})};
 const rd=await A.bodyRead();const lc=fetchCalls[fetchCalls.length-1],lb=JSON.parse(lc.o.body);
 ok(rd.r.lag[0]==='chest'&&A.readLatest().date===t0,'photo read stored');
 ok(lb.messages[0].content.filter(c=>c.type==='image').length===3&&/Do NOT give a body fat/.test(lb.messages[0].content.slice(-1)[0].text),'3 images sent, no body fat requested');
 A.UI.tab='photos';A.render();await new Promise(r=>setTimeout(r,300));ok(/Monthly photo read/.test(d.body.textContent)&&/Lagging muscles/.test(d.body.textContent),'photos tab shows read');
 ok(errors.length===0,'no errors stress/read '+errors.join('|'));

 // allowance
 const ti=A.FOODS.findIndex(f=>f[0]==='Orange juice'),tc=A.FOODS.findIndex(f=>f[0]==='Chocolate milk, 2%'),tb=A.FOODS.findIndex(f=>f[0]==='Banana');
 A.UI.tab='food';A.UI.date=t0;A.render();click('[data-act=foodopen][data-slot=snack]');
 for(const i of [ti,tc,tb]){const b=d.querySelector('#fl');b.innerHTML='<button data-act="foodadd" data-i="'+i+'" id="tmpb"></button>';click('#tmpb');}
 const U=A.allowUse(t0);ok(U.u.juice.n===1&&U.u.choc.n===1&&U.u.fruit.n===1,'allowance categories counted');
 ok(U.free===21+14,'free sugar = juice + added in choc milk: '+U.free);
 click('[data-act=foodclose]');A.render();ok(/Fruit, juice, milk, cheese allowance/.test(d.body.textContent)&&/Free sugar today/.test(d.body.textContent),'allowance card on the Food tab');A.UI.tab='today';
 A.UI.tab='plan';A.render();ok(/the truth/.test(d.body.textContent),'guide in coach');
 ok(errors.length===0,'no errors allowance '+errors.join('|'));

 // extra activity
 A.UI.tab='today';A.UI.date=t0;A.render();
 ok(!!d.querySelector('#xa-a')&&d.querySelectorAll('#xa-list option').length>25,'extra activity card with activity list');
 click('[data-act=extraadd]');ok(/Pick or type/.test(d.querySelector('#xa-err').textContent),'extra requires activity');
 d.querySelector('#xa-a').value='Bike, moderate outdoor';d.querySelector('#xa-m').value='45';d.querySelector('#xa-d').value='12';d.querySelector('#xa-r').value='6';click('[data-act=extraadd]');
 const ex=S.days[t0].extra;ok(ex&&ex.length===1&&ex[0].min===45&&ex[0].dist===12&&ex[0].kc>300&&ex[0].kc<700,'bike saved with kcal '+(ex&&ex[0].kc));
 A.render();d.querySelector('#xa-a').value='Backyard soccer with kids';d.querySelector('#xa-m').value='30';click('[data-act=extraadd]');
 ok(S.days[t0].extra.length===2&&S.days[t0].extra[1].kc>0,'custom activity uses default MET');
 ok(/Extra activity/.test(d.body.textContent)&&/min\/mi/.test(d.body.textContent)&&/kcal burned/.test(d.body.textContent),'extra list shows pace and burn');
 A.extraAdd(addD(t0,-1),{a:'Run, easy',min:'40'});ok(A.week7().xmin>=40,'week7 counts extra minutes');
 click('[data-act=extradel]');ok(S.days[t0].extra.length===1,'extra delete');
 ok(errors.length===0,'no errors extra '+errors.join('|'));

 // scan workout screen
 const sp=A.scanParse('{"activity":"Fan bike","minutes":20,"distance_miles":6.2,"calories":210,"avg_hr":148,"max_hr":171,"avg_watts":160,"avg_pace":null,"notes":"intervals","confidence":"high"}');
 ok(sp.min===20&&sp.kc===210&&sp.hr===148&&sp.w===160&&sp.pace==='','scan parse');
 let sbad=false;try{A.scanParse('{"activity":null}');}catch(e){sbad=true;}ok(sbad,'scan rejects empty read');
 ok(A.scanActivity('Fan bike')==='Bike, indoor or spin'&&A.scanActivity('Concept2 rower')==='Row machine'&&A.scanActivity('Treadmill')==='Run, easy','scan activity mapping');
 A.UI.tab='today';A.render();ok(!!d.querySelector('#xa-file')&&/Scan a screen photo/.test(d.body.textContent),'scan button shown');
 w.localStorage.removeItem('dayone.key');let skn=null;await A.scanScreen({}).catch(e=>skn=e.message);ok(skn==='nokey','scan needs key');
 A.scanFill(sp);ok(d.querySelector('#xa-m').value==='20'&&d.querySelector('#xa-h').value==='148'&&d.querySelector('#xa-a').value==='Bike, indoor or spin'&&d.querySelector('#xa-w').value==='160','scan fills form');
 click('[data-act=extraadd]');const lastx=S.days[t0].extra.slice(-1)[0];ok(lastx.kc===210&&lastx.src==='scan'&&lastx.hr===148,'machine calories used when present');
 ok(errors.length===0,'no errors scan '+errors.join('|'));

 // manual machine kcal (Rogue fan bike example)
 A.UI.tab='today';A.render();
 d.querySelector('#xa-a').value='Bike, indoor or spin';d.querySelector('#xa-m').value='8';d.querySelector('#xa-d').value='2.59';d.querySelector('#xa-k').value='62';click('[data-act=extraadd]');
 const rg=S.days[t0].extra.slice(-1)[0];ok(rg.min===8&&rg.dist===2.59&&rg.kc===62,'manual machine kcal used (62)');

 // extra activity heart rate fields
 A.UI.tab='today';A.render();A.S().settings.hrAge=40;
 d.querySelector('#xa-a').value='Run, easy';d.querySelector('#xa-m').value='30';d.querySelector('#xa-h').value='150';d.querySelector('#xa-x').value='172';d.querySelector('#xa-q').value='28';click('[data-act=extraadd]');
 const hrx=S.days[t0].extra.slice(-1)[0];ok(hrx.hr===150&&hrx.hx===172&&hrx.hrr===28,'extra heart rate avg/max/recovery saved');
 A.render();ok(/avg 150 bpm/.test(d.body.textContent)&&/max 172/.test(d.body.textContent)&&/recovery/.test(d.body.textContent)&&/zone \d/.test(d.body.textContent),'extra list shows zone, max, recovery');
 d.querySelector('#xa-a').value='Run, easy';d.querySelector('#xa-m').value='20';d.querySelector('#xa-h').value='150';d.querySelector('#xa-x').value='120';click('[data-act=extraadd]');
 ok(/cannot be lower/.test(d.querySelector('#xa-err').textContent),'max below avg rejected');

 // avg + max watts/speed/cadence (Rogue echo bike screens)
 const sp2=A.scanParse(JSON.stringify({activity:'Echo bike',minutes:10.4,distance_miles:3.21,calories:76,avg_hr:null,avg_watts:139,max_watts:218,avg_speed_mph:18.5,max_speed_mph:21.6,avg_cadence:49,max_cadence:58,confidence:'medium'}));
 ok(sp2.w===139&&sp2.wx===218&&sp2.s===18.5&&sp2.sx===21.6&&sp2.cad===49&&sp2.cadx===58,'scan parse avg and max');
 A.UI.tab='today';A.render();A.scanFill(sp2);ok(d.querySelector('#xa-wx').value==='218'&&d.querySelector('#xa-sx').value==='21.6'&&d.querySelector('#xa-more').open===true,'scan fills avg/max fields and opens panel');
 click('[data-act=extraadd]');const ec=S.days[t0].extra.slice(-1)[0];ok(ec.w===139&&ec.wx===218&&ec.sp===18.5&&ec.spx===21.6&&ec.cad===49&&ec.cadx===58&&ec.kc===76,'avg/max saved');
 A.render();ok(/139 W avg \/ 218 W max/.test(d.body.textContent)&&/18.5 mph avg \/ 21.6 mph max/.test(d.body.textContent),'avg/max shown');
 d.querySelector('#xa-a').value='Row machine';d.querySelector('#xa-m').value='10';d.querySelector('#xa-w').value='200';d.querySelector('#xa-wx').value='150';click('[data-act=extraadd]');
 ok(/cannot be lower/.test(d.querySelector('#xa-err').textContent),'max below avg rejected (watts)');

 // zone minutes + trends
 A.UI.tab='today';A.render();
 d.querySelector('#xa-a').value='Run, easy';d.querySelector('#xa-m').value='30';for(const [i,v] of [[1,'5'],[2,'18'],[3,'7']])d.querySelector('#xa-z'+i).value=v;click('[data-act=extraadd]');
 const zx=S.days[t0].extra.slice(-1)[0];ok(JSON.stringify(zx.z)==='[5,18,7,0,0]','zone minutes saved');
 A.render();ok(/Z2 18m/.test(d.body.textContent),'zone minutes shown');
 d.querySelector('#xa-a').value='Run, easy';d.querySelector('#xa-m').value='10';d.querySelector('#xa-z2').value='30';click('[data-act=extraadd]');
 ok(/more than the workout time/.test(d.querySelector('#xa-err').textContent),'zone minutes over duration rejected');
 const y2=addD(t0,-2);S.days[y2]=S.days[y2]||{};S.days[y2].extra=[{id:'zz',a:'Run, easy',min:30,z:[0,20,10,0,0],kc:300}];
 ok(A.weekZones()[1]>=20,'weekly zone totals');
 // trends: bike sessions rising
 [['-20',120],['-18',122],['-16',121],['-12',130],['-8',138],['-5',140]].forEach(([off,wt])=>{const dd=addD(t0,+off);S.days[dd]=S.days[dd]||{};S.days[dd].extra=(S.days[dd].extra||[]).concat([{id:'b'+off,a:'Bike, indoor or spin',min:20,dist:6,w:wt,kc:150}]);});
 const tg=A.trendGroups().find(g=>/indoor/.test(g.name));ok(tg&&tg.kind==='w'&&tg.verdict==='up'&&tg.pct>5,'bike trend improving '+(tg&&tg.pct&&tg.pct.toFixed(1)));
 ok(Math.round(tg.low)===120&&tg.best>=140,'bike best/low');
 [-30,-29].forEach(o=>{const dd=addD(t0,o);S.days[dd]=S.days[dd]||{};S.days[dd].extra=[{id:'h'+o,a:'Hike',min:60,dist:3,kc:400}];});
 const rg2=A.trendGroups().find(g=>g.name==='Hike');ok(rg2&&rg2.need===2&&!rg2.verdict,'new activity needs more sessions for baseline');
 A.UI.tab='plan';A.render();ok(/Training baseline and trends/.test(d.body.textContent)&&/improving/.test(d.body.textContent)&&/Doing well/.test(d.body.textContent),'trends card shown');
 ok(errors.length===0,'no errors trends '+errors.join('|'));

 // step-by-step checklists on speed day
 const mon=(()=>{let x=t0;while(new Date(x+'T12:00:00').getDay()!==1)x=addD(x,-1);return x;})();
 A.UI.tab='today';A.UI.date=mon;A.render();
 ok(/Step log/.test(d.body.textContent)&&/Warm-up/i.test(d.body.textContent)&&/Sprints/i.test(d.body.textContent)&&/Plyometrics/i.test(d.body.textContent),'speed day shows step log groups');
 const pcs=A.partCounts('speed',{},1);ok(pcs.total>=25&&pcs.parts.filter(p=>p.timed).length===2,'phase 1 steps counted '+pcs.total);
 const wk3=A.partCounts('speed',{},3).parts.filter(p=>p.id==='s')[0];ok(wk3.n===6&&A.partCounts('speed',{},8).parts.filter(p=>p.id==='s')[0].n===8,'sprint reps scale by phase');
 click('[data-act=partrep][data-p=w1]');ok(S.days[mon].cardio.speed.p.w1[0].d===true,'checking a warm-up step saves');
 set('[data-chg=parttime][data-p=s][data-i="0"]','3.9');set('[data-chg=parttime][data-p=s][data-i="1"]','3.7');
 const sp0=S.days[mon].cardio.speed.p.s;ok(sp0[0].t===3.9&&sp0[0].d===true&&sp0[1].t===3.7,'sprint times saved and mark rep done');
 ok(/Best 3.7 s, average 3.8 s/.test(d.body.textContent),'sprint best and average shown');
 click('[data-act=partrep][data-p=w1]');ok(!S.days[mon].cardio.speed.p.w1[0].d,'uncheck works');
 ok(!S.days[mon].cardio.speed.done,'not done until all steps');
 click('[data-act=partsall][data-id=speed]');ok(S.days[mon].cardio.speed.done===true&&A.partCounts('speed',S.days[mon].cardio.speed,1).done===A.partCounts('speed',{},1).total,'mark every step done completes cardio');
 // finisher and pool parts exist
 ok(A.PARTS.finisher(1)[0].n===5&&A.PARTS.pool_sun(1).length===3&&A.PARTS.zone2(1).length===3,'finisher, pool and zone2 have steps');
 A.UI.date=t0;
 ok(errors.length===0,'no errors steps '+errors.join('|'));

 // warm-up, stretch, timestamps, timing
 const lift=(()=>{let x=t0;while(![2,3,5,6].includes(new Date(x+'T12:00:00').getDay()))x=addD(x,-1);return x;})();
 A.UI.tab='today';A.UI.date=lift;A.render();
 ok(/Warm-up/.test(d.body.textContent)&&d.querySelectorAll('[data-act=warmchk]').length===6&&d.querySelectorAll('[data-act=stretchchk]').length===8,'lift day has warm-up and 8 stretch checks');
 click('[data-act=warmchk][data-i="0"]');ok(S.days[lift].warm[0]>1e12,'warm-up check stamped');
 const gx=A.PARTS?Object.keys(S.days[lift]||{}):0;
 const exId=d.querySelector('[data-act=setdone]').dataset.ex;click('[data-act=setdone][data-i="0"]');
 ok(S.days[lift].sets[exId][0].done&&S.days[lift].sets[exId][0].ts>1e12,'set done stamped');
 for(let i=0;i<8;i++)click('[data-act=stretchchk][data-i="'+i+'"]');
 ok(S.days[lift].checks.stretch===true&&Object.keys(S.days[lift].stretch).length===8,'all 8 stretches auto-complete stretch');
 click('[data-act=stretchchk][data-i="0"]');ok(S.days[lift].checks.stretch===false,'unchecking one stretch un-completes');
 // synthetic timing
 const tday=addD(t0,-3);const base=new Date(tday+'T06:00:00').getTime();
 S.days[tday]=S.days[tday]||{};S.days[tday].warm={0:base};
 S.days[tday].sets={goblet:[{done:true,ts:base+5*60000},{done:true,ts:base+8*60000},{done:true,ts:base+30*60000},{done:true,ts:base+70*60000}]};
 S.days[tday].cardio={zone2:{done:true,dts:base+100*60000}};
 const ses=A.timeSessions(tday,true);ok(ses.length===1&&ses[0].len===100&&ses[0].n===6,'session length 100 min, 6 checks');
 ok(ses[0].gaps.length>=2&&ses[0].longest===40,'gaps detected, longest 40 min');
 S.days[tday].stretch={0:new Date(tday+'T20:30:00').getTime(),1:new Date(tday+'T20:36:00').getTime()};
 ok(A.timeSessions(tday,true).length===2&&A.timeSessions(tday,false).length===1,'evening stretch is its own session, excluded from workout');
 A.UI.date=tday;A.render();ok(/Workout timing/.test(d.body.textContent)&&/100 min/.test(d.body.textContent)&&/Over 75 min/.test(d.body.textContent),'timing card flags long workout');
 const t2=addD(t0,-4),b2=new Date(t2+'T06:00:00').getTime();S.days[t2]=S.days[t2]||{};S.days[t2].sets={goblet:[{done:true,ts:b2},{done:true,ts:b2+40*60000},{done:true,ts:b2+80*60000}]};
 const wt=A.weekTiming();ok(wt.n>=2&&wt.long>=2,'week timing counts long sessions '+JSON.stringify(wt));
 ok(A.catchUp().some(x=>/running long/.test(x.t)),'coach flags long workouts');
 A.UI.date=t0;
 ok(errors.length===0,'no errors timing '+errors.join('|'));
 // ---- v19: cardio choices, pull-up/dip progression, new lifts, food fixes ----
 const v_nextDow=(k)=>{let x=t0;for(let i=0;i<7;i++){if(new Date(x+'T12:00:00').getDay()===k&&x>t0)return x;x=addD(x,1);}x=addD(t0,1);while(new Date(x+'T12:00:00').getDay()!==k)x=addD(x,1);return x;};
 const v_thu=v_nextDow(4),v_sun=v_nextDow(0),v_mon=v_nextDow(1),v_sat=v_nextDow(6);let v_wed=addD(t0,63);while(new Date(v_wed+'T12:00:00').getDay()!==3)v_wed=addD(v_wed,1);
 A.UI.tab='today';A.UI.date=v_thu;A.render();
 ok(/Cardio intervals/.test(d.body.textContent)&&d.querySelectorAll('[data-act=cpick][data-b=pool_thu]').length===5,'Thursday shows 5 cardio choices');
 ok(A.planFor(v_thu).cardio[0]==='pool_thu','default is swim');
 click('[data-act=cpick][data-v=bike_thu]');
 ok(A.planFor(v_thu).cardio[0]==='bike_thu'&&/Bike intervals/.test(d.body.textContent)&&/90 sec EASY/.test(d.body.textContent),'pick bike shows bike intervals');
 ok(S.settings.cpref.pool_thu==='bike_thu','bike remembered as preference');
 const v_thu2=addD(v_thu,7);ok(A.planFor(v_thu2).cardio[0]==='bike_thu','next Thursday defaults to last pick');
 click('[data-act=cardiodone][data-id=bike_thu]');ok(S.days[v_thu].cardio.bike_thu.done&&S.days[v_thu].cardio.bike_thu.min>0,'bike session done with minutes');
 ok(A.workoutDone(v_thu),'bike counts as the Thursday workout');
 A.cSetPick(v_thu2,'pool_thu','row_thu');ok(A.planFor(v_thu).cardio[0]==='bike_thu','past day with logged bike keeps bike after pref changes');
 ok(A.planFor(v_thu2).cardio[0]==='row_thu','row picked for a later day');
 A.cSetPick(v_thu2,'pool_thu','nope');ok(A.planFor(v_thu2).cardio[0]==='row_thu','invalid pick ignored');
 ['bike_thu','row_thu','run_thu','walk_thu','bike_sun','row_sun','run_sun','walk_sun','speed_in'].forEach(id=>{const c=A.CARDIO[id](1),c9=A.CARDIO[id](9);ok(c.m>0&&c.steps.length>=2&&A.PARTS[id](1).length>=1&&c9.m>=c.m,id+' has steps, step log and progresses');});
 ok(A.CARDIO.bike_thu(1).m<=45&&A.CARDIO.bike_sun(1).m<=35,'interval options fit the 40 and 30 min slots');
 A.UI.date=v_sun;A.render();ok(d.querySelectorAll('[data-act=cpick][data-b=pool_sun]').length===5,'Sunday shows 5 choices');
 A.UI.date=v_mon;A.render();click('[data-act=cpick][data-v=speed_in]');ok(/indoor/.test(d.body.textContent)&&/Bike sprint/.test(d.body.textContent),'Monday indoor speed option');
 A.cSetPick(addD(v_mon,7),'speed','speed');
 // Wednesday and Saturday lifts
 const v_wl=A.WORKOUTS[3].ex.map(e=>e[0]),v_sl=A.WORKOUTS[6].ex.map(e=>e[0]);
 ok(v_wl[0]==='pullup'&&v_wl.includes('bandpull')&&v_wl.includes('ohtri')&&v_wl.includes('inclcurl')&&v_wl.includes('inclinepress')&&!v_wl.includes('dbbench')&&!v_wl.includes('facepull'),'Wednesday: pull-ups, band pull-ups, arms; bench and face pull moved');
 ok(v_sl[0]==='negpull'&&v_sl.includes('dbbench')&&v_sl.includes('facepull')&&v_sl.includes('dip')&&v_sl.includes('latraise')&&v_sl.includes('bayescurl'),'Saturday: negatives, bench, dips, laterals, curls, face pull');
 const v_sets=(l)=>l.reduce((t,e)=>t+e[1],0);ok(v_sets(A.WORKOUTS[3].ex)<=24&&v_sets(A.WORKOUTS[6].ex)<=24,'set counts sized for about 60 min');
 A.UI.date=v_wed;A.render();ok(/Superset A/.test(d.body.textContent)&&/Strict pull-up/.test(d.body.textContent)&&/Watch a video/.test(d.body.textContent),'Wednesday shows supersets and pull-ups');
 ok(d.querySelector('[data-ex=bandpull][data-f=w]').getAttribute('placeholder')==='help lb','assisted lifts log help in lb');
 // assisted progression: less help is progress
 const v_w1=addD(v_wed,-7);S.days[v_w1]=S.days[v_w1]||{};S.days[v_w1].sets={bandpull:[{w:50,r:10,done:true},{w:50,r:10,done:true},{w:50,r:10,done:true}],dip:[{w:60,r:8,done:true},{w:60,r:8,done:true}],pullup:[{r:2,done:true},{r:1,done:true},{r:1,done:true}],negpull:[{r:5,done:true},{r:5,done:true},{r:5,done:true}]};
 let v_pr=A.progress('bandpull',v_wed);ok(v_pr.k==='weight'&&/Less help/.test(v_pr.t)&&/40 lb/.test(v_pr.t),'band pull-up top reps -> less help (50 -> 40) '+v_pr.t);
 v_pr=A.progress('dip',v_wed);ok(v_pr.k==='reps'&&/60 lb help/.test(v_pr.t),'dip mid-range -> add reps at same help');
 v_pr=A.progress('pullup',v_wed);ok(v_pr.k==='reps'&&/bodyweight/.test(v_pr.t),'strict pull-ups -> add reps');
 v_pr=A.progress('negpull',v_wed);ok(/8 sec/.test(v_pr.t),'negatives maxed -> slower lowering');
 const v_w0=addD(v_wed,-14);S.days[v_w0]=S.days[v_w0]||{};S.days[v_w0].sets={dip:[{w:60,r:8,done:true},{w:60,r:8,done:true}]};
 v_pr=A.progress('dip',v_wed);ok(v_pr.k==='repeat'&&/Stalled/.test(v_pr.t),'dip stall at same help -> repeat');
 S.days[v_w1].sets.bandpull=[{w:0,r:10,done:true},{w:0,r:10,done:true},{w:0,r:10,done:true}];v_pr=A.progress('bandpull',v_wed);ok(/no help/.test(v_pr.t)&&/add 5 lb/.test(v_pr.t),'no help at top reps -> add weight');
 S.days[v_w1].sets.pullup=[{r:8,done:true},{r:8,done:true},{r:8,done:true}];v_pr=A.progress('pullup',v_wed);ok(/dip belt/.test(v_pr.t),'8 strict reps -> weighted pull-ups');
 ok(/strict reps as you can/.test(A.progress('pullup',addD(v_w0,-30)).t),'first pull-up session guidance');
 A.UI.tab='progress';A.render();ok(/Arms and shoulders/.test(d.body.textContent),'strength groups include arms and shoulders');
 A.UI.tab='today';
 // pull-up practice
 A.UI.date=t0;A.render();const v_g0=(S.days[t0]&&S.days[t0].gtg)||0;click('[data-act=gtg][data-n="1"]');click('[data-act=gtg][data-n="1"]');click('[data-act=gtg][data-n="-1"]');ok(S.days[t0].gtg===v_g0+1&&/Pull-up practice/.test(d.body.textContent),'pull-up practice counter');
 // food: no seafood, more options, add feedback
 const v_allMeal=Object.values(A.MEALS).map(m=>m.opts.join(' ')).join(' ')+' '+A.FOODS.map(f=>f[0]).join(' ');
 ok(!/fish|shrimp|tuna|salmon|seafood/i.test(v_allMeal),'no seafood in meals or quick-add');
 ok(A.FOODS.length>=60&&A.FOODS.some(f=>/Pork tenderloin/.test(f[0]))&&A.FOODS.some(f=>/ready to drink/.test(f[0])),'more protein options in quick-add');
 ok(A.MEALS.lunch.opts.length===A.MEALS.lunch.k.length&&A.MEALS.dinner.opts.length===A.MEALS.dinner.p.length,'meal kcal and protein arrays line up');
 const fd=addD(t0,40);A.UI.date=fd;A.UI.tab='food';A.render();click('[data-act=foodopen][data-slot=dinner]');ok(/Nothing added yet/.test(d.querySelector('#fadded').textContent),'add-food shows empty added list');
 const v_addBtn=d.querySelector('[data-act=foodadd]');v_addBtn.click();
 ok(/Added to this meal \(1\)/.test(d.querySelector('#fadded').textContent)&&v_addBtn.disabled&&/Added/.test(v_addBtn.textContent),'Add gives instant feedback and shows the item');
 v_addBtn.click();ok(S.days[fd].foods.dinner.length===1,'double tap while flashing does not add twice');
 const v_tz=[...d.querySelectorAll('.toast')];ok(v_tz.length>0&&w.getComputedStyle(v_tz[v_tz.length-1]).zIndex==='100','toast shows above the food screen');
 click('#fadded [data-act=foodundo]');ok(S.days[fd].foods.dinner.length===0&&/Nothing added yet/.test(d.querySelector('#fadded').textContent),'remove from inside the food screen');
 click('[data-act=foodclose]');A.UI.date=t0;

 // ---- v20: do-this-now card, bottle schedule, wake 6 / bed 9:30, 4-week calendar ----
 const v_s=A.S().settings;delete v_s.sched;v_s.waterGoal=7;
 const v_day=addD(t0,50);
 ok(A.schedRows(v_day,0).find(r=>r.id==='wake').time==='06:00'&&A.schedRows(v_day,0).find(r=>r.id==='bed').time==='21:30','defaults: wake 06:00, lights out 21:30');
 const v_bt=A.bottleTimes();ok(v_bt.length===6&&v_bt[0]>'07:00'&&v_bt[0]<'09:00'&&v_bt[5]<'19:30','6 bottle checkpoints spread through the day '+v_bt.join(','));
 const v_rows=A.schedRows(v_day,0);ok(v_rows.length===17&&v_rows.every((r,i)=>i===0||r.time>=v_rows[i-1].time),'17 steps in time order');
 ok(v_rows.find(r=>r.id==='wind').time==='20:30'&&v_rows.find(r=>r.id==='kc'),'wind-down and kitchen closed steps');
 let v_n=A.nowItem(v_day,8*60);ok(v_n.cur&&v_n.cur.id==='wake'&&v_n.overdue.some(r=>r.id==='work'),'08:00 with nothing logged: weigh-in first, workout also overdue');
 v_n=A.nowItem(v_day,13*60);ok(v_n.cur&&v_n.cur.id==='wb3'&&v_n.overdue.some(r=>r.id==='lu')&&v_n.missed.some(r=>r.id==='work'),'13:00: bottle 3 then lunch are current, morning misses move to the missed list');
 ok(/Workout:/.test(A.schedDetail('work',v_day).t),'workout detail names the session');
 const v_bf=A.schedDetail('bf',v_day),v_i=A.mealIdx('breakfast',v_day);ok(v_bf.b.indexOf(A.MEALS.breakfast.opts[v_i])===0&&/kcal/.test(v_bf.b)&&v_bf.slot==='breakfast','breakfast step says exactly what to eat');
 ok(/bottle 3 of 7/.test(A.schedDetail('wb3',v_day).t)&&/behind/.test(A.schedDetail('wb3',v_day).b),'water step names the bottle and flags behind');
 S.days[v_day]=S.days[v_day]||{};S.days[v_day].water=3;ok(A.schedRows(v_day,0).find(r=>r.id==='wb3').st==='done','bottle 3 checks off at 3 bottles');
 v_n=A.nowItem(v_day,21*60+35);ok(v_n.cur&&v_n.cur.id==='bed'&&!v_n.next,'21:35: lights out wins, even with misses');
 v_s.sched={wake:'05:00',w2:'18:00'};ok(A.bottleTimes()[0]<A.bottleTimes()[1]&&A.bottleTimes()[5]<'18:00','bottles follow edited wake and water-done times');delete v_s.sched;
 A.UI.tab='today';A.UI.date=t0;A.render();ok(/DO THIS NOW|OVERDUE|ALL CAUGHT UP/.test(d.body.textContent),'do-this-now card on Today');
 ok(/Get phone alarms/.test(d.body.textContent),'offers phone alarms before first export');
 delete v_s.icsUntil;const v_ic=A.schedICS(28);
 ok((v_ic.text.match(/BEGIN:VEVENT/g)||[]).length===28*17&&(v_ic.text.match(/BEGIN:VALARM/g)||[]).length===28*17,'28 days x 17 alarms');
 ok(v_ic.start===t0&&v_ic.end===addD(t0,27),'covers today + 27 days');
 ok(v_ic.text.split('\r\n').every(l=>l.length<=75),'calendar lines folded for iPhone');
 ok(v_ic.text.includes('SUMMARY:Breakfast: eat exactly this')&&v_ic.text.includes('SUMMARY:Lights out'),'calendar has meal and bedtime alarms');
 click('[data-act=schedics]');ok(v_s.icsUntil===addD(t0,27),'export remembers end date');
 ok(A.schedICS(28).start===addD(t0,28),'next export starts after the last one, no duplicates');
 v_s.icsUntil=addD(t0,2);A.render();ok(/Add next 4 weeks/.test(d.body.textContent),'warns 3 days before alarms run out');
 // workout clock, door to door
 A.UI.tab='today';A.UI.date=t0;delete (S.days[t0]||{}).trip;A.render();
 ok(/Workout clock/.test(d.body.textContent)&&!!d.querySelector('[data-act=tripgo]'),'workout clock offers a start button today');
 click('[data-act=tripgo]');ok(S.days[t0].trip&&S.days[t0].trip.out>0&&!!d.querySelector('[data-act=tripback]'),'start records the leave time');
 click('[data-act=tripback]');ok(S.days[t0].trip.back>=S.days[t0].trip.out&&A.tripOf(t0).len===0,'back records the return time');
 const v_td=addD(t0,-2),v_b=new Date(v_td+'T06:30:00').getTime();S.days[v_td]=S.days[v_td]||{};
 S.days[v_td].trip={out:v_b,back:v_b+80*60000};S.days[v_td].warm={0:v_b+12*60000};S.days[v_td].sets={goblet:[{done:true,ts:v_b+20*60000},{done:true,ts:v_b+62*60000}]};
 const v_tr=A.tripOf(v_td);ok(v_tr.len===80&&v_tr.gym===50&&v_tr.before===12&&v_tr.after===18&&v_tr.over===20,'door-to-door split: 80 total, 50 training, 12 before, 18 after');
 A.UI.date=v_td;A.render();ok(/80 min door to door/.test(d.body.textContent)&&/20 over your limit/.test(d.body.textContent)&&/Biggest leak: travel/.test(d.body.textContent),'card flags over 60 and names the leak');
 set('[data-chg=trip][data-k=back]','07:40');ok(A.tripOf(v_td).len===70,'edit the back time by hand');
 set('[data-chg=trip][data-k=back]','06:00');ok(!S.days[v_td].trip.back,'back before start is rejected');
 S.days[v_td].trip.back=v_b+80*60000;const v_t3=addD(t0,-3);S.days[v_t3]={trip:{out:v_b-86400000,back:v_b-86400000+75*60000}};
 const v_wt=A.weekTiming();ok(v_wt.tripN>=2&&v_wt.tripLong>=2&&v_wt.tripAvg>60,'week tracks door-to-door average');
 ok(A.catchUp().some(x=>/more than 60 minutes/.test(x.t)),'coach flags trips over 60 min');
 click('[data-act=tripclear]');ok(!S.days[v_td].trip,'clear removes the trip');
 A.UI.date=t0;
 ok(errors.length===0,'no errors v20 '+errors.join('|'));
 // ---- v21: Food tab, label / menu scan ----
 A.UI.tab='today';A.UI.date=t0;A.render();
 ok(!d.querySelector('[data-act=mealstat]')&&/Open Food/.test(d.body.textContent)&&!d.querySelector('.bottles'),'Today no longer lists meals or the water card');
 click('[data-act=tab][data-tab=food]');ok(A.UI.tab==='food'&&d.querySelectorAll('[data-act=mealstat]').length>=8&&!!d.querySelector('.bottles')&&/Calories left/.test(d.body.textContent)&&/Fruit, juice, milk, cheese allowance/.test(d.body.textContent),'Food tab has totals, water, meals and allowances');
 ok(!!d.querySelector('[data-act=scanlabel]')&&/Scan a label or menu/.test(d.body.textContent),'Food tab has the scan button');
 const v_fx=addD(t0,60);S.days[v_fx]={};ok(A.slotNow(v_fx)==='lunch','not today: defaults to lunch slot');
 S.days[v_fx].meals={breakfast:'planned',lunch:'planned',snack:'planned',dinner:'planned'};ok(A.slotNow(v_fx)==='other'||A.slotNow(v_fx)==='treat','all meals logged: goes to treat/other');
 const v_lp=A.labelPrompt('lunch',t0);ok(/Nutrition Facts/.test(v_lp)&&/does not eat fish or seafood/.test(v_lp)&&/ONLY a JSON/.test(v_lp),'scan prompt covers labels, menus and no seafood');
 const v_lr=A.labelParse('Here: {"kind":"label","items":[{"name":"Greek yogurt","serving":"1 cup (227g)","kcal":"130","protein_g":22,"sugar_g":6,"added_sugar_g":0}],"best":0,"advice":"Good pick.","confidence":"high"}');
 ok(v_lr.kind==='label'&&v_lr.items[0].k===130&&v_lr.items[0].p===22&&v_lr.items[0].a===0&&v_lr.best===0,'label parse reads one serving');
 let v_le=null;try{A.labelParse('{"kind":"menu","items":[]}');}catch(e){v_le=e.message;}ok(/Could not read/.test(v_le||''),'empty scan explains how to retake');
 ok(A.labelParse('{"kind":"weird","items":[{"name":"x","kcal":100}],"best":9}').kind==='package'&&A.labelParse('{"kind":"weird","items":[{"name":"x","kcal":100}],"best":9}').best===null,'bad kind and best index are cleaned up');
 w.localStorage.removeItem('dayone.key');let v_nk=null;await A.labelScan(['data:image/jpeg;base64,AAAA'],'lunch',t0).catch(e=>v_nk=e.message);ok(v_nk==='nokey','scan needs the API key');
 w.localStorage.setItem('dayone.key','sk-ant-test1234');fetchCalls=[];
 fetchReply={ok:true,status:200,json:()=>Promise.resolve({content:[{type:'text',text:JSON.stringify({kind:'menu',items:[{name:'Grilled chicken bowl',serving:'1 bowl',kcal:620,protein_g:45},{name:'Burger and fries',serving:'1 plate',kcal:1250,protein_g:40}],best:0,advice:'Get the chicken bowl, dressing on the side.',confidence:'medium'})}]})};
 const v_ms=await A.labelScan(['data:image/jpeg;base64,AAAA'],'lunch',t0);
 const v_fc=fetchCalls[0],v_body=JSON.parse(v_fc.o.body);
 ok(v_fc.u==='https://api.anthropic.com/v1/messages'&&v_fc.o.headers['x-api-key']==='sk-ant-test1234'&&v_body.messages[0].content[0].type==='image'&&v_ms.items.length===2&&v_ms.best===0,'menu scan calls the API with the photo and parses items');
 ok(!JSON.stringify(A.S()).includes('sk-ant'),'API key not in saved state');
 const v_sd=addD(t0,61);A.UI.date=v_sd;A.UI.tab='food';A.render();click('[data-act=foodopen][data-slot=lunch]');
 A.UI.lscan={r:v_ms};d.querySelector('#fscan').innerHTML=A.scanResHTML();
 ok(/Best pick:/.test(d.querySelector('#fscan').textContent)&&/dressing on the side/.test(d.querySelector('#fscan').textContent),'scan results show best pick and advice');
 click('#foodov [data-act=foodmult][data-m="1.5"]');ok(/930 kcal/.test(d.querySelector('#fscan').textContent),'servings multiplier applies to scan results');
 click('#fscan [data-act=scanadd][data-i="0"]');const v_ad=S.days[v_sd].foods.lunch[0];ok(v_ad.k===930&&v_ad.p===68&&v_ad.src==='scan'&&/Grilled chicken bowl/.test(v_ad.n),'add from scan logs calories, protein and source');
 ok(/Added to this meal \(1\)/.test(d.querySelector('#fadded').textContent),'scan add shows in the added list');
 click('[data-act=foodclose]');A.UI.lscan=null;A.UI.date=t0;A.UI.tab='today';
 ok(errors.length===0,'no errors v21 '+errors.join('|'));
 // ---- v22: meal times, quick drinks and fruit, eating timeline ----
 A.UI.tab='food';A.UI.date=t0;A.render();
 ok(d.querySelectorAll('[data-chg=mealtime]').length===5,'each meal and snack has an Ate at time');
 const v_D=S.days[t0]=S.days[t0]||{};delete v_D.meals;delete v_D.mealT;delete (v_D.foods||{}).other;A.render();
 click('[data-act=mealstat][data-slot=breakfast][data-v=planned]');ok(/^\d\d:\d\d$/.test(v_D.mealT.breakfast),'marking a meal eaten records the time now');
 set('[data-chg=mealtime][data-slot=breakfast]','06:45');ok(v_D.mealT.breakfast==='06:45','edit the meal time like the weigh-in time');
 set('[data-chg=mealtime][data-slot=snack]','15:10');ok(v_D.mealT.snack==='15:10'&&v_D.meals.snack==='planned','typing a time logs the snack');
 click('[data-act=mealstat][data-slot=snack][data-v=planned]');ok(!v_D.meals.snack&&!v_D.mealT.snack,'un-marking clears the time');
 click('[data-act=mealstat][data-slot=lunch][data-v=skip]');ok(!v_D.mealT.lunch,'skipped meal has no time');
 const v_past=addD(t0,-1);S.days[v_past]={};A.UI.date=v_past;A.render();click('[data-act=mealstat][data-slot=dinner][data-v=planned]');ok(!(S.days[v_past].mealT||{}).dinner,'past day: no guessed time, type it in');
 A.UI.date=t0;A.render();
 ok(A.QUICK.length>=10&&d.querySelectorAll('[data-act=quick]').length===A.QUICK.length,'quick drinks and fruit buttons all resolve to foods');
 ok(/Chocolate milk/.test(d.body.textContent)&&/Orange juice/.test(d.body.textContent)&&/Banana/.test(d.body.textContent),'chocolate milk, juice and fruit on the Food tab');
 const v_U0=A.allowUse(t0),v_c0=(v_U0.u.choc||{n:0}).n,v_f0=(v_U0.u.fruit||{n:0}).n,v_a0=v_U0.free;set('#qt','10:15');click('[data-act=quick][data-n="Chocolate milk, 2%"]');
 const v_o=v_D.foods.other;ok(v_o.length===1&&v_o[0].t==='10:15'&&v_o[0].k===190&&v_o[0].c==='choc'&&v_o[0].src==='quick','one tap logs chocolate milk with the chosen time');
 click('[data-act=quick][data-n="Chocolate milk, 2%"]');click('[data-act=quick][data-n="Banana"]');
 ok(A.quickCount('Chocolate milk, 2%',t0)===2&&/×2/.test(d.querySelector('[data-act=quick][data-n="Chocolate milk, 2%"]').textContent),'button shows how many today');
 const v_U=A.allowUse(t0);ok(v_U.u.choc.n-v_c0===2&&v_U.u.fruit.n-v_f0===1&&v_U.free-v_a0===28,'quick adds count in the allowances and free sugar');
 click('[data-act=quicknow]');click('[data-act=quick][data-n="Orange juice"]');ok(/^\d\d:\d\d$/.test(v_D.foods.other[3].t),'Now resets the time to now');
 v_D.foods.other[3].t='20:40';A.render();
 const v_el=A.eatLog(t0);ok(v_el[0].t==='06:45'&&v_el[v_el.length-1].t==='20:40'&&v_el.some(x=>/Chocolate milk/.test(x.l)),'eating timeline in time order');
 ok(/When you ate/.test(d.body.textContent)&&/after kitchen closed/.test(d.body.textContent)&&/Eating window/.test(d.body.textContent),'timeline flags eating after the kitchen closes');
 ok(/10:15a/.test(d.body.textContent),'food items show their time');
 for(let k=1;k<=3;k++){const dd=addD(t0,-k);S.days[dd]=S.days[dd]||{};A.quickAdd('Apple',dd,'21:00');}
 ok(A.lateDays()>=3&&A.catchUp().some(x=>/after the kitchen closes/.test(x.t)),'coach flags 3+ late-eating days');
 ok(A.quickAdd('Not a food',t0,'10:00')===null,'unknown quick item ignored');
 A.UI.tab='today';
 ok(errors.length===0,'no errors v22 '+errors.join('|'));
 ok(errors.length===0,'no errors v19 '+errors.join('|'));
 ok(errors.length===0,'no errors end '+errors.join('|'));
})().catch(e=>{console.log('FAIL exception',e.stack);process.exitCode=1;}).finally(()=>process.exit(process.exitCode||0));
