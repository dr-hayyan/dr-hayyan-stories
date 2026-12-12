var QS_BASE=(function(){var s=document.querySelector('script[src$="assets/app.js"]');var u=s?new URL('..',s.src):new URL('./',location.href);return u.pathname})();
(function(){
  var root=document.documentElement;
  var LS=window.localStorage;
  function get(k,d){try{return LS.getItem(k)||d}catch(e){return d}}
  function set(k,v){try{LS.setItem(k,v)}catch(e){}}
  // theme
  var theme=get('qs-theme','light');
  try{var qp=new URLSearchParams(location.search).get('theme'); if(qp==='dark'||qp==='light'){theme=qp; set('qs-theme',qp)}}catch(e){}
  if(!LS.getItem('qs-theme') && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) theme='dark';
  root.setAttribute('data-theme',theme);
  function applyTheme(t){
    theme=t; root.setAttribute('data-theme',t); set('qs-theme',t);
    document.querySelectorAll('[data-theme-label]').forEach(function(el){el.textContent = t==='dark'?'مظلم':'فاتح'});
    var m=document.querySelector('meta[name=theme-color]'); if(m) m.setAttribute('content', t==='dark'?'#08111F':'#0B3A6C');
    document.querySelectorAll('[data-theme-switch]').forEach(function(el){el.classList.toggle('on', t==='dark')});
  }
  // font size
  var sizes=[1.15,1.30,1.48,1.68];
  var fs=parseFloat(get('qs-fs','1.30'));
  function applyFs(v){
    fs=Math.min(1.68,Math.max(1.15,parseFloat(v.toFixed(2)))); set('qs-fs',fs);
    root.style.setProperty('--reading-size', fs+'rem');
    document.querySelectorAll('[data-fs-label]').forEach(function(el){el.textContent=Math.round(fs*100)+'%'});
  }
  window.QS={
    get theme(){return theme},
    setTheme:applyTheme,
    toggleTheme:function(){applyTheme(theme==='dark'?'light':'dark')},
    get fs(){return fs},
    setFs:applyFs,
    bigger:function(){applyFs(fs+0.12)},
    smaller:function(){applyFs(fs-0.12)},
    reset:function(){applyFs(1.30)},
    clearCache:function(){
      if('caches' in window){caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}).then(function(){alert('تم تفريغ الذاكرة المؤقتة. سيُعاد تحميل المحتوى عند الحاجة.')})}
    }
  };
  applyFs(fs); applyTheme(theme);
  // settings modal
  document.addEventListener('click',function(e){
    var open=e.target.closest('[data-open-settings]');
    if(open){e.preventDefault(); var m=document.getElementById('settings'); if(m){m.classList.add('open'); document.body.style.overflow='hidden'} return}
    if(e.target.closest('[data-close-settings]')||e.target.classList.contains('modal-bg')){
      var mm=document.getElementById('settings'); if(mm){mm.classList.remove('open'); document.body.style.overflow=''}
      return}
    var th=e.target.closest('[data-theme-switch]');
    if(th){QS.toggleTheme(); return}
    var tb=e.target.closest('[data-theme-set]');
    if(tb){QS.setTheme(tb.getAttribute('data-theme-set')); return}
    var bi=e.target.closest('[data-fs-bigger]'); if(bi){QS.bigger(); return}
    var sm=e.target.closest('[data-fs-smaller]'); if(sm){QS.smaller(); return}
    var rs=e.target.closest('[data-fs-reset]'); if(rs){QS.reset(); return}
    var cc=e.target.closest('[data-clear-cache]'); if(cc){QS.clearCache(); return}
    var ins=e.target.closest('[data-install]');
    if(ins){e.preventDefault(); if(window.__deferredPrompt){window.__deferredPrompt.prompt(); window.__deferredPrompt.userChoice.then(function(){window.__deferredPrompt=null; updateInstall()})} else {alert('لتثبيت الموقع: افتح قائمة المتصفح ثم اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».')} return}
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){var m=document.getElementById('settings'); if(m&&m.classList.contains('open')){m.classList.remove('open'); document.body.style.overflow=''}}
  });
  // PWA install
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault(); window.__deferredPrompt=e; updateInstall()});
  function updateInstall(){
    document.querySelectorAll('[data-install-state]').forEach(function(el){
      el.textContent = window.__deferredPrompt ? 'متاح الآن' : (window.matchMedia('(display-mode: standalone)').matches ? 'مثبَّت' : 'من قائمة المتصفح');
    });
  }
  updateInstall();
  // service worker
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){navigator.serviceWorker.register(QS_BASE+'sw.js').catch(function(){})});
  }
  // header search jump
  document.querySelectorAll('[data-search-form]').forEach(function(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var q=(f.querySelector('input')||{}).value||'';
      location.href=QS_BASE+'search.html?q='+encodeURIComponent(q.trim());
    });
  });
})();
/* ---- offline bundle ---- */
(function(){
  var BUNDLE='qs-bundle-v1', FILES=[QS_BASE+'content.json',QS_BASE+'search-index.json'];
  function fmt(n){return n>1048576? (n/1048576).toFixed(1)+' م.ب' : Math.max(1,Math.round(n/1024))+' ك.ب'}
  function setState(txt){document.querySelectorAll('#bundleState').forEach(function(e){e.textContent=txt})}
  function setStorage(txt){document.querySelectorAll('#storageState').forEach(function(e){e.textContent=txt})}
  async function check(){
    if(!('caches' in window)){setState('المتصفح لا يدعم الحفظ دون إنترنت');return}
    var c=await caches.open(BUNDLE); var keys=await c.keys(); var size=0, have=0;
    for(var i=0;i<keys.length;i++){var r=await c.match(keys[i]); if(r){have++; var b=await r.clone().blob(); size+=b.size}}
    if(have>=FILES.length){setState('جاهزة — كل النصوص والبحث متاحة دون إنترنت ('+fmt(size)+')')}
    else if(have>0){setState('ناقصة — أعد التنزيل')}
    else{setState('لم تُنزَّل الحزمة بعد')}
    if(navigator.storage && navigator.storage.estimate){
      var est=await navigator.storage.estimate();
      setStorage('المستخدم: '+fmt(est.usage||0)+' من '+fmt(est.quota||0));
    } else setStorage(fmt(size)+' محفوظة');
  }
  async function download(){
    var btn=document.getElementById('dlBundle'); if(btn){btn.disabled=true; btn.textContent='جارٍ التنزيل…'}
    try{
      var c=await caches.open(BUNDLE); var total=0;
      for(var i=0;i<FILES.length;i++){
        var res=await fetch(FILES[i]+'?v='+Date.now(),{cache:'no-store'});
        if(!res.ok) throw new Error('HTTP '+res.status);
        var buf=await res.arrayBuffer();
        await c.put(FILES[i], new Response(buf,{headers:{'content-type':'application/json'}}));
        total+=buf.byteLength;
        setState('جارٍ التنزيل… '+fmt(total));
      }
      setState('جاهزة — كل النصوص والبحث متاحة دون إنترنت ('+fmt(total)+')');
      if(btn){btn.textContent='إعادة التنزيل'; btn.disabled=false}
      await check();
    }catch(err){
      setState('فشل التنزيل: '+(err&&err.message?err.message:'تحقّق من الاتصال')+' — أعد المحاولة');
      if(btn){btn.textContent='إعادة المحاولة'; btn.disabled=false}
    }
  }
  async function clearBundle(){
    if(!('caches' in window)) return;
    await caches.delete(BUNDLE); setState('لم تُنزَّل الحزمة بعد'); await check();
  }
  document.addEventListener('click',function(e){
    if(e.target.closest('#dlBundle')){e.preventDefault(); download()}
    if(e.target.closest('[data-clear-cache]')){clearBundle()}
  });
  window.addEventListener('load',check);
})();
