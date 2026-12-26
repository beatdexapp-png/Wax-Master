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
      if(x.p)(CATIMG.p=CATIMG.p||{})[x.n]=x.p;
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
  /* 26/12 : visiteur sans compte = petite sélection (catalog-lite.json) pour voir l'accueil et essayer un drop tout de suite.
     Le vrai catalogue se télécharge pendant ce temps ; à la connexion, cloud.js recharge la page avec le catalogue complet déjà rangé.
     Seulement si le stockage local marche (sinon la connexion ne survivrait pas au rechargement) et hors retour Google/Discord ou lien reçu par e-mail. */
  var LITE=window.WDLITE=(function(){try{localStorage.setItem('wd-t','1');localStorage.removeItem('wd-t');
    return !localStorage.getItem('sb-ptoncebyqakclxqnmlzk-auth-token')&&!/access_token|refresh_token|[?&#](code|type|error)=/.test(location.search+location.hash)}catch(e){return false}})();
  var REST=['/app.js','/vendor/supabase.js','/vitrine.js','/cloud.js','/eco.js','/social.js','/vendor/motion.js','/fx.js','/vinyle3d.js','/rare.js','/share.js','/stats.js','/preview.js','/polish.js','/events.js','/labels.js','/joueur.js','/accueil.js','/classeur.js','/revenir.js','/hub.js','/lot4.js','/lot5.js','/sobre.js','/lot6.js','/retouches.js','/retouches2.js','/archives.js','/mouv.js'];
  var started=false;
  /* écran de chargement (index.html) : chaque script chargé fait avancer le disque */
  var L=window.WDL,nJS=0;function js(){nJS++;if(L)L.set('js',nJS/REST.length)}
  function boot(){if(started)return;started=true;if(L){L.set('cat',1);L.say('Préparation du jeu')}
    REST.forEach(function(src){var el=document.createElement('script');el.src=src;el.async=false;el.onload=el.onerror=js;document.body.appendChild(el)});
    if(!LITE)setTimeout(refresh,4000)}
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
  /*DEC*/function dec(t){var A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',M={},H='0123456789abcdef',i;for(i=0;i<64;i++)M[A[i]]=i;
    return t.replace(/([\x01\x02])(.{22})/g,function(_,k,b){var h='',j=0,x,y;
      for(;j<20;j+=2){x=M[b[j]];y=M[b[j+1]];h+=H[x>>2]+H[(x&3)<<2|y>>4]+H[y&15]}x=M[b[20]];y=M[b[21]];h+=H[x>>2]+H[(x&3)<<2|y>>4];
      return k==='\x02'?h:h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)})}/*FIN*/
  /* version courte d'abord (un quart plus légère), l'ancien fichier en secours */
  function stat(live){return fetch('/catalog-c.txt',{cache:'no-cache'}).then(function(r){return r.ok?body(r,live):null}).then(function(t){t=t&&t.length>1000&&t[0]==='{'?dec(t):null;if(t)JSON.parse(t);return t}).catch(function(){return null}).then(function(t){return t||stat0(live)})}
  function stat0(live){return fetch('/catalog.json',{cache:'no-cache'}).then(function(r){return r.ok?body(r,live):null}).then(function(t){return t&&t.length>1000&&t[0]==='{'?t:null}).catch(function(){return null})}
  function get(){return stat(1).then(function(t){return t||rpc()})}
  function rpc(){return fetch(URL+'/rest/v1/rpc/catalog_dump2',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:'{}'}).then(function(r){return r.ok?r.text():null}).catch(function(){return null})}
  /* réécrit IndexedDB seulement si le catalogue a changé */
  /* 26/12 : on compare d'abord l'empreinte (quelques octets) ; le catalogue n'est repris que s'il a changé */
  var HK='wd-cath';
  function ver(){return fetch('/catalog-v.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(j){return j&&j.h||null}).catch(function(){return null})}
  function mark(h){try{if(h)localStorage.setItem(HK,h)}catch(e){}}
  function refresh(){ver().then(function(h){var k=null;try{k=localStorage.getItem(HK)}catch(e){}if(h&&h===k)return;
    return stat().then(function(t){if(!t)return;return idbGet(CK).then(function(o){if(o!==t)return idbSet(CK,t)},function(){return idbSet(CK,t)}).then(function(){mark(h)})})}).catch(function(){})}
  /* visiteur : le catalogue complet est rangé en arrière-plan. Renvoie toujours une promesse qui se termine. */
  var fullP=null;window.CATFULL=function(){return fullP||(fullP=idbGet(CK).catch(function(){return null}).then(function(o){if(o)return;
    return ver().then(function(h){return stat().then(function(t){if(t)return idbSet(CK,t).then(function(){mark(h)})})})}).catch(function(){}))};
  function use(t){if(!t||started)return;try{merge(JSON.parse(t))}catch(e){}}
  if(LITE){var gl=setTimeout(boot,3000);
    fetch('/catalog-lite.json').then(function(r){return r.ok?r.json():null}).then(function(j){if(j&&!started){window.WDTOT=j.tot;merge(j);window.CATOK=false;window.CATV=null}}).catch(function(){}).then(function(){clearTimeout(gl);boot()});
    /* économie de données : on attend que la personne se connecte */
    var cn=navigator.connection;if(!(cn&&(cn.saveData||/(^|-)2g$/.test(cn.effectiveType||''))))setTimeout(function(){window.CATFULL()},2500);
    return}
  /* ancienne version : catalogue dans localStorage, on le déplace */
  var old=null;try{old=localStorage.getItem(CK)}catch(e){}
  if(old){use(old);boot();idbSet(CK,old).then(function(){try{localStorage.removeItem(CK)}catch(e){}}).catch(function(){});return}
  var guard=setTimeout(boot,2500);
  idbGet(CK).then(function(t){
    if(t){use(t);clearTimeout(guard);boot();return}
    /* premier lancement d'un joueur connecté : on attend le catalogue au plus 12 s (le bouton « Passer » reste là).
       Avant : 4 s, et sur réseau lent toute la session se jouait avec un catalogue incomplet. */
    clearTimeout(guard);var g2=setTimeout(boot,12000);
    get().then(function(t2){if(t2){use(t2);idbSet(CK,t2).catch(function(){})}clearTimeout(g2);boot()});
  }).catch(function(){clearTimeout(guard);boot()});
})();
