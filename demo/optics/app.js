/* ============================================================
   برنامج محل النظارات — إعداد وبرمجة هاني بكر · 01008219417
   ============================================================ */
var WA_ICON='<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16" style="vertical-align:-3px"><path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.4A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-2.9.9.9-2.8-.2-.3A8.2 8.2 0 1 1 12 20.2z"/><path d="M16.6 13.9c-.2-.1-1.3-.7-1.5-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.7.9-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5.1-.1.4-.2.5-.3l.5-.6c.1-.2.1-.3 0-.5-.1-.2-.5-1.2-.7-1.6-.2-.4-.3-.4-.5-.4h-.4c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.2 1.6 2.5 3.9 3.4 2.3.9 2.3.6 2.7.6.4 0 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1z"/></svg>';
var ICO={
  glass:'<span style="display:inline-flex;width:22px;height:22px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="14" r="3.8"/><circle cx="17.5" cy="14" r="3.8"/><path d="M10.3 13.2c.6-.6 2.8-.6 3.4 0M2.7 13.2 4.5 8h2.2M21.3 13.2 19.5 8h-2.2"/></svg></span>',
  user:'<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4S18.3 16.4 19.5 20"/></svg></span>',
  box:'<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/></svg></span>',
  cart:'<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12l-1.4 9.2a2 2 0 0 1-2 1.7H9.4a2 2 0 0 1-2-1.7z"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="16" cy="19" r="1.4"/><path d="M8 7.5h8"/></svg></span>',
  chart:'<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 20V4M4 20h16"/><path d="M8 17v-5M12.5 17V8M17 17v-7"/></svg></span>',
  gear:'<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4.6 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 11.5 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 11a2 2 0 1 1 0 4z"/></svg></span>',
  doc:'<span style="display:inline-flex;width:20px;height:20px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg></span>'
};
function sign(){return 'إعداد وبرمجة هاني بكر · <a href="https://wa.me/201008219417" target="_blank" rel="noopener">'+WA_ICON+' 01008219417</a>'}

var KEY='optics_demo_v1', TRIAL_DAYS=7;
var ROOT=loadRoot();
var view='home', q='', orderFilter='all', curCust='', curOrder='', repPeriod='month';
var LIC_OK=false;

/* ================= أدوات عامة ================= */
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function num(n){n=Math.round((+n||0)*100)/100;return n.toLocaleString('en-US',{maximumFractionDigits:2})}
function money(n){return num(n)+' '+((ROOT.shop&&ROOT.shop.currency)||'ج.م')}
function dstr(ts){if(!ts)return '—';return new Date(ts).toLocaleDateString('en-GB')}
function tstr(ts){return new Date(ts).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
function dayStart(t){var d=new Date(t);d.setHours(0,0,0,0);return d.getTime()}
function monthStart(t){var d=new Date(t);d.setDate(1);d.setHours(0,0,0,0);return d.getTime()}
function weekStart(t){var d=new Date(t);d.setDate(d.getDate()-6);d.setHours(0,0,0,0);return d.getTime()}
function toast(msg,type){
  var el=document.getElementById('toast');if(!el)return;
  el.textContent=msg;el.className='toast show '+(type||'');
  clearTimeout(el._t);el._t=setTimeout(function(){el.className='toast '+(type||'')},2400);
}
function openModal(html){var m=document.getElementById('modal');m.innerHTML='<div class="sheet">'+html+'</div>';m.className='modal open'}
function closeModal(){var m=document.getElementById('modal');m.className='modal';m.innerHTML=''}
var _cb=null;
function ask(msg,cb){_cb=cb;openModal('<h3>تأكيد</h3><div class="small" style="margin-bottom:14px;line-height:1.8">'+esc(msg)+'</div><div class="actions"><button class="btn danger" onclick="askYes()">أيوه</button><button class="btn gray" onclick="closeModal()">إلغاء</button></div>')}
function askYes(){var c=_cb;_cb=null;closeModal();if(c)c()}
function val(id){var el=document.getElementById(id);return el?el.value:''}
function numv(id){return +(String(val(id)).replace(/[^0-9.\-]/g,''))||0}
function phone20(p){
  var d=String(p||'').replace(/[^0-9]/g,'');
  if(!d)return '';
  if(d.indexOf('20')===0&&d.length>=12)return d;
  if(d.charAt(0)==='0')return '20'+d.slice(1);
  if(d.length===10)return '20'+d;
  return d;
}
function waLink(phone,text){return 'https://wa.me/'+phone20(phone)+'?text='+encodeURIComponent(text||'')}

/* ================= التخزين ================= */
function blankRoot(){
  return {v:1,setup:false,shop:{name:'',phone:'',addr:'',footer:'',currency:'ج.م'},
    customers:[],rx:[],products:[],orders:[],counter:1,
    lic:null,fp:'',trialStart:0,syncSavedAt:0,lastBackup:0};
}
function normRoot(r){
  var o=blankRoot();
  if(!r||typeof r!=='object')return o;
  o.v=1;
  o.setup=!!r.setup;
  o.shop=Object.assign({},o.shop,r.shop||{});
  o.customers=Array.isArray(r.customers)?r.customers:[];
  o.rx=Array.isArray(r.rx)?r.rx:[];
  o.products=Array.isArray(r.products)?r.products:[];
  o.orders=Array.isArray(r.orders)?r.orders:[];
  o.counter=+r.counter||1;
  o.lic=r.lic||null;
  o.fp=r.fp||'';
  o.trialStart=+r.trialStart||0;
  o.syncSavedAt=+r.syncSavedAt||0;
  o.lastBackup=+r.lastBackup||0;
  o.usedCodes=Array.isArray(r.usedCodes)?r.usedCodes:[];
  return o;
}
function loadRoot(){
  try{
    var raw=localStorage.getItem(KEY);
    if(raw){var r=JSON.parse(raw);if(r&&typeof r==='object')return normRoot(r)}
    var mir=localStorage.getItem(KEY+'_mirror');
    if(mir){var m=JSON.parse(mir);if(m&&m.data)return normRoot(m.data)}
  }catch(e){}
  return blankRoot();
}
function saveRoot(){
  try{localStorage.setItem(KEY,JSON.stringify(ROOT))}catch(e){toast('تعذر الحفظ — مساحة الجهاز مليانة','err')}
}
function mirror(){try{localStorage.setItem(KEY+'_mirror',JSON.stringify({ts:Date.now(),data:ROOT}))}catch(e){}}
function save(){
  saveRoot();mirror();
  if(typeof afterSave==='function')afterSave();
}

/* ================= بيانات ================= */
function cust(id){for(var i=0;i<ROOT.customers.length;i++)if(ROOT.customers[i].id===id)return ROOT.customers[i];return null}
function prod(id){for(var i=0;i<ROOT.products.length;i++)if(ROOT.products[i].id===id)return ROOT.products[i];return null}
function rx(id){for(var i=0;i<ROOT.rx.length;i++)if(ROOT.rx[i].id===id)return ROOT.rx[i];return null}
function order(id){for(var i=0;i<ROOT.orders.length;i++)if(ROOT.orders[i].id===id)return ROOT.orders[i];return null}
function custRx(cid){return ROOT.rx.filter(function(x){return x.custId===cid}).sort(function(a,b){return b.date-a.date})}
function custOrders(cid){return ROOT.orders.filter(function(o){return o.custId===cid}).sort(function(a,b){return b.date-a.date})}
function orderTotal(o){
  var t=0;(o.items||[]).forEach(function(i){t+=(+i.price||0)*(+i.qty||1)});
  t-=(+o.discount||0);
  return Math.round(t*100)/100;
}
function orderPaid(o){
  var p=0;(o.payments||[]).forEach(function(x){p+=+x.amount||0});
  return Math.round(p*100)/100;
}
function orderDue(o){return Math.round((orderTotal(o)-orderPaid(o))*100)/100}
function totalDue(){var t=0;ROOT.orders.forEach(function(o){if(o.status!=='ملغي')t+=Math.max(0,orderDue(o))});return Math.round(t*100)/100}
function countBy(status){return ROOT.orders.filter(function(o){return o.status===status}).length}
function paidIn(from,to){
  var t=0;
  ROOT.orders.forEach(function(o){(o.payments||[]).forEach(function(p){if(p.date>=from&&p.date<to)t+=+p.amount||0})});
  return Math.round(t*100)/100;
}
function soldIn(from,to){
  var t=0;
  ROOT.orders.forEach(function(o){if(o.date>=from&&o.date<to&&o.status!=='ملغي')t+=orderTotal(o)});
  return Math.round(t*100)/100;
}
function ordersIn(from,to){return ROOT.orders.filter(function(o){return o.date>=from&&o.date<to&&o.status!=='ملغي'})}
function statusClass(s){return s==='تم التسليم'?'ok':(s==='جاهز'?'ready':(s==='توريد'?'sup':'new'))}
var STATUSES=['طلب','توريد','جاهز','تم التسليم','ملغي'];
function nextOrderNo(){ROOT.counter=(+ROOT.counter||1)+1;return ROOT.counter-1}

/* ================= الاتصال بالسيرفر (نفس الدومين) ================= */
var API_BASE='https://lic-api.pages.dev';
function apiFetch(path,body,timeout,isGet){
  var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
  var t=setTimeout(function(){try{if(ctl)ctl.abort()}catch(e){}},timeout||9000);
  var opt=isGet?{signal:ctl?ctl.signal:undefined}
              :{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body||{}),signal:ctl?ctl.signal:undefined};
  return fetch(API_BASE+path,opt)
    .then(function(r){return r.json().then(function(j){clearTimeout(t);return j||{ok:false,error:'bad_response'}},function(){clearTimeout(t);return {ok:false,error:'bad_response'}})},
          function(){clearTimeout(t);return {ok:false,error:'offline'}});
}
function api(path,body,timeout){return apiFetch(path,body,timeout,false)}
function apiGet(path,timeout){return apiFetch(path,null,timeout,true)}
function deviceFp(){
  if(ROOT.fp)return ROOT.fp;
  var s=[navigator.userAgent,navigator.language,screen.width+'x'+screen.height,screen.colorDepth,(new Date()).getTimezoneOffset(),navigator.hardwareConcurrency||0,navigator.platform||''].join('|');
  var h=0;
  for(var i=0;i<s.length;i++){h=(h*31+s.charCodeAt(i))|0}
  ROOT.fp='d'+(h>>>0).toString(36)+Math.random().toString(36).slice(2,6);
  try{saveRoot()}catch(e){}
  return ROOT.fp;
}

