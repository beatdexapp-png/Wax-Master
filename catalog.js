/* WaxDrop : catalogue Spotify (Supabase). Ajouté au jeu au lancement, mis à jour en arrière-plan.
   Les identifiants et raretés des sons viennent du serveur, qui s'en sert aussi pour les tirages. */
(function(){
  var URL='https://ptoncebyqakclxqnmlzk.supabase.co',KEY='sb_publishable_6-9wecVefsCjpqMPnh9Afg_-x-PIjhv',CK='td-catalog-v2';
  window.CATIMG={a:{},b:{},s:{}};window.CATV=null;
  try{localStorage.removeItem('td-catalog-v1')}catch(e){}
  var NA=/[^\x00-\x7f]/;function key(s){return (NA.test(s)?s.normalize('NFD').replace(/[̀-ͯ]/g,''):s).toLowerCase().replace(/[^a-z0-9]/g,'')}
  var G={'rap-fr':'FR','rap-us':'US','rap-uk':'UK','global':'Monde'};
  function merge(dump){
    if(!dump||!Array.isArray(dump.a)||typeof RAW==='undefined')return;
    var have={};RAW.forEach(function(A){have[key(A.n)]=A});
    dump.a.forEach(function(x){
      if(!x||!x.n)return;
      if(x.i)CATIMG.a[x.n]=x.i;
      var kx=key(x.n);if(x.st&&have[kx])have[kx].st=x.st;
      (x.al||[]).forEach(function(b){if(b.c)CATIMG.b[x.n+'|'+b.t]=b.c});
      if(x.base)return;
      (x.sg||[]).forEach(function(s){if(s[6])CATIMG.s[x.n+'|'+s[0]]=s[6]});
      var al=(x.al||[]).filter(function(b){return b.tr&&b.tr.length}).map(function(b){return{k:b.k,t:b.t,y:+b.y||2020,b:40,tr:b.tr}});
      var sg=(x.sg||[]).map(function(s){return[s[0],s[1],+s[2]||2020,null,s[4],s[5]]});
      if(!al.length&&!sg.length)return;
      if(have[kx]){
        /* artiste déjà dans le jeu de base : on ajoute ses autres albums et singles, sans doublons */
        var R0=have[kx];
        var tk={},ak={};(R0.al||[]).forEach(function(b){ak[key(b.t)]=b;(b.tr||[]).forEach(function(t){tk[key(typeof t==='string'?t:t[0])]=1})});(R0.sg||[]).forEach(function(t){tk[key(t[0])]=1});
        al.forEach(function(b){b.tr=b.tr.filter(function(t){if(tk[key(t[0])])return false;tk[key(t[0])]=1;return true});if(!b.tr.length)return;var same=ak[key(b.t)];if(same){same.tr=(same.tr||[]).concat(b.tr)}else{R0.al=R0.al||[];R0.al.push(b)}});
        sg.forEach(function(t){if(tk[key(t[0])])return;tk[key(t[0])]=1;R0.sg=R0.sg||[];R0.sg.push(t)});
        return}
      RAW.push({n:x.n,k:x.k,g:G[x.s]||'Monde',st:x.st||null,al:al,sg:sg});have[kx]=RAW[RAW.length-1];
    });
    window.CATV=dump.v||null;window.CATOK=true;
  }
  /* Le catalogue (plusieurs Mo) est rangé dans IndexedDB, sans la limite d'environ 5 Mo du stockage local de Safari.
     Le reste de l'app ne démarre qu'une fois le catalogue chargé, pour que tous les artistes soient là dès l'ouverture. */
  var REST=['/app.js','/vendor/supabase.js','/vitrine.js','/cloud.js','/eco.js','/social.js','/vendor/motion.js','/fx.js','/share.js','/stats.js','/preview.js','/polish.js','/events.js','/labels.js','/joueur.js','/accueil.js','/classeur.js','/revenir.js','/hub.js','/lot4.js','/lot5.js','/sobre.js','/lot6.js','/retouches.js','/retouches2.js','/archives.js'];
  var started=false;
  /* écran de chargement (index.html) : chaque script chargé fait avancer le disque */
  var L=window.WDL,nJS=0;function js(){nJS++;if(L)L.set('js',nJS/REST.length)}
  function boot(){if(started)return;started=true;if(L){L.set('cat',1);L.say('Préparation du jeu')}
    REST.forEach(function(src){var el=document.createElement('script');el.src=src;el.async=false;el.onload=el.onerror=js;document.body.appendChild(el)});
    setTimeout(refresh,4000)}
  function db(){return new Promise(function(ok,ko){if(!window.indexedDB)return ko(new Error('idb'));var r=indexedDB.open('waxdrop',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('kv')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){ko(r.error)}})}
  function idbGet(k){return db().then(function(d){return new Promise(function(ok,ko){var q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=function(){ok(q.result||null)};q.onerror=function(){ko(q.error)}})})}
  function idbSet(k,v){return db().then(function(d){return new Promise(function(ok,ko){var t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=function(){ok()};t.onerror=function(){ko(t.error)}})})}
  /* catalogue servi en fichier statique (CDN), la base n'est appelée qu'en secours */
  /* on redemande toujours au serveur, mais sous condition (ETag) : s'il n'a pas changé, réponse vide « 304 » au lieu de 2,9 Mo */
  /* lecture en flux au premier lancement : la vraie part téléchargée fait tourner le disque.
     Taille totale : Content-Length si le fichier arrive non compressé, sinon la taille notée au dernier chargement (ou celle du fichier au 08/11/2026). */
  function body(r,live){if(!live||!L||!r.body||!r.body.getReader||typeof TextDecoder==='undefined')return r.text();
    var tot=0;try{tot=r.headers.get('content-encoding')?0:+r.headers.get('content-length')||0}catch(e){}
    if(!tot){try{tot=+localStorage.getItem('wd-catlen')||0}catch(e){}}if(!tot)tot=6900000;
    var rd=r.body.getReader(),dec=new TextDecoder(),parts=[],n=0;
    return (function pump(){return rd.read().then(function(x){if(x.done){parts.push(dec.decode());var t=parts.join('');try{localStorage.setItem('wd-catlen',String(n))}catch(e){}return t}
      n+=x.value.length;parts.push(dec.decode(x.value,{stream:true}));L.set('cat',Math.min(.97,n/tot));return pump()})})()}
  function stat(live){return fetch('/catalog.json',{cache:'no-cache'}).then(function(r){return r.ok?body(r,live):null}).then(function(t){return t&&t.length>1000&&t[0]==='{'?t:null}).catch(function(){return null})}
  function get(){return stat(1).then(function(t){return t||rpc()})}
  function rpc(){return fetch(URL+'/rest/v1/rpc/catalog_dump2',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:'{}'}).then(function(r){return r.ok?r.text():null}).catch(function(){return null})}
  /* réécrit IndexedDB seulement si le catalogue a changé */
  function refresh(){stat().then(function(t){if(!t)return;idbGet(CK).then(function(o){if(o!==t)return idbSet(CK,t)}).catch(function(){idbSet(CK,t).catch(function(){})})})}
  function use(t){if(!t||started)return;try{merge(JSON.parse(t))}catch(e){}}
  /* ancienne version : catalogue dans localStorage, on le déplace */
  var old=null;try{old=localStorage.getItem(CK)}catch(e){}
  if(old){use(old);boot();idbSet(CK,old).then(function(){try{localStorage.removeItem(CK)}catch(e){}}).catch(function(){});return}
  var guard=setTimeout(boot,2500);
  idbGet(CK).then(function(t){
    if(t){use(t);clearTimeout(guard);boot();return}
    /* premier lancement : on attend le catalogue au plus 4 s */
    clearTimeout(guard);var g2=setTimeout(boot,4000);
    get().then(function(t2){if(t2){use(t2);idbSet(CK,t2).catch(function(){})}clearTimeout(g2);boot()});
  }).catch(function(){clearTimeout(guard);boot()});
})();