/* ================= الترخيص ================= */
function licInfo(){
  var L=ROOT.lic;
  if(L&&L.token){
    if(L.revoked)return {mode:'lic',lic:L,exp:0,days:0,expired:true,warn:false,revoked:true};
    if(L.perp)return {mode:'lic',lic:L,exp:0,days:0,expired:false,warn:false,perp:true,revoked:false};
    var exp=+L.exp||0,left=Math.ceil((exp-Date.now())/86400000);
    return {mode:'lic',lic:L,exp:exp,days:Math.max(0,left),expired:(left<=0),warn:(left>0&&left<=7),revoked:false};
  }
  var st=ROOT.trialStart||Date.now();
  var dLeft=Math.ceil((st+TRIAL_DAYS*86400000-Date.now())/86400000);
  return {mode:'trial',days:Math.max(0,dLeft),expired:(dLeft<=0),warn:false};
}
function locked(){return licInfo().expired}
function licHelp(){
  return '<div class="licphone"><span class="lbl">للتفعيل اتصل على</span><span class="num">01008219417</span>'+
    '<div class="row" style="justify-content:center;gap:8px;margin-top:10px;flex-wrap:wrap">'+
    '<a class="btn wa" href="https://wa.me/201008219417" target="_blank" rel="noopener">'+WA_ICON+' واتساب</a>'+
    '<button class="btn gray" onclick="focusLic()">عندي كود</button></div>'+
    '<div class="small" style="margin-top:8px;color:#8a5c0a;font-weight:700">الكود بيفتح البرنامج سنة كاملة من يوم التفعيل، أو دائم من غير تاريخ انتهاء (حسب الكود).</div></div>';
}
function focusLic(){var el=document.getElementById('licIn');if(el){el.focus();if(el.scrollIntoView)el.scrollIntoView({block:'center'})}}
function licenseBar(){
  var s=licInfo();
  if(s.mode==='lic'){
    if(s.expired){
      if(s.revoked)return '<div class="licbar stop"><span>كود التفعيل ده اتلغى — البيانات كلها زي ما هي، بس البيع والطباعة موقوفين. كلّم هاني.</span><button class="btn sm" onclick="openActivate()">كود جديد</button></div>';
      return '<div class="licbar stop"><span>انتهت صلاحية الترخيص — البيانات كلها زي ما هي، بس البيع والطباعة موقوفين.</span><button class="btn sm" onclick="openActivate()">تجديد بكود</button></div>';
    }
    if(s.warn)return '<div class="licbar warn"><span>الترخيص بينتهي بعد <b>'+s.days+'</b> يوم ('+dstr(s.exp)+') — كلّم هاني للتجديد.</span><button class="btn sm" onclick="openActivate()">تجديد</button></div>';
    return '';
  }
  if(s.expired)return '<div class="licbar stop"><span>انتهت فترة التجربة — البيانات كلها زي ما هي، بس البيع والطباعة موقوفين.</span><button class="btn sm" onclick="openActivate()">تفعيل بكود</button></div>';
  return '<div class="licbar"><span>نسخة تجربة — فاضل <b>'+s.days+'</b> يوم.</span><button class="btn sm gray" onclick="openActivate()">تفعيل</button></div>';
}
function openActivate(){
  openModal('<h3>تفعيل النسخة</h3>'+
    licHelp()+
    '<div class="muted small" style="margin-bottom:10px">اكتب كود التفعيل اللي وصلك من هاني بكر (واتساب 01008219417). التفعيل محتاج نت مرة واحدة بس، وبعدها البرنامج بيشتغل من غير إنترنت.</div>'+
    '<div class="field"><label>كود التفعيل</label><input id="licIn" placeholder="ABCD-2345" autocapitalize="characters" autocomplete="off" style="letter-spacing:1.5px;font-weight:700"></div>'+
    '<div id="licMsg" class="small" style="color:#c62828;font-weight:700;min-height:16px"></div>'+
    '<div class="small muted">لو معندكش كود، ابعت لهاني اسم المحل زي ما هو مكتوب عندك: <b>'+esc((ROOT.shop&&ROOT.shop.name)||'')+'</b></div>'+
    '<div class="actions"><button class="btn" id="licBtn" onclick="doActivate()">تفعيل</button><button class="btn gray" onclick="closeModal()">بعدين</button></div>');
  setTimeout(function(){var el=document.getElementById('licIn');if(el)el.focus()},80);
}
function doActivate(){
  var code=String(val('licIn')).toUpperCase().replace(/[^0-9A-Z]/g,'');
  var msg=document.getElementById('licMsg');
  if(code.length<6){if(msg)msg.textContent='اكتب الكود كامل';return}
  var btn=document.getElementById('licBtn');
  if(btn){btn.disabled=true;btn.textContent='بيتفعّل...'}
  if(msg)msg.textContent='';
  api('https://abni-bi-edak.pages.dev/api/activate',{code:code,shop:(ROOT.shop&&ROOT.shop.name)||'',device:deviceFp(),ua:navigator.userAgent},15000).then(function(r){
    if(btn){btn.disabled=false;btn.textContent='تفعيل'}
    if(!r||!r.ok){
      var m={not_found:'الكود مش موجود — راجع الحروف أو كلّم هاني',revoked:'الكود ده ملغي — كلّم هاني',bad_code:'الكود ناقص',expired:'الكود ده انتهت مدته — كلّم هاني للتجديد',offline:'التفعيل محتاج نت. وصّل النت وجرب تاني'}[r&&r.error]||'حصلت مشكلة — جرب تاني';
      if(msg)msg.textContent=m;else toast(m,'err');
      return;
    }
    ROOT.lic={token:r.token,code:r.code,shop:r.shop||'',perp:r.perpetual?1:0,exp:r.perpetual?0:(+r.expires_at||0),revoked:false};
    LIC_OK=true;save();closeModal();render();
    toast(r.perpetual?'اتفعّل — نسخة دائمة':'اتفعّل لحد '+dstr(r.expires_at),'ok');
    setTimeout(function(){try{syncPush()}catch(e){}},600);
  });
}
async function licBoot(){
  if(!ROOT.trialStart){ROOT.trialStart=Date.now();saveRoot()}
  if(ROOT.lic&&ROOT.lic.token){
    try{
      var st=await apiGet('https://abni-bi-edak.pages.dev/api/status?code='+encodeURIComponent(ROOT.lic.code),7000);
      if(st&&st.ok){
        ROOT.lic.revoked=!!st.revoked;
        if(st.perpetual){ROOT.lic.perp=1;ROOT.lic.exp=0}
        else if(st.expires_at){ROOT.lic.perp=0;ROOT.lic.exp=+st.expires_at}
        LIC_OK=!ROOT.lic.revoked;
        saveRoot();
      }
    }catch(e){}
  }
  try{
    var tr=await api('https://abni-bi-edak.pages.dev/api/trial',{fp:deviceFp(),shop:(ROOT.shop&&ROOT.shop.name)||''},7000);
    if(tr&&tr.ok&&tr.started_at){
      if(!ROOT.trialStart||tr.started_at<ROOT.trialStart){ROOT.trialStart=tr.started_at;saveRoot()}
    }
  }catch(e){}
  render();
}

/* ================= المزامنة على السيرفر ================= */
var SYNC={state:'idle',applying:false,last:'',timer:0,busy:false};
function syncData(){return {v:1,setup:ROOT.setup,shop:ROOT.shop,customers:ROOT.customers,rx:ROOT.rx,products:ROOT.products,orders:ROOT.orders,counter:ROOT.counter,trialStart:ROOT.trialStart}}
function syncCount(d){d=d||syncData();return (d.customers||[]).length+(d.rx||[]).length+(d.products||[]).length+(d.orders||[]).length}
function syncLicensed(){return !!(ROOT.lic&&ROOT.lic.token&&!ROOT.lic.revoked)}
function syncCode(){return String((ROOT.lic&&ROOT.lic.code)||'').replace(/[^0-9A-Za-z]/g,'').toUpperCase()}
function syncPill(){
  if(!syncLicensed())return '';
  var m={idle:['#e8f5ec','#1b7f3b','متزامن ✓'],saving:['#fdf3e0','#8a5c0a','بيتحفظ…'],pending:['#fdf3e0','#8a5c0a','مستني النت'],error:['#fdecec','#c62828','هيعيد المحاولة']};
  var x=m[SYNC.state]||m.idle;
  return '<span id="syncPill" onclick="syncNow()" style="cursor:pointer;background:'+x[0]+';color:'+x[1]+';border-radius:999px;padding:3px 8px;font-size:10.5px;font-weight:700;white-space:nowrap;margin-inline-end:6px">'+x[2]+'</span>';
}
function syncPaint(){var el=document.getElementById('syncPill');if(!el)return;var h=syncPill();if(h)el.outerHTML=h}
function syncSchedule(){if(!syncLicensed())return;clearTimeout(SYNC.timer);SYNC.timer=setTimeout(syncPush,3500)}
function syncNow(){syncPush()}
function syncPush(){
  if(!syncLicensed()||SYNC.busy)return;
  var payload=syncData();
  SYNC.busy=true;SYNC.state='saving';syncPaint();
  api('/api/sync/push',{code:syncCode(),token:ROOT.lic.token,ts:ROOT.syncAt||Date.now(),n:syncCount(payload),device:ROOT.fp||'',data:payload},20000).then(function(r){
    SYNC.busy=false;
    if(!r||r.error==='offline'||!r.ok){SYNC.state=(r&&r.error==='offline')?'pending':'error';syncPaint();return}
    if(r.action==='server_newer'&&r.data){
      var rc=syncCount(r.data),lc=syncCount(payload);
      if(rc>lc&&confirm('في بيانات أحدث على السيرفر ('+rc+' سجل مقابل '+lc+' على الجهاز). تحب أنزّلها؟')){applyRemote(r.data,r.updated_at);return}
    }
    ROOT.syncRev=r.rev;ROOT.syncSavedAt=r.updated_at;saveRoot();
    SYNC.state='idle';syncPaint();
  }).catch(function(){SYNC.busy=false;SYNC.state='error';syncPaint()});
}
function applyRemote(d,updatedAt){
  if(!d)return false;
  SYNC.applying=true;
  var lic=ROOT.lic,fp=ROOT.fp,trial=ROOT.trialStart;
  ROOT=normRoot(d);
  ROOT.lic=lic;ROOT.fp=fp;ROOT.trialStart=trial||ROOT.trialStart;
  ROOT.syncSavedAt=+updatedAt||Date.now();
  saveRoot();
  SYNC.applying=false;SYNC.last=JSON.stringify(syncData());
  render();return true;
}
function syncBoot(){
  if(!syncLicensed())return;
  apiGet('/api/sync/pull?code='+encodeURIComponent(syncCode())+'&token='+encodeURIComponent(ROOT.lic.token),20000).then(function(r){
    if(!r||!r.ok)return;
    if(!r.exists||!r.data){syncPush();return}
    var rc=syncCount(r.data);if(!rc)return;
    var lc=syncCount();
    if(lc<rc&&+r.updated_at>(+ROOT.syncSavedAt||0)){applyRemote(r.data,r.updated_at);toast('البيانات اتحدّثت من السيرفر','ok');return}
    if(+r.updated_at>(+ROOT.syncSavedAt||0)){ROOT.syncSavedAt=r.updated_at;saveRoot()}
    syncPush();
  }).catch(function(){});
}
function openRestore(){
  openModal('<h3>استرجاع بياناتي من السيرفر</h3>'+
    '<div class="small muted" style="margin-bottom:10px">اكتب كود التفعيل بتاعك، وهننزّل بيانات المحل (العملاء والطلبات والمخزن) من السيرفر على الجهاز ده.</div>'+
    '<div class="field"><label>كود التفعيل</label><input id="rsIn" placeholder="ABCD-2345" autocapitalize="characters" autocomplete="off" style="letter-spacing:1.5px;font-weight:700" value="'+esc(syncCode())+'"></div>'+
    '<div id="rsMsg" class="small" style="color:#c62828;font-weight:700;min-height:16px"></div>'+
    '<div class="actions"><button class="btn" id="rsBtn" onclick="doRestoreServer()">استرجع</button><button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
  setTimeout(function(){var el=document.getElementById('rsIn');if(el)el.focus()},80);
}
function doRestoreServer(){
  var code=String(val('rsIn')).toUpperCase().replace(/[^0-9A-Za-z]/g,'');
  var msg=document.getElementById('rsMsg'),btn=document.getElementById('rsBtn');
  if(code.length<6){if(msg)msg.textContent='اكتب الكود كامل';return}
  if(btn){btn.disabled=true;btn.textContent='بيجيب البيانات...'}
  if(msg)msg.textContent='';
  function pull(tok,cd,lm){
    apiGet('/api/sync/pull?code='+encodeURIComponent(cd)+'&token='+encodeURIComponent(tok),20000).then(function(r){
      if(btn){btn.disabled=false;btn.textContent='استرجع'}
      if(!r||!r.ok){if(msg)msg.textContent=(r&&r.error==='offline')?'محتاج نت عشان يجيب البيانات':'الكود مش مظبوط — راجع الحروف';return}
      if(!r.exists||!r.data){if(msg)msg.textContent='مفيش بيانات على السيرفر للكود ده لسه';return}
      if(!confirm('هنستبدل بيانات الجهاز ببيانات السيرفر ('+syncCount(r.data)+' سجل). نكمل؟'))return;
      ROOT.lic=ROOT.lic||{};
      ROOT.lic.token=tok;ROOT.lic.code=cd;ROOT.lic.revoked=false;
      if(lm){ROOT.lic.perp=lm.perp?1:0;ROOT.lic.exp=lm.perp?0:(+lm.exp||0)}
      LIC_OK=true;
      applyRemote(r.data,r.updated_at);
      closeModal();toast('البيانات رجعت من السيرفر','ok');
    });
  }
  if(syncLicensed()&&syncCode()===code){pull(ROOT.lic.token,code,{perp:ROOT.lic.perp,exp:ROOT.lic.exp});return}
  api('https://abni-bi-edak.pages.dev/api/activate',{code:code,shop:(ROOT.shop&&ROOT.shop.name)||'',device:deviceFp(),ua:navigator.userAgent},15000).then(function(a){
    if(!a||!a.ok){
      if(btn){btn.disabled=false;btn.textContent='استرجع'}
      var m={not_found:'الكود مش موجود — راجع الحروف أو كلّم هاني',revoked:'الكود ده ملغي — كلّم هاني',offline:'محتاج نت عشان يجيب البيانات'}[a&&a.error]||'حصلت مشكلة — جرب تاني';
      if(msg)msg.textContent=m;return;
    }
    pull(a.token,code,{perp:a.perpetual?1:0,exp:a.perpetual?0:a.expires_at});
  });
}
function syncCard(){
  if(!syncLicensed()){
    return '<div class="card"><h3 style="margin-bottom:6px">النسخة على السيرفر</h3>'+
      '<div class="small muted" style="margin-bottom:10px">فعّل البرنامج بكود الأول، وبعدها البيانات بتتحفظ على السيرفر لوحدها وترجع على أي جهاز بنفس الكود.</div>'+
      '<button class="btn sm gray" onclick="openActivate()">تفعيل بكود</button></div>';
  }
  var st={idle:'متزامنة',saving:'بيتحفظ دلوقتي…',pending:'مستنية النت',error:'حصلت مشكلة في الحفظ'}[SYNC.state]||'—';
  return '<div class="card"><h3 style="margin-bottom:6px">النسخة على السيرفر</h3>'+
    '<div class="small muted" style="line-height:1.9">الحالة: <b>'+st+'</b><br>آخر حفظ على السيرفر: <b>'+(ROOT.syncSavedAt?dstr(ROOT.syncSavedAt)+' — '+tstr(ROOT.syncSavedAt):'—')+'</b><br>الكود: <b>'+esc(syncCode())+'</b> — البيانات مربوطة بالكود ده، ومحدش يقدر يقراها بكود تاني.</div>'+
    '<div class="row wrap" style="margin-top:10px"><button class="btn sm" onclick="syncNow()">حفظ دلوقتي</button>'+
    '<button class="btn gray sm" onclick="openRestore()">استرجاع من السيرفر</button></div>'+
    '<div class="small muted" style="margin-top:8px">شغال من غير نت عادي — أول ما النت يرجع بيتحفظ لوحده.</div></div>';
}
function afterSave(){
  var p=JSON.stringify(syncData());
  if(!SYNC.applying&&p!==SYNC.last){ROOT.syncAt=Date.now();SYNC.last=p;syncSchedule()}
}
window.addEventListener('online',function(){if(SYNC.state==='pending'||SYNC.state==='error')syncPush()});
setInterval(function(){if(SYNC.state==='pending'||SYNC.state==='error')syncPush()},25000);

/* ================= الرسم العام ================= */
function render(){
  var app=document.getElementById('app');
  if(locked()){app.innerHTML=lockScreen();return}
  if(!ROOT.setup){app.innerHTML=viewSetup();return}
  app.innerHTML=appbar()+licenseBar()+backupBar()+'<main>'+viewBody()+watermark()+'</main>'+nav();
}
function lockScreen(){
  var s=licInfo();
  return '<div class="setup"><div class="box" style="text-align:center">'+
    '<img src="assets/photo.png" alt="" style="width:86px;height:86px;border-radius:50%;object-fit:cover;box-shadow:0 6px 18px rgba(0,0,0,.18)">'+
    '<h1 style="margin-top:10px">محل النظارات</h1>'+
    '<p>برنامج إدارة محل نظارات — إعداد م. هاني بكر</p>'+
    '<div class="licphone"><span class="lbl">'+(s.revoked?'الكود اتلغى — للتفعيل اتصل على':'انتهت التجربة — للتفعيل اتصل على')+'</span><span class="num">01008219417</span>'+
      '<div class="row" style="justify-content:center;gap:8px;margin-top:10px;flex-wrap:wrap">'+
      '<a class="btn wa" href="https://wa.me/201008219417" target="_blank" rel="noopener">'+WA_ICON+' واتساب</a></div></div>'+
    '<div class="field" style="text-align:right"><label>عندك كود تفعيل؟ اكتبه هنا</label><input id="lockLicIn" placeholder="ABCD-2345" autocapitalize="characters" autocomplete="off" style="letter-spacing:1.5px;font-weight:700;text-align:center"></div>'+
    '<div id="lockMsg" class="small" style="color:#c62828;font-weight:700;min-height:16px"></div>'+
    '<button class="btn block" id="lockBtn" onclick="doActivateLock()">تفعيل</button>'+
    '<button class="btn gray block" style="margin-top:8px" onclick="openRestore()">استعادة بياناتي من السيرفر (جهاز جديد)</button>'+
    '<div class="small muted" style="margin-top:10px">كل بياناتك موجودة زي ما هي — التفعيل بيفتح البيع والطباعة بس.</div>'+
    '<div class="small muted" style="margin-top:12px">'+sign()+'</div>'+
  '</div></div>';
}
function doActivateLock(){
  var code=String(val('lockLicIn')).toUpperCase().replace(/[^0-9A-Z]/g,'');
  var msg=document.getElementById('lockMsg'),btn=document.getElementById('lockBtn');
  if(code.length<6){if(msg)msg.textContent='اكتب الكود كامل';return}
  if(btn){btn.disabled=true;btn.textContent='بيتفعّل...'}
  if(msg)msg.textContent='';
  api('https://abni-bi-edak.pages.dev/api/activate',{code:code,shop:(ROOT.shop&&ROOT.shop.name)||'',device:deviceFp(),ua:navigator.userAgent},15000).then(function(r){
    if(btn){btn.disabled=false;btn.textContent='تفعيل'}
    if(!r||!r.ok){
      var m={not_found:'الكود مش موجود — راجع الحروف أو كلّم هاني',revoked:'الكود ده ملغي — كلّم هاني',expired:'الكود ده انتهت مدته — كلّم هاني',offline:'التفعيل محتاج نت. وصّل النت وجرب تاني'}[r&&r.error]||'حصلت مشكلة — جرب تاني';
      if(msg)msg.textContent=m;return;
    }
    ROOT.lic={token:r.token,code:r.code,shop:r.shop||'',perp:r.perpetual?1:0,exp:r.perpetual?0:(+r.expires_at||0),revoked:false};
    LIC_OK=true;save();render();
    toast(r.perpetual?'اتفعّل — نسخة دائمة':'اتفعّل لحد '+dstr(r.expires_at),'ok');
    setTimeout(function(){try{syncPush()}catch(e){}},600);
  });
}
function viewSetup(){
  return '<div class="setup"><div class="box">'+
    '<div class="logo" style="background:none;padding:0"><img src="assets/photo.png" alt="" style="width:64px;height:64px;border-radius:50%"></div>'+
    '<h1>محل النظارات</h1><p>برنامج إدارة محل نظارات — إعداد م. هاني بكر</p>'+
    '<div class="field"><label>اسم المحل</label><input id="suName" placeholder="مثال: نظارات النور" autocomplete="off"></div>'+
    '<div class="field"><label>رقم تليفون المحل</label><input id="suPhone" placeholder="01xxxxxxxxx" inputmode="tel"></div>'+
    '<div class="field"><label>العنوان</label><input id="suAddr" placeholder="المحافظة — الشارع" autocomplete="off"></div>'+
    '<div class="grid2"><div class="field"><label>العملة</label><input id="suCur" value="ج.م"></div>'+
    '<div class="field"><label>سطر في الفاتورة (اختياري)</label><input id="suFoot" placeholder="الضمان سنة على العدسات"></div></div>'+
    '<button class="btn block" onclick="doSetup()">ابدأ الشغل</button>'+
    '<div class="small muted" style="text-align:center;margin-top:10px">'+sign()+'</div>'+
  '</div></div>';
}
function doSetup(){
  var n=String(val('suName')).trim();
  if(n.length<2){toast('اكتب اسم المحل','err');return}
  ROOT.shop={name:n,phone:String(val('suPhone')).trim(),addr:String(val('suAddr')).trim(),footer:String(val('suFoot')).trim(),currency:String(val('suCur')).trim()||'ج.م'};
  ROOT.setup=true;
  ROOT.trialStart=ROOT.trialStart||Date.now();
  save();render();
  toast('تمام — ابدأ سجّل عملاءك','ok');
}
function appbar(){
  return '<div class="appbar"><div class="logo">'+ICO.glass+'</div>'+
    '<div class="t"><b>'+esc(ROOT.shop.name||'محل النظارات')+'</b><span>محل نظارات</span></div>'+
    syncPill()+
    '<button class="btn sm" style="background:rgba(255,255,255,.18);padding:7px 10px" onclick="newOrder()">+ طلب</button>'+
    '<button class="btn sm" style="background:rgba(255,255,255,.18);padding:7px 10px" onclick="go(\'settings\')">⚙</button></div>';
}
function backupBar(){
  var lb=+ROOT.lastBackup||0;
  if(lb&&(Date.now()-lb)<24*3600000)return '';
  return '<div class="backbar"><span class="bt">'+(lb?'آخر نسخة على الجهاز: '+dstr(lb):'بياناتك محفوظة على السيرفر بكود التفعيل — ودي نسخة كمان على جهازك لو تحب.')+
    '</span><button class="btn sm gray" onclick="downloadBackup()">نزّل نسخة</button></div>';
}
function watermark(){return '<div class="wm">'+sign()+'</div>'}
function nav(){
  var items=[['home','الرئيسية',ICO.glass],['customers','العملاء',ICO.user],['orders','الطلبات',ICO.cart],['stock','المخزن',ICO.box],['reports','التقارير',ICO.chart]];
  return '<nav class="bottom">'+items.map(function(it){
    return '<button class="'+(view===it[0]?'on':'')+'" onclick="go(\''+it[0]+'\')"><span class="ic">'+it[2]+'</span>'+it[1]+'</button>';
  }).join('')+'</nav>';
}
function go(v){view=v;q='';render();window.scrollTo(0,0)}
function viewBody(){
  if(view==='home')return viewHome();
  if(view==='customers')return viewCustomers();
  if(view==='customer')return viewCustomer(curCust);
  if(view==='orders')return viewOrders();
  if(view==='order')return viewOrder(curOrder);
  if(view==='neworder')return viewNewOrder();
  if(view==='stock')return viewStock();
  if(view==='reports')return viewReports();
  if(view==='settings')return viewSettings();
  return viewHome();
}

/* ================= الرئيسية ================= */
function viewHome(){
  var s=dayStart(Date.now());
  var todayOrders=ordersIn(s,s+86400000).length;
  var working=ROOT.orders.filter(function(o){return o.status==='طلب'||o.status==='توريد'}).length;
  var ready=ROOT.orders.filter(function(o){return o.status==='جاهز'});
  var due=totalDue();
  var cash=paidIn(s,s+86400000);
  var late=ROOT.orders.filter(function(o){return o.dueDate&&o.status!=='تم التسليم'&&o.status!=='ملغي'&&o.dueDate<s});
  var html='<div class="stats">'+
    '<div class="stat b"><div class="k">طلبات النهاردة</div><div class="v">'+todayOrders+'</div></div>'+
    '<div class="stat"><div class="k">شغال (طلب/توريد)</div><div class="v">'+working+'</div></div>'+
    '<div class="stat g"><div class="k">جاهز للتسليم</div><div class="v">'+ready.length+'</div></div>'+
    '<div class="stat r"><div class="k">متبقي على العملاء</div><div class="v">'+money(due)+'</div></div>'+
  '</div>'+
  '<div class="card" style="margin-top:10px"><div class="row wrap">'+
    '<button class="btn" style="flex:1" onclick="newOrder()">+ طلب جديد</button>'+
    '<button class="btn ghost" style="flex:1" onclick="openCustForm()">+ عميل جديد</button>'+
  '</div><div class="row wrap" style="margin-top:8px">'+
    '<button class="btn gray sm" style="flex:1" onclick="openProdForm()">+ إطار / عدسة</button>'+
    '<button class="btn gray sm" style="flex:1" onclick="go(\'reports\')">التقارير</button>'+
  '</div><div class="small muted" style="margin-top:8px">محصّل النهاردة: <b>'+money(cash)+'</b></div></div>';
  if(late.length){
    html+='<div class="sect"><h3>متأخر عن الميعاد</h3><span class="muted">'+late.length+'</span></div><div class="list">'+
      late.slice(0,6).map(function(o){
        var c=cust(o.custId);
        return '<div class="item" onclick="openOrder(\''+o.id+'\')"><div class="main"><b>#'+o.no+' — '+esc(c?c.name:'عميل')+'</b><div class="sub">ميعاد التسليم: '+dstr(o.dueDate)+' · '+o.status+'</div></div><div class="side">'+money(orderDue(o))+'</div></div>';
      }).join('')+'</div>';
  }
  html+='<div class="sect"><h3>جاهز للتسليم</h3><span class="muted">'+ready.length+'</span></div>';
  if(!ready.length){
    html+='<div class="list"><div class="empty">مفيش طلبات جاهزة للتسليم دلوقتي.</div></div>';
  }else{
    html+='<div class="list">'+ready.slice(0,8).map(function(o){
      var c=cust(o.custId);
      return '<div class="item"><div class="main" onclick="openOrder(\''+o.id+'\')"><b>#'+o.no+' — '+esc(c?c.name:'عميل')+'</b><div class="sub">'+(c&&c.phone?esc(c.phone):'مفيش تليفون')+' · متبقي '+money(orderDue(o))+'</div></div>'+
        (c&&c.phone?'<a class="btn sm wa" href="'+waLink(c.phone,'أهلاً '+c.name+'، نظارتك جاهزة للاستلام في '+(ROOT.shop.name||'المحل')+'. مستنيينك. '+((ROOT.shop.phone)||''))+'" target="_blank" rel="noopener">'+WA_ICON+' إبلاغ</a>':'')+
        '</div>';
    }).join('')+'</div>';
  }
  var last=ROOT.orders.slice().sort(function(a,b){return b.date-a.date}).slice(0,5);
  html+='<div class="sect"><h3>آخر الطلبات</h3><span class="muted" onclick="go(\'orders\')" style="cursor:pointer">الكل ›</span></div>';
  if(!last.length){
    html+='<div class="list"><div class="empty">لسه مفيش طلبات.<br><br><button class="btn" onclick="newOrder()">+ أول طلب</button></div></div>';
  }else{
    html+='<div class="list">'+last.map(function(o){
      var c=cust(o.custId);
      return '<div class="item" onclick="openOrder(\''+o.id+'\')"><div class="main"><b>#'+o.no+' — '+esc(c?c.name:'عميل')+'</b><div class="sub">'+dstr(o.date)+' · <span class="badge '+statusClass(o.status)+'">'+o.status+'</span></div></div><div class="side">'+money(orderTotal(o))+'</div></div>';
    }).join('')+'</div>';
  }
  return html;
}

/* ================= العملاء ================= */
function viewCustomers(){
  var html='<div class="row" style="margin-bottom:10px"><input id="cq" placeholder="دوّر بالاسم أو التليفون" value="'+esc(q)+'" oninput="q=this.value;fillCustList()" style="flex:1">'+
    '<button class="btn" onclick="openCustForm()">+</button></div>'+
    '<div id="clist">'+custListHtml()+'</div>';
  return html;
}
function renderListOnly(){
  var el=document.getElementById('app');
  if(el)render();
}
function openCust(id){
  curCust=id;view='customer';q='';render();window.scrollTo(0,0);
}
function viewCustomer(id){
  var c=cust(id);
  if(!c)return '<div class="card empty">العميل مش موجود</div>';
  var os=custOrders(id),rs=custRx(id),due=0,paid=0;
  os.forEach(function(o){if(o.status!=='ملغي'){due+=Math.max(0,orderDue(o));paid+=orderPaid(o)}});
  var html='<div class="card"><div class="row" style="justify-content:space-between"><div><b style="font-size:17px">'+esc(c.name)+'</b>'+
    '<div class="small muted" style="margin-top:2px">'+esc(c.phone||'مفيش تليفون')+(c.addr?' · '+esc(c.addr):'')+'</div></div>'+
    '<button class="btn sm gray" onclick="openCustForm(\''+c.id+'\')">تعديل</button></div>'+
    '<div class="row wrap" style="margin-top:10px">'+
      (c.phone?'<a class="btn sm wa" href="'+waLink(c.phone,'أهلاً '+c.name)+'" target="_blank" rel="noopener">'+WA_ICON+' واتساب</a>':'')+
      (c.phone?'<a class="btn sm ghost" href="tel:'+esc(c.phone)+'">اتصال</a>':'')+
      '<button class="btn sm" onclick="newOrder(\''+c.id+'\')">+ طلب</button>'+
      '<button class="btn sm ghost" onclick="openRxForm(\''+c.id+'\')">+ قياس نظر</button></div>'+
    '<div class="stats" style="margin-top:10px">'+
      '<div class="stat"><div class="k">طلبات</div><div class="v">'+os.length+'</div></div>'+
      '<div class="stat g"><div class="k">مدفوع</div><div class="v">'+money(paid)+'</div></div>'+
      '<div class="stat r"><div class="k">متبقي</div><div class="v">'+money(due)+'</div></div>'+
    '</div></div>';
  if(c.notes)html+='<div class="card"><div class="small muted">ملاحظات</div><div class="small" style="margin-top:4px">'+esc(c.notes)+'</div></div>';
  html+='<div class="sect"><h3>قياسات النظر</h3><button class="btn sm gray" onclick="openRxForm(\''+c.id+'\')">+ قياس</button></div>';
  if(!rs.length){html+='<div class="list"><div class="empty">مفيش قياسات مسجّلة.</div></div>'}
  else{
    html+='<div class="list">'+rs.map(function(r){
      return '<div class="item" onclick="openRx(\''+r.id+'\')"><div class="main"><b>'+dstr(r.date)+'</b><div class="sub">'+rxLine(r.right)+' / '+rxLine(r.left)+(r.doctor?' · د. '+esc(r.doctor):'')+'</div></div><div class="side small muted">›</div></div>';
    }).join('')+'</div>';
  }
  html+='<div class="sect"><h3>الطلبات</h3><button class="btn sm gray" onclick="newOrder(\''+c.id+'\')">+ طلب</button></div>';
  if(!os.length){html+='<div class="list"><div class="empty">مفيش طلبات.</div></div>'}
  else{
    html+='<div class="list">'+os.map(function(o){
      return '<div class="item" onclick="openOrder(\''+o.id+'\')"><div class="main"><b>#'+o.no+' · '+dstr(o.date)+'</b><div class="sub"><span class="badge '+statusClass(o.status)+'">'+o.status+'</span> متبقي '+money(orderDue(o))+'</div></div><div class="side">'+money(orderTotal(o))+'</div></div>';
    }).join('')+'</div>';
  }
  return html;
}
function rxLine(v){
  if(!v)return '—';
  var p=[];
  if(v.sph)p.push('SPH '+v.sph);
  if(v.cyl)p.push('CYL '+v.cyl);
  if(v.axis)p.push('AX '+v.axis);
  if(v.add)p.push('ADD '+v.add);
  return p.length?p.join(' / '):'—';
}
function openCustForm(id){
  var c=id?cust(id):null;
  openModal('<h3>'+(c?'تعديل عميل':'عميل جديد')+'</h3>'+
    '<div class="field"><label>الاسم</label><input id="cfName" value="'+esc(c?c.name:'')+'" autocomplete="off"></div>'+
    '<div class="field"><label>التليفون (واتساب)</label><input id="cfPhone" value="'+esc(c?c.phone:'')+'" inputmode="tel"></div>'+
    '<div class="field"><label>العنوان</label><input id="cfAddr" value="'+esc(c?c.addr:'')+'" autocomplete="off"></div>'+
    '<div class="field"><label>ملاحظات</label><input id="cfNotes" value="'+esc(c?c.notes:'')+'"></div>'+
    '<div class="actions"><button class="btn" onclick="saveCust('+(c?'\''+c.id+'\'':'null')+')">حفظ</button><button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
  setTimeout(function(){var el=document.getElementById('cfName');if(el)el.focus()},80);
}
function saveCust(id){
  var n=String(val('cfName')).trim();
  if(n.length<2){toast('اكتب اسم العميل','err');return}
  var c=id?cust(id):null;
  if(!c){
    c={id:uid(),name:n,phone:String(val('cfPhone')).trim(),addr:String(val('cfAddr')).trim(),notes:String(val('cfNotes')).trim(),created:Date.now()};
    ROOT.customers.push(c);
  }else{
    c.name=n;c.phone=String(val('cfPhone')).trim();c.addr=String(val('cfAddr')).trim();c.notes=String(val('cfNotes')).trim();
  }
  save();closeModal();
  if(!id){curCust=c.id;view='customer';render();toast('تمت إضافة العميل','ok')}
  else{render();toast('اتحفظ','ok')}
}

/* ================= قياسات النظر ================= */
function openRx(id){
  var r=rx(id);if(!r)return;
  var c=cust(r.custId);
  openModal('<h3>قياس نظر — '+esc(c?c.name:'')+'</h3>'+
    '<div class="small muted" style="margin-bottom:8px">'+dstr(r.date)+(r.doctor?' · د. '+esc(r.doctor):'')+(r.pd?' · PD '+esc(r.pd):'')+'</div>'+
    rxTable(r)+
    (r.notes?'<div class="small muted" style="margin-top:8px">ملاحظات: '+esc(r.notes)+'</div>':'')+
    '<div class="actions"><button class="btn" onclick="printRx(\''+r.id+'\')">طباعة الوصفة</button>'+
    '<button class="btn gray" onclick="openRxForm(\''+r.custId+'\',\''+r.id+'\')">تعديل</button>'+
    '<button class="btn gray" onclick="closeModal()">إغلاق</button></div>');
}
function rxTable(r){
  function row(lbl,k){
    var a=(r.right||{})[k]||'—',b=(r.left||{})[k]||'—';
    return '<tr><td style="font-weight:700">'+lbl+'</td><td>'+esc(a)+'</td><td>'+esc(b)+'</td></tr>';
  }
  return '<table style="width:100%;border-collapse:collapse;font-size:14px">'+
    '<thead><tr><th style="text-align:right;padding:6px;border-bottom:1.5px solid #e2e8ea">القياس</th>'+
    '<th style="text-align:center;padding:6px;border-bottom:1.5px solid #e2e8ea">العين اليمين</th>'+
    '<th style="text-align:center;padding:6px;border-bottom:1.5px solid #e2e8ea">العين الشمال</th></tr></thead><tbody>'+
    row('SPH','sph')+row('CYL','cyl')+row('AXIS','axis')+row('ADD','add')+row('النظر (VA)','va')+
    '</tbody></table>';
}
function openRxForm(custId,id){
  var r=id?rx(id):null;
  var R=(r&&r.right)||{},L=(r&&r.left)||{};
  function f(side,k,lbl,ph){
    var v=(side==='r'?R:L)[k]||'';
    return '<div class="field" style="margin-bottom:6px"><label>'+lbl+'</label><input id="rx_'+side+'_'+k+'" value="'+esc(v)+'" placeholder="'+(ph||'')+'" inputmode="decimal" autocomplete="off"></div>';
  }
  openModal('<h3>'+(r?'تعديل قياس':'قياس نظر جديد')+'</h3>'+
    '<div class="grid2"><div class="field"><label>التاريخ</label><input type="date" id="rxDate" value="'+(r?new Date(r.date).toISOString().slice(0,10):new Date().toISOString().slice(0,10))+'"></div>'+
    '<div class="field"><label>الطبيب</label><input id="rxDoc" value="'+esc(r?r.doctor:'')+'" placeholder="د. ..."></div></div>'+
    '<div class="grid2"><div><div class="small" style="font-weight:800;color:var(--brand);margin-bottom:4px">العين اليمين (OD)</div>'+
      f('r','sph','SPH','0.00')+f('r','cyl','CYL','0.00')+f('r','axis','AXIS','0')+f('r','add','ADD','')+f('r','va','النظر','6/6')+'</div>'+
    '<div><div class="small" style="font-weight:800;color:var(--brand);margin-bottom:4px">العين الشمال (OS)</div>'+
      f('l','sph','SPH','0.00')+f('l','cyl','CYL','0.00')+f('l','axis','AXIS','0')+f('l','add','ADD','')+f('l','va','النظر','6/6')+'</div></div>'+
    '<div class="grid2"><div class="field"><label>PD (المسافة)</label><input id="rxPd" value="'+esc(r?r.pd:'')+'" placeholder="63" inputmode="decimal"></div>'+
    '<div class="field"><label>ملاحظات</label><input id="rxNotes" value="'+esc(r?r.notes:'')+'" placeholder="نظارة قراءة / شمس"></div></div>'+
    '<div class="actions"><button class="btn" onclick="saveRx(\''+custId+'\','+(r?'\''+r.id+'\'':'null')+')">حفظ</button>'+
    '<button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
}
function saveRx(custId,id){
  function side(s){return {sph:String(val('rx_'+s+'_sph')).trim(),cyl:String(val('rx_'+s+'_cyl')).trim(),axis:String(val('rx_'+s+'_axis')).trim(),add:String(val('rx_'+s+'_add')).trim(),va:String(val('rx_'+s+'_va')).trim()}}
  var dt=val('rxDate');
  var o={custId:custId,date:dt?new Date(dt+'T12:00:00').getTime():Date.now(),doctor:String(val('rxDoc')).trim(),
    pd:String(val('rxPd')).trim(),notes:String(val('rxNotes')).trim(),right:side('r'),left:side('l')};
  var r=id?rx(id):null;
  if(r){Object.assign(r,o)}
  else{o.id=uid();ROOT.rx.push(o);r=o}
  save();closeModal();render();
  toast('القياس اتحفظ','ok');
  ask('تحب تطبع الوصفة دلوقتي؟',function(){printRx(r.id)});
}
function printRx(id){
  var r=rx(id);if(!r)return;
  var c=cust(r.custId);
  var sh=ROOT.shop;
  var html='<div class="receipt"><div class="rh"><b>'+esc(sh.name||'محل نظارات')+'</b><span>'+esc(sh.phone||'')+'<br>'+esc(sh.addr||'')+'</span></div>'+
    '<div style="text-align:center;font-weight:700;margin-bottom:6px">وصفة نظر — '+dstr(r.date)+'</div>'+
    '<div style="font-size:12px;margin-bottom:6px">الاسم: <b>'+esc(c?c.name:'')+'</b></div>'+
    '<table><thead><tr><th>القياس</th><th>يمين</th><th>شمال</th></tr></thead><tbody>'+
    ['sph','cyl','axis','add','va'].map(function(k){
      var lbl={sph:'SPH',cyl:'CYL',axis:'AXIS',add:'ADD',va:'VA'}[k];
      return '<tr><td>'+lbl+'</td><td>'+esc((r.right||{})[k]||'—')+'</td><td>'+esc((r.left||{})[k]||'—')+'</td></tr>';
    }).join('')+'</tbody></table>'+
    '<div style="font-size:12px;margin-top:6px">PD: '+esc(r.pd||'—')+(r.doctor?' · د. '+esc(r.doctor):'')+'</div>'+
    (r.notes?'<div style="font-size:11px;margin-top:4px">'+esc(r.notes)+'</div>':'')+
    '<div class="foot">'+esc(sh.footer||'')+'<br>'+sign().replace(/<[^>]+>/g,'')+'</div></div>';
  var w=document.getElementById('receiptWrap');
  w.innerHTML='<div id="receipt" class="receipt">'+html+'</div>';
  w.style.display='block';
  setTimeout(function(){window.print();setTimeout(function(){w.style.display='none'},600)},200);
}

/* ================= الطلبات ================= */
function viewOrders(){
  var list=ROOT.orders.slice().sort(function(a,b){return b.date-a.date});
  if(orderFilter!=='all')list=list.filter(function(o){return o.status===orderFilter});
  var qq=q.trim().toLowerCase();
  if(qq)list=list.filter(function(o){var c=cust(o.custId);return (c&&(c.name||'').toLowerCase().indexOf(qq)>=0)||String(o.no).indexOf(qq)>=0||String((c&&c.phone)||'').indexOf(qq)>=0});
  var chips=[['all','الكل'],['طلب','طلب'],['توريد','توريد'],['جاهز','جاهز'],['تم التسليم','تم التسليم']];
  var html='<div class="row" style="margin-bottom:8px"><input id="oq" placeholder="دوّر برقم الطلب أو اسم العميل" value="'+esc(q)+'" oninput="q=this.value;fillOrderList()" style="flex:1"><button class="btn" onclick="newOrder()">+</button></div>'+
    '<div class="chips" style="margin-bottom:10px">'+chips.map(function(c){
      return '<button class="chip '+(orderFilter===c[0]?'on':'')+'" onclick="orderFilter=\''+c[0]+'\';render()">'+c[1]+(c[0]==='all'?' ('+ROOT.orders.length+')':' ('+countBy(c[0])+')')+'</button>';
    }).join('')+'</div>';
  html+='<div id="olist">'+orderListHtml()+'</div>';
  return html;
}
function orderListHtml(){
  var list=ROOT.orders.slice().sort(function(a,b){return b.date-a.date});
  if(orderFilter!=='all')list=list.filter(function(o){return o.status===orderFilter});
  var qq=q.trim().toLowerCase();
  if(qq)list=list.filter(function(o){var c=cust(o.custId);return (c&&(c.name||'').toLowerCase().indexOf(qq)>=0)||String(o.no).indexOf(qq)>=0||String((c&&c.phone)||'').indexOf(qq)>=0});
  if(!list.length)return '<div class="list"><div class="empty">مفيش طلبات هنا.</div></div>';
  return '<div class="list">'+list.slice(0,200).map(function(o){
    var c=cust(o.custId);
    var items=(o.items||[]).map(function(i){return esc(i.name)}).join(' + ');
    return '<div class="item" onclick="openOrder(\''+o.id+'\')"><div class="main"><b>#'+o.no+' — '+esc(c?c.name:'عميل')+'</b>'+
      '<div class="sub"><span class="badge '+statusClass(o.status)+'">'+o.status+'</span> '+esc(items).slice(0,48)+'</div></div>'+
      '<div class="side">'+money(orderTotal(o))+(orderDue(o)>0?'<div class="small" style="color:#c62828;font-weight:700">متبقي '+money(orderDue(o))+'</div>':'')+'</div></div>';
  }).join('')+'</div>';
}
function fillOrderList(){var el=document.getElementById('olist');if(el)el.innerHTML=orderListHtml()}
function fillCustList(){var el=document.getElementById('clist');if(el)el.innerHTML=custListHtml()}
function custListHtml(){
  var qq=q.trim().toLowerCase();
  var list=ROOT.customers.filter(function(c){
    if(!qq)return true;
    return (c.name||'').toLowerCase().indexOf(qq)>=0||String(c.phone||'').indexOf(qq)>=0;
  }).sort(function(a,b){return b.created-a.created});
  if(!list.length)return '<div class="list"><div class="empty">مفيش عملاء'+(qq?' بالاسم ده':'')+'.<br><br><button class="btn" onclick="openCustForm()">+ عميل جديد</button></div></div>';
  return '<div class="list">'+list.slice(0,300).map(function(c){
    var os=custOrders(c.id),due=0;
    os.forEach(function(o){if(o.status!=='ملغي')due+=Math.max(0,orderDue(o))});
    return '<div class="item" onclick="openCust(\''+c.id+'\')"><div class="main"><b>'+esc(c.name)+'</b><div class="sub">'+esc(c.phone||'—')+' · '+os.length+' طلب · '+custRx(c.id).length+' قياس</div></div><div class="side">'+(due>0?money(due):'')+'</div></div>';
  }).join('')+'</div>';
}
function openOrder(id){curOrder=id;view='order';render();window.scrollTo(0,0)}
function viewOrder(id){
  var o=order(id);
  if(!o)return '<div class="card empty">الطلب مش موجود</div>';
  var c=cust(o.custId);
  var html='<div class="card"><div class="row" style="justify-content:space-between"><div><b style="font-size:17px">طلب #'+o.no+'</b>'+
    '<div class="small muted">'+dstr(o.date)+' — '+esc(c?c.name:'عميل')+'</div></div><span class="badge '+statusClass(o.status)+'">'+o.status+'</span></div>'+
    '<div class="chips" style="margin-top:10px">'+STATUSES.map(function(s){
      return '<button class="chip '+(o.status===s?'on':'')+'" onclick="setStatus(\''+o.id+'\',\''+s+'\')">'+s+'</button>';
    }).join('')+'</div>';
  if(o.rxId&&rx(o.rxId))html+='<div style="margin-top:10px">'+rxTable(rx(o.rxId))+'</div>';
  html+='<div class="list" style="margin-top:10px">'+(o.items||[]).map(function(it){
    return '<div class="item"><div class="main"><b>'+esc(it.name)+'</b><div class="sub">'+esc(it.kind||'')+' · '+num(it.price)+' × '+(it.qty||1)+'</div></div><div class="side">'+money((+it.price||0)*(+it.qty||1))+'</div></div>';
  }).join('')+'</div>';
  html+='<div class="card" style="margin-top:10px"><div class="tline"><span>الإجمالي</span><b>'+money(orderTotal(o))+'</b></div>'+
    '<div class="tline"><span>المدفوع</span><b style="color:#1b7f3b">'+money(orderPaid(o))+'</b></div>'+
    '<div class="tline big"><span>المتبقي</span><span>'+money(orderDue(o))+'</span></div>'+
    '<div class="row wrap" style="margin-top:10px">'+
      '<button class="btn sm" onclick="openPay(\''+o.id+'\')">+ دفعة</button>'+
      '<button class="btn sm gray" onclick="printOrder(\''+o.id+'\')">طباعة</button>'+
      (c&&c.phone?'<a class="btn sm wa" href="'+waLink(c.phone,waMsg(o))+'" target="_blank" rel="noopener">'+WA_ICON+' واتساب</a>':'')+
      '<button class="btn sm gray" onclick="openOrderEdit(\''+o.id+'\')">تعديل</button>'+
      '<button class="btn sm danger" onclick="delOrder(\''+o.id+'\')">حذف</button>'+
    '</div></div>';
  if(o.notes)html+='<div class="card"><div class="small muted">ملاحظات</div><div class="small" style="margin-top:4px">'+esc(o.notes)+'</div></div>';
  if((o.payments||[]).length){
    html+='<div class="sect"><h3>الدفعات</h3></div><div class="list">'+o.payments.map(function(p){
      return '<div class="item"><div class="main"><b>'+money(p.amount)+'</b><div class="sub">'+dstr(p.date)+' · '+esc(p.method||'كاش')+(p.note?' · '+esc(p.note):'')+'</div></div><button class="xbtn" onclick="delPay(\''+o.id+'\',\''+p.id+'\')">✕</button></div>';
    }).join('')+'</div>';
  }
  if(o.dueDate)html+='<div class="card"><div class="small muted">ميعاد التسليم: <b>'+dstr(o.dueDate)+'</b></div></div>';
  return html;
}
function waMsg(o){
  var c=cust(o.custId);
  var nm=c?c.name:'';
  var s=ROOT.shop.name||'المحل';
  if(o.status==='جاهز')return 'أهلاً '+nm+'، نظارتك جاهزة للاستلام في '+s+'. مستنيينك. '+(ROOT.shop.phone||'');
  if(o.status==='تم التسليم')return 'شكراً '+nm+' — نورتنا. أي خدمة في النظارة تحت أمرك. '+s;
  return 'أهلاً '+nm+'، بنطمنك على طلبك #'+o.no+' في '+s+' — لسه شغالين عليه ونبلغك أول ما يخلص.';
}
function setStatus(id,st){
  var o=order(id);if(!o)return;
  o.status=st;
  if(st==='تم التسليم'&&!o.deliveredAt)o.deliveredAt=Date.now();
  save();render();
  if(st==='جاهز'){
    var c=cust(o.custId);
    if(c&&c.phone)setTimeout(function(){ask('تبعت واتساب للعميل يقول له النظارة جاهزة؟',function(){window.open(waLink(c.phone,waMsg(o)),'_blank')})},200);
  }
  toast('الطلب بقى: '+st,'ok');
}

/* ================= طلب جديد ================= */
var NO={custId:'',rxId:'',items:[]};
function newOrder(custId){
  NO={custId:custId||'',rxId:'',items:[]};
  view='neworder';q='';render();window.scrollTo(0,0);
}
function viewNewOrder(){
  var c=NO.custId?cust(NO.custId):null;
  var html='<div class="card"><div class="row" style="justify-content:space-between"><b>العميل</b>'+
    '<button class="btn sm gray" onclick="pickCust()">'+(c?'تغيير':'اختار عميل')+'</button></div>';
  if(c){
    html+='<div class="item" style="border:0;padding:8px 0"><div class="main"><b>'+esc(c.name)+'</b><div class="sub">'+esc(c.phone||'')+'</div></div></div>';
  }else{
    html+='<div class="small muted" style="margin-top:6px">اختار عميل موجود أو <a href="#" onclick="openCustForm();return false">أضف عميل جديد</a>.</div>';
  }
  html+='</div>';
  if(c){
    var rs=custRx(c.id);
    html+='<div class="card"><div class="row" style="justify-content:space-between"><b>قياس النظر</b>'+
      '<button class="btn sm gray" onclick="openRxForm(\''+c.id+'\')">+ قياس جديد</button></div>';
    if(rs.length){
      html+='<div class="chips" style="margin-top:8px"><button class="chip '+(NO.rxId===''?'on':'')+'" onclick="NO.rxId=\'\';render()">بدون</button>'+
        rs.map(function(r){return '<button class="chip '+(NO.rxId===r.id?'on':'')+'" onclick="NO.rxId=\''+r.id+'\';render()">'+dstr(r.date)+'</button>'}).join('')+'</div>';
      if(NO.rxId&&rx(NO.rxId))html+='<div style="margin-top:8px">'+rxTable(rx(NO.rxId))+'</div>';
    }else{
      html+='<div class="small muted" style="margin-top:6px">مفيش قياسات — تقدر تضيف قياس دلوقتي.</div>';
    }
    html+='</div>';
  }
  html+='<div class="card"><div class="row" style="justify-content:space-between"><b>الأصناف</b>'+
    '<div class="row"><button class="btn sm gray" onclick="pickProd()">+ من المخزن</button><button class="btn sm gray" onclick="addManual()">+ بند حر</button></div></div>';
  if(!NO.items.length){
    html+='<div class="small muted" style="margin-top:8px">ضيف الإطار والعدسة (أو أي بند) بالسعر.</div>';
  }else{
    html+='<div class="list" style="margin-top:8px">'+NO.items.map(function(it,i){
      return '<div class="item"><div class="main"><b>'+esc(it.name)+'</b><div class="sub">'+esc(it.kind||'')+' · '+num(it.price)+' × '+(it.qty||1)+'</div></div>'+
        '<div class="side">'+money((+it.price||0)*(+it.qty||1))+'</div><button class="xbtn" onclick="rmItem('+i+')">✕</button></div>';
    }).join('')+'</div>';
  }
  var sub=0;NO.items.forEach(function(i){sub+=(+i.price||0)*(+i.qty||1)});
  html+='<div class="tline" style="margin-top:10px"><span>مجموع الأصناف</span><b>'+money(sub)+'</b></div></div>';
  html+='<div class="card"><div class="grid2">'+
    '<div class="field"><label>خصم</label><input id="noDisc" inputmode="decimal" placeholder="0"></div>'+
    '<div class="field"><label>دفعة مقدمة</label><input id="noDep" inputmode="decimal" placeholder="0"></div></div>'+
    '<div class="grid2"><div class="field"><label>ميعاد التسليم</label><input type="date" id="noDue"></div>'+
    '<div class="field"><label>طريقة الدفع</label><select id="noMethod"><option>كاش</option><option>فودافون كاش</option><option>انستاباي</option><option>فيزا</option></select></div></div>'+
    '<div class="field"><label>ملاحظات</label><input id="noNotes" placeholder="نوع العدسة / الضمان"></div>'+
    '<button class="btn block" onclick="saveOrder()">حفظ الطلب</button></div>';
  return html;
}
function rmItem(i){NO.items.splice(i,1);render()}
function pickCust(){
  openModal('<h3>اختار عميل</h3><input id="pcQ" placeholder="دوّر بالاسم أو التليفون" oninput="pcFilter()" style="margin-bottom:10px">'+
    '<div id="pcList">'+pcListHtml('')+'</div>'+
    '<div class="actions"><button class="btn gray" onclick="openCustForm()">+ عميل جديد</button><button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
}
function pcListHtml(qq){
  var l=ROOT.customers.filter(function(c){
    if(!qq)return true;
    return (c.name||'').toLowerCase().indexOf(qq)>=0||String(c.phone||'').indexOf(qq)>=0;
  }).slice(0,40);
  if(!l.length)return '<div class="empty">مفيش نتايج</div>';
  return '<div class="list">'+l.map(function(c){
    return '<div class="item" onclick="chooseCust(\''+c.id+'\')"><div class="main"><b>'+esc(c.name)+'</b><div class="sub">'+esc(c.phone||'')+'</div></div><div class="side small muted">›</div></div>';
  }).join('')+'</div>';
}
function pcFilter(){var el=document.getElementById('pcList');if(el)el.innerHTML=pcListHtml(String(val('pcQ')).trim().toLowerCase())}
function chooseCust(id){NO.custId=id;NO.rxId='';closeModal();render()}
function pickProd(){
  openModal('<h3>من المخزن</h3><input id="ppQ" placeholder="دوّر بالاسم" oninput="ppFilter()" style="margin-bottom:10px">'+
    '<div id="ppList">'+ppListHtml('')+'</div>'+
    '<div class="actions"><button class="btn gray" onclick="addManual()">+ بند حر</button><button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
}
function ppListHtml(qq){
  var l=ROOT.products.filter(function(p){
    if(!qq)return true;
    return (p.name||'').toLowerCase().indexOf(qq)>=0||(p.brand||'').toLowerCase().indexOf(qq)>=0;
  }).slice(0,60);
  if(!l.length)return '<div class="empty">المخزن فاضي — ضيف أصناف من شاشة المخزن.</div>';
  return '<div class="list">'+l.map(function(p){
    return '<div class="item" onclick="chooseProd(\''+p.id+'\')"><div class="main"><b>'+esc(p.name)+'</b><div class="sub">'+esc(p.kind||'')+(p.brand?' · '+esc(p.brand):'')+' · المتاح '+(p.qty||0)+'</div></div><div class="side">'+money(p.price)+'</div></div>';
  }).join('')+'</div>';
}
function ppFilter(){var el=document.getElementById('ppList');if(el)el.innerHTML=ppListHtml(String(val('ppQ')).trim().toLowerCase())}
function chooseProd(id){
  var p=prod(id);if(!p)return;
  NO.items.push({prodId:p.id,kind:p.kind,name:p.name,price:+p.price||0,qty:1});
  closeModal();render();
}
function addManual(){
  openModal('<h3>بند حر</h3>'+
    '<div class="field"><label>الوصف</label><input id="amName" placeholder="عدسة بروجريسيف / تركيب"></div>'+
    '<div class="grid2"><div class="field"><label>السعر</label><input id="amPrice" inputmode="decimal" placeholder="0"></div>'+
    '<div class="field"><label>الكمية</label><input id="amQty" inputmode="numeric" value="1"></div></div>'+
    '<div class="actions"><button class="btn" onclick="saveManual()">أضف</button><button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
}
function saveManual(){
  var n=String(val('amName')).trim();
  if(!n){toast('اكتب الوصف','err');return}
  NO.items.push({kind:'بند',name:n,price:numv('amPrice'),qty:Math.max(1,Math.round(numv('amQty')||1))});
  closeModal();render();
}
function saveOrder(){
  if(!NO.custId){toast('اختار العميل الأول','err');return}
  if(!NO.items.length){toast('ضيف صنف واحد على الأقل','err');return}
  var disc=numv('noDisc'),dep=numv('noDep'),due=val('noDue'),notes=String(val('noNotes')).trim(),method=val('noMethod')||'كاش';
  var no=nextOrderNo();
  var o={id:uid(),no:no,date:Date.now(),custId:NO.custId,rxId:NO.rxId||'',items:NO.items.slice(),
    discount:disc,payments:[],status:'طلب',notes:notes,dueDate:due?new Date(due+'T12:00:00').getTime():0};
  if(dep>0)o.payments.push({id:uid(),amount:dep,date:Date.now(),method:method,note:'دفعة مقدمة'});
  ROOT.orders.push(o);
  NO.items.forEach(function(it){var p=it.prodId?prod(it.prodId):null;if(p)p.qty=Math.max(0,(+p.qty||0)-(+it.qty||1))});
  save();
  curOrder=o.id;view='order';render();
  toast('الطلب #'+no+' اتحفظ','ok');
  setTimeout(function(){ask('تحب تطبع إيصال الطلب؟',function(){printOrder(o.id)})},250);
}

/* ================= الدفعات والتعديل ================= */
function openPay(id){
  var o=order(id);if(!o)return;
  openModal('<h3>دفعة جديدة — طلب #'+o.no+'</h3>'+
    '<div class="small muted" style="margin-bottom:8px">المتبقي: <b>'+money(orderDue(o))+'</b></div>'+
    '<div class="field"><label>المبلغ</label><input id="pyAmt" inputmode="decimal" value="'+(orderDue(o)>0?orderDue(o):'')+'"></div>'+
    '<div class="grid2"><div class="field"><label>طريقة الدفع</label><select id="pyMethod"><option>كاش</option><option>فودافون كاش</option><option>انستاباي</option><option>فيزا</option></select></div>'+
    '<div class="field"><label>ملاحظة</label><input id="pyNote" placeholder="اختياري"></div></div>'+
    '<div class="actions"><button class="btn" onclick="savePay(\''+o.id+'\')">حفظ</button><button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
}
function savePay(id){
  var o=order(id);if(!o)return;
  var amt=numv('pyAmt');
  if(amt<=0){toast('اكتب مبلغ صح','err');return}
  o.payments=o.payments||[];
  o.payments.push({id:uid(),amount:amt,date:Date.now(),method:val('pyMethod')||'كاش',note:String(val('pyNote')).trim()});
  save();closeModal();render();toast('الدفعة اتسجلت','ok');
}
function delPay(id,pid){
  var o=order(id);if(!o)return;
  ask('نحذف الدفعة دي؟',function(){
    o.payments=(o.payments||[]).filter(function(p){return p.id!==pid});
    save();render();toast('الدفعة اتحذفت');
  });
}
function openOrderEdit(id){
  var o=order(id);if(!o)return;
  openModal('<h3>تعديل طلب #'+o.no+'</h3>'+
    '<div class="grid2"><div class="field"><label>خصم</label><input id="oeDisc" inputmode="decimal" value="'+(o.discount||0)+'"></div>'+
    '<div class="field"><label>ميعاد التسليم</label><input type="date" id="oeDue" value="'+(o.dueDate?new Date(o.dueDate).toISOString().slice(0,10):'')+'"></div></div>'+
    '<div class="field"><label>ملاحظات</label><input id="oeNotes" value="'+esc(o.notes||'')+'"></div>'+
    '<div class="actions"><button class="btn" onclick="saveOrderEdit(\''+o.id+'\')">حفظ</button><button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
}
function saveOrderEdit(id){
  var o=order(id);if(!o)return;
  o.discount=numv('oeDisc');
  var d=val('oeDue');o.dueDate=d?new Date(d+'T12:00:00').getTime():0;
  o.notes=String(val('oeNotes')).trim();
  save();closeModal();render();toast('اتحفظ','ok');
}
function delOrder(id){
  var o=order(id);if(!o)return;
  ask('نحذف الطلب #'+o.no+'؟ ده مش هيتعمله رجوع.',function(){
    (o.items||[]).forEach(function(it){var p=it.prodId?prod(it.prodId):null;if(p)p.qty=(+p.qty||0)+(+it.qty||1)});
    ROOT.orders=ROOT.orders.filter(function(x){return x.id!==id});
    save();view='orders';render();toast('الطلب اتحذف');
  });
}
function printOrder(id){
  var o=order(id);if(!o)return;
  var c=cust(o.custId),sh=ROOT.shop;
  var items=(o.items||[]).map(function(it){
    return '<tr><td>'+esc(it.name)+'</td><td>'+num(it.qty||1)+'</td><td>'+num(it.price)+'</td><td>'+num((+it.price||0)*(+it.qty||1))+'</td></tr>';
  }).join('');
  var html='<div class="rh"><b>'+esc(sh.name||'محل نظارات')+'</b><span>'+esc(sh.phone||'')+'<br>'+esc(sh.addr||'')+'</span></div>'+
    '<div style="text-align:center;font-size:12px;font-weight:700">إيصال طلب #'+o.no+' — '+dstr(o.date)+'</div>'+
    '<div style="font-size:12px;margin:6px 0">العميل: <b>'+esc(c?c.name:'')+'</b>'+(c&&c.phone?' — '+esc(c.phone):'')+'</div>'+
    (o.rxId&&rx(o.rxId)?'<div style="font-size:11px;margin-bottom:4px">القياس: '+esc(rxLine(rx(o.rxId).right))+' / '+esc(rxLine(rx(o.rxId).left))+'</div>':'')+
    '<table><thead><tr><th>الصنف</th><th>كمية</th><th>سعر</th><th>إجمالي</th></tr></thead><tbody>'+items+'</tbody>'+
    '<tfoot><tr><td colspan="3">الإجمالي</td><td>'+num(orderTotal(o))+'</td></tr>'+
    '<tr><td colspan="3">المدفوع</td><td>'+num(orderPaid(o))+'</td></tr>'+
    '<tr><td colspan="3">المتبقي</td><td>'+num(orderDue(o))+'</td></tr></tfoot></table>'+
    (o.dueDate?'<div style="font-size:11px;margin-top:4px">ميعاد التسليم: '+dstr(o.dueDate)+'</div>':'')+
    '<div class="foot">'+esc(sh.footer||'')+'<br>'+sign().replace(/<[^>]+>/g,'')+'</div>';
  var w=document.getElementById('receiptWrap');
  w.innerHTML='<div id="receipt" class="receipt">'+html+'</div>';
  w.style.display='block';
  setTimeout(function(){window.print();setTimeout(function(){w.style.display='none'},600)},200);
}

/* ================= المخزن ================= */
var stockKind='الكل';
function viewStock(){
  var list=ROOT.products.slice();
  if(stockKind!=='الكل')list=list.filter(function(p){return p.kind===stockKind});
  var qq=q.trim().toLowerCase();
  if(qq)list=list.filter(function(p){return (p.name||'').toLowerCase().indexOf(qq)>=0||(p.brand||'').toLowerCase().indexOf(qq)>=0});
  var value=0,out=0;
  ROOT.products.forEach(function(p){value+=(+p.cost||0)*(+p.qty||0);if((+p.qty||0)<=0)out++});
  var html='<div class="stats">'+
    '<div class="stat b"><div class="k">عدد الأصناف</div><div class="v">'+ROOT.products.length+'</div></div>'+
    '<div class="stat"><div class="k">قيمة المخزن (تكلفة)</div><div class="v">'+money(value)+'</div></div>'+
    '<div class="stat r"><div class="k">أصناف خلصت</div><div class="v">'+out+'</div></div></div>';
  html+='<div class="row" style="margin:10px 0 8px"><input id="sq" placeholder="دوّر بالاسم أو الماركة" value="'+esc(q)+'" oninput="q=this.value;fillStockList()" style="flex:1"><button class="btn" onclick="openProdForm()">+</button></div>';
  html+='<div class="chips" style="margin-bottom:10px">'+['الكل','إطار','عدسة','إكسسوار'].map(function(k){
    return '<button class="chip '+(stockKind===k?'on':'')+'" onclick="stockKind=\''+k+'\';render()">'+k+'</button>';
  }).join('')+'</div>';
  html+='<div id="slist">'+stockListHtml()+'</div>';
  return html;
}
function stockListHtml(){
  var list=ROOT.products.slice();
  if(stockKind!=='الكل')list=list.filter(function(p){return p.kind===stockKind});
  var qq=q.trim().toLowerCase();
  if(qq)list=list.filter(function(p){return (p.name||'').toLowerCase().indexOf(qq)>=0||(p.brand||'').toLowerCase().indexOf(qq)>=0});
  if(!list.length)return '<div class="list"><div class="empty">مفيش أصناف.<br><br><button class="btn" onclick="openProdForm()">+ أضف إطار أو عدسة</button></div></div>';
  return '<div class="list">'+list.map(function(p){
    var low=(+p.qty||0)<=1;
    return '<div class="item" onclick="openProdForm(\''+p.id+'\')"><div class="main"><b>'+esc(p.name)+'</b><div class="sub">'+esc(p.kind||'')+(p.brand?' · '+esc(p.brand):'')+' · المتاح '+(+p.qty||0)+(low?' ⚠':'')+'</div></div><div class="side">'+money(p.price)+'</div></div>';
  }).join('')+'</div>';
}
function fillStockList(){var el=document.getElementById('slist');if(el)el.innerHTML=stockListHtml()}
function openProdForm(id){
  var p=id?prod(id):null;
  openModal('<h3>'+(p?'تعديل صنف':'صنف جديد')+'</h3>'+
    '<div class="grid2"><div class="field"><label>النوع</label><select id="pfKind">'+['إطار','عدسة','إكسسوار'].map(function(k){return '<option '+(p&&p.kind===k?'selected':'')+'>'+k+'</option>'}).join('')+'</select></div>'+
    '<div class="field"><label>الماركة</label><input id="pfBrand" value="'+esc(p?p.brand:'')+'" placeholder="Ray-Ban"></div></div>'+
    '<div class="field"><label>الاسم / الوصف</label><input id="pfName" value="'+esc(p?p.name:'')+'" placeholder="إطار معدني أسود"></div>'+
    '<div class="grid2"><div class="field"><label>سعر الشراء</label><input id="pfCost" inputmode="decimal" value="'+(p?p.cost:'')+'"></div>'+
    '<div class="field"><label>سعر البيع</label><input id="pfPrice" inputmode="decimal" value="'+(p?p.price:'')+'"></div></div>'+
    '<div class="grid2"><div class="field"><label>الكمية المتاحة</label><input id="pfQty" inputmode="numeric" value="'+(p?p.qty:0)+'"></div>'+
    '<div class="field"><label>كود / باركود</label><input id="pfBar" value="'+esc(p?p.barcode:'')+'"></div></div>'+
    '<div class="actions"><button class="btn" onclick="saveProd('+(p?'\''+p.id+'\'':'null')+')">حفظ</button>'+
    (p?'<button class="btn danger" onclick="delProd(\''+p.id+'\')">حذف</button>':'')+
    '<button class="btn gray" onclick="closeModal()">إلغاء</button></div>');
  setTimeout(function(){var el=document.getElementById('pfName');if(el)el.focus()},80);
}
function saveProd(id){
  var n=String(val('pfName')).trim();
  if(!n){toast('اكتب اسم الصنف','err');return}
  var o={kind:val('pfKind')||'إطار',brand:String(val('pfBrand')).trim(),name:n,
    cost:numv('pfCost'),price:numv('pfPrice'),qty:Math.max(0,Math.round(numv('pfQty'))),barcode:String(val('pfBar')).trim()};
  var p=id?prod(id):null;
  if(p){Object.assign(p,o)}else{o.id=uid();o.created=Date.now();ROOT.products.push(o)}
  save();closeModal();render();toast('اتحفظ','ok');
}
function delProd(id){
  ask('نحذف الصنف من المخزن؟',function(){
    ROOT.products=ROOT.products.filter(function(p){return p.id!==id});
    save();closeModal();render();toast('اتحذف');
  });
}

/* ================= التقارير ================= */
function periodRange(p){
  var now=Date.now();
  if(p==='today')return [dayStart(now),now+1];
  if(p==='week')return [weekStart(now),now+1];
  if(p==='month')return [monthStart(now),now+1];
  return [0,now+1];
}
function viewReports(){
  var r=periodRange(repPeriod),from=r[0],to=r[1];
  var os=ordersIn(from,to);
  var sold=soldIn(from,to),cash=paidIn(from,to);
  var html='<div class="chips" style="margin-bottom:10px">'+[['today','النهاردة'],['week','آخر ٧ أيام'],['month','الشهر'],['all','الكل']].map(function(p){
    return '<button class="chip '+(repPeriod===p[0]?'on':'')+'" onclick="repPeriod=\''+p[0]+'\';render()">'+p[1]+'</button>';
  }).join('')+'</div>';
  html+='<div class="stats">'+
    '<div class="stat b"><div class="k">عدد الطلبات</div><div class="v">'+os.length+'</div></div>'+
    '<div class="stat"><div class="k">إجمالي المبيعات</div><div class="v">'+money(sold)+'</div></div>'+
    '<div class="stat g"><div class="k">المحصّل</div><div class="v">'+money(cash)+'</div></div>'+
    '<div class="stat r"><div class="k">متبقي (كل الفترات)</div><div class="v">'+money(totalDue())+'</div></div></div>';
  html+='<div class="card" style="margin-top:10px"><h3 style="margin-bottom:8px">الطلبات حسب الحالة</h3><div class="row wrap">'+
    STATUSES.map(function(s){return '<span class="badge '+statusClass(s)+'">'+s+': '+countBy(s)+'</span>'}).join(' ')+'</div></div>';
  var agg={};
  os.forEach(function(o){(o.items||[]).forEach(function(it){agg[it.name]=(agg[it.name]||0)+(+it.price||0)*(+it.qty||1)})});
  var top=Object.keys(agg).map(function(k){return [k,agg[k]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,6);
  html+='<div class="sect"><h3>الأكثر مبيعاً</h3></div>';
  if(!top.length)html+='<div class="list"><div class="empty">مفيش مبيعات في الفترة دي.</div></div>';
  else html+='<div class="list">'+top.map(function(t){
    return '<div class="item"><div class="main"><b>'+esc(t[0])+'</b></div><div class="side">'+money(t[1])+'</div></div>';
  }).join('')+'</div>';
  var due=ROOT.orders.filter(function(o){return o.status!=='ملغي'&&orderDue(o)>0}).sort(function(a,b){return orderDue(b)-orderDue(a)});
  html+='<div class="sect"><h3>متبقي على العملاء</h3><span class="muted">'+due.length+'</span></div>';
  if(!due.length)html+='<div class="list"><div class="empty">مفيش متبقي — تمام 👌</div></div>';
  else html+='<div class="list">'+due.slice(0,20).map(function(o){
    var c=cust(o.custId);
    return '<div class="item" onclick="openOrder(\''+o.id+'\')"><div class="main"><b>'+esc(c?c.name:'عميل')+'</b><div class="sub">#'+o.no+' · '+dstr(o.date)+'</div></div><div class="side" style="color:#c62828">'+money(orderDue(o))+'</div></div>';
  }).join('')+'</div>';
  html+='<div class="card" style="margin-top:10px"><button class="btn gray block" onclick="exportCsv()">تصدير الطلبات (Excel / CSV)</button></div>';
  return html;
}
function exportCsv(){
  var rows=[['رقم الطلب','التاريخ','العميل','التليفون','الإجمالي','المدفوع','المتبقي','الحالة','الأصناف']];
  ROOT.orders.slice().sort(function(a,b){return a.date-b.date}).forEach(function(o){
    var c=cust(o.custId);
    rows.push([o.no,dstr(o.date),(c&&c.name)||'',(c&&c.phone)||'',orderTotal(o),orderPaid(o),orderDue(o),o.status,(o.items||[]).map(function(i){return i.name+'×'+(i.qty||1)}).join(' + ')]);
  });
  var csv='\ufeff'+rows.map(function(r){return r.map(function(x){return '"'+String(x).replace(/"/g,'""')+'"'}).join(',')}).join('\r\n');
  dlFile(csv,'orders-'+new Date().toISOString().slice(0,10)+'.csv','text/csv;charset=utf-8');
}
function dlFile(text,name,mime){
  var blob=new Blob([text],{type:mime||'application/json'});
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1500);
}
function downloadBackup(){
  ROOT.lastBackup=Date.now();saveRoot();
  dlFile(JSON.stringify({app:'optics',v:1,at:Date.now(),data:syncData()},null,1),'نسخة-محل-النظارات-'+new Date().toISOString().slice(0,10)+'.json','application/json');
  render();toast('النسخة اتنزلت','ok');
}
function restoreFromFile(inp){
  var f=inp.files&&inp.files[0];if(!f)return;
  var rd=new FileReader();
  rd.onload=function(){
    try{
      var j=JSON.parse(rd.result);
      var d=j.data||j;
      if(!d||(!d.customers&&!d.orders&&!d.products))throw new Error('bad');
      ask('هنستبدل بيانات الجهاز بالنسخة دي ('+syncCount(d)+' سجل). نكمل؟',function(){
        var lic=ROOT.lic,fp=ROOT.fp,trial=ROOT.trialStart;
        ROOT=normRoot(d);ROOT.lic=lic;ROOT.fp=fp;ROOT.trialStart=trial||ROOT.trialStart;
        save();render();toast('البيانات رجعت','ok');
      });
    }catch(e){toast('الملف مش نسخة صحيحة','err')}
  };
  rd.readAsText(f);
}

/* ================= الإعدادات ================= */
function viewSettings(){
  var s=licInfo();
  var html='<div class="card"><h3 style="margin-bottom:10px">بيانات المحل</h3>'+
    '<div class="field"><label>اسم المحل</label><input id="stName" value="'+esc(ROOT.shop.name||'')+'"></div>'+
    '<div class="grid2"><div class="field"><label>التليفون</label><input id="stPhone" value="'+esc(ROOT.shop.phone||'')+'" inputmode="tel"></div>'+
    '<div class="field"><label>العملة</label><input id="stCur" value="'+esc(ROOT.shop.currency||'ج.م')+'"></div></div>'+
    '<div class="field"><label>العنوان</label><input id="stAddr" value="'+esc(ROOT.shop.addr||'')+'"></div>'+
    '<div class="field"><label>سطر أسفل الفاتورة</label><input id="stFoot" value="'+esc(ROOT.shop.footer||'')+'" placeholder="الضمان سنة على العدسات"></div>'+
    '<button class="btn block" onclick="saveShop()">حفظ البيانات</button></div>';
  html+='<div class="card"><h3 style="margin-bottom:10px">الترخيص</h3>';
  if(s.mode==='lic'){
    var expTxt=s.perp?'دائم':dstr(s.exp);
    if(s.expired)html+='<div class="row wrap" style="justify-content:space-between"><b>'+(s.revoked?'الكود اتلغى':'انتهت الصلاحية')+'</b><span class="badge out">البيع موقوف</span></div>'+licHelp();
    else html+='<div class="row wrap" style="justify-content:space-between"><b>النسخة مفعّلة</b><span class="badge '+(s.warn?'low':'ok')+'">'+(s.perp?'دائمة':(s.warn?'فاضل '+s.days+' يوم':'مفعّلة'))+'</span></div>'+
      '<div class="small muted" style="margin-top:6px">'+(s.perp?'نسخة دائمة بدون تاريخ انتهاء':'مفعّلة لحد '+expTxt+' — سنة من يوم التفعيل')+' — كود: <b>'+esc((s.lic&&s.lic.code)||'')+'</b></div>';
  }else if(s.expired){
    html+='<div class="row wrap" style="justify-content:space-between"><b>انتهت التجربة</b><span class="badge out">البيع موقوف</span></div>'+licHelp();
  }else{
    html+='<div class="row wrap" style="justify-content:space-between"><b>نسخة تجربة</b><span class="badge low">فاضل '+s.days+' يوم</span></div>'+
      '<div class="small muted" style="margin-top:6px">التجربة 7 أيام من أول تشغيل، وبعدها البيع والطباعة بيقفوا لحد التفعيل — والبيانات بتفضل زي ما هي.</div>'+licHelp();
  }
  html+='</div>';
  html+=syncCard();
  html+='<div class="card"><h3 style="margin-bottom:10px">نسخة احتياطية على الجهاز</h3>'+
    '<div class="small muted" style="margin-bottom:10px">نزّل ملف فيه كل بياناتك، وتحتفظ بيه عندك. تقدر ترجّعه في أي وقت.</div>'+
    '<div class="row wrap"><button class="btn sm" onclick="downloadBackup()">نزّل نسخة</button>'+
    '<label class="btn sm gray" style="margin:0">استرجاع من ملف<input type="file" accept=".json,application/json" onchange="restoreFromFile(this)" style="display:none"></label>'+
    '<button class="btn sm gray" onclick="openRestore()">استرجاع من السيرفر</button></div>'+
    (ROOT.lastBackup?'<div class="small muted" style="margin-top:8px">آخر نسخة: '+dstr(ROOT.lastBackup)+'</div>':'')+'</div>';
  html+='<div class="card"><h3 style="margin-bottom:8px">تثبيت البرنامج على الموبايل</h3>'+
    '<div class="small muted" style="margin-bottom:10px">ثبّت البرنامج على شاشة الموبايل واشتغل عليه زي أي تطبيق، ويفتح من غير نت بعد أول مرة.</div>'+
    '<button class="btn sm" onclick="installApp()">ثبّت على الشاشة</button></div>';
  html+='<div class="card"><div class="small muted" style="line-height:1.9">برنامج محل النظارات — نسخة 1.0<br>'+sign()+'<br>البيانات محفوظة على الجهاز وعلى السيرفر بكود التفعيل.</div></div>';
  return html;
}
function saveShop(){
  ROOT.shop={name:String(val('stName')).trim()||ROOT.shop.name,phone:String(val('stPhone')).trim(),
    addr:String(val('stAddr')).trim(),footer:String(val('stFoot')).trim(),currency:String(val('stCur')).trim()||'ج.م'};
  save();render();toast('بيانات المحل اتحفظت','ok');
}
var deferPrompt=null;
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferPrompt=e});
function installApp(){
  if(deferPrompt){deferPrompt.prompt();deferPrompt=null;return}
  toast('من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية»','ok');
}

/* ================= التشغيل ================= */
document.addEventListener('DOMContentLoaded',function(){
  render();
  setTimeout(function(){try{licBoot()}catch(e){}},400);
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){
      navigator.serviceWorker.register('sw.js').catch(function(){});
    });
  }
});
