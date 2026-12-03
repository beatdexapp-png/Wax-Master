/* WaxDrop : lot 3 « Faire revenir les joueurs » (07/11/2026).
   Série (7 jours, puis 30 jours avec WaxDrop Pro offert depuis le 03/12/2026), classement de la semaine, « changer cette mission », pastilles et notifications.
   Tout ce qui donne une récompense passe par le serveur (eco : streak, mission_swap ; week_board ; push_save).
   Sans la migration du lot 3, le serveur ne renvoie pas S.l3 : rien de ce fichier ne s'affiche et aucun appel nouveau n'est fait. */
(function(){
  if(typeof S==='undefined')return;
  function e(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function on(){return !!(S.l3&&window.CL&&CL.user)}
  function quiet0(){var a=document.getElementById('sh'),b=document.getElementById('ov'),c=document.getElementById('dd');return !(a&&a.innerHTML)&&!(b&&b.innerHTML)&&!(c&&c.innerHTML)&&!reveal}
  function parisDay(){try{return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}catch(x){return new Date().toISOString().slice(0,10)}}
  function parisHour(){try{return +new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hour:'2-digit',hourCycle:'h23'}).format(new Date())}catch(x){return new Date().getHours()}}
  function dayDiff(a,b){return Math.round((Date.parse(a+'T12:00:00Z')-Date.parse(b+'T12:00:00Z'))/864e5)}

  /* ---------- série : 7 jours (ancien serveur) ou 30 jours avec WaxDrop Pro offert (serveur v2, 03/12/2026) ---------- */
  var RWD7=[{c:40},{c:60},{b:1},{c:100},{b:2},{c:150},{g:1,c:200}];
  /* même barème que eco_l3 (supabase/migrations/20261203120000_serie30.sql) : le serveur fait foi */
  var RWD30=RWD7.concat([{c:80},{c:100},{b:1},{c:150},{b:2},{c:200},{g:2,c:300},
    {c:100},{c:150},{b:2},{c:200},{b:2},{c:250},{g:2,b:3,c:400},
    {c:150},{c:200},{b:2},{c:250},{b:3},{c:300},{b:3},{c:400},{pro:30}]);
  var MIL=[7,14,21,30];
  function cyc(){var k=S.l3&&S.l3.stk;return k&&k.v>=2?(k.cyc|0)||30:7}
  function RWD(){return cyc()===30?RWD30:RWD7}
  function proNow(){return (S.passUntil||0)>Date.now()}
  function rwTxt(r,long){if(r.pro)return long?(proNow()?'2 Drops Or + 5 drops + 500 wax coins (tu es déjà Pro)':'30 jours de WaxDrop Pro offerts'):'PRO';if(!long&&r.g&&(r.b||r.c))return (r.g>1?r.g+' Or':'Or')+'+';var t=[];if(r.g)t.push(long?r.g+' Drop'+(r.g>1?'s':'')+' Or':r.g>1?r.g+' Or':'Or');if(r.b)t.push(r.b+' drop'+(r.b>1?'s':''));if(r.c)t.push(long?r.c+' wax coins':String(r.c));return t.join(' + ')}
  function st(){
    var k=S.l3&&S.l3.stk;if(!k)return null;var pd=parisDay(),n=k.n|0,last=k.last||null,done=!!k.done,play=!!k.play,sh=k.sh|0,C=cyc();
    if(k.pd&&k.pd!==pd){ /* minuit est passé depuis la dernière lecture du serveur */
      var g=last?dayDiff(pd,last):99;done=false;play=false;n=g<=1||(g===2&&sh)?n:0;if(!n)sh=1;
      if(!st.sy&&window.ECO&&ECO.sync){st.sy=1;setTimeout(function(){ECO.sync().then(function(){st.sy=0})},800)}}
    var gap=last?dayDiff(pd,last):99,pos=done?((n-1)%C)+1:(n%C)+1,saved=!done&&n>0&&gap===2;
    return{n:n,done:done,play:play,sh:sh,pos:pos,cyc:C,saved:saved,danger:!done&&n>0&&(gap===1&&parisHour()>=18||saved),ready:!done&&play};
  }
  var STK=window.STK={alert:function(){if(!on())return false;var s=st();return !!(s&&(s.ready||s.danger))}};
  var FL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" /></svg>';
  var SH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>';
  /* semaine affichée : J1-7, J8-14, J15-21, J22-30 (la dernière a 9 cases) */
  function block(pos,C){if(C!==30)return[1,7];var a=pos<=7?1:pos<=14?8:pos<=21?15:22;return[a,a===22?30:a+6]}
  function cellCls(i,s){return i<s.pos||(s.done&&i===s.pos)?'past':i===s.pos?'cur':''}
  function cellHTML(i,s,R){var cls=cellCls(i,s),r=R[i-1],big=MIL.indexOf(i)>=0||(s.cyc===7&&i===7);
    return '<span class="stk-c '+cls+(big?' j7':'')+(r.pro?' jpro':'')+'" style="--i:'+i+'"><em>J'+i+'</em><i>'+(cls==='past'?ICON.check:rwTxt(r))+'</i></span>'}
  function road(s){ /* jauge vers J30 avec les paliers */
    var p=s.done?s.pos:s.pos-1,left=30-p,pct=Math.round(p/30*100);
    var m=MIL.map(function(d){return '<span class="stk-m'+(p>=d?' on':'')+(d===30?' mp':'')+'" style="--x:'+(d/30*100)+'%" title="J'+d+' : '+e(rwTxt(RWD30[d-1],true))+'"><b>'+(d===30?'PRO':'J'+d)+'</b></span>'}).join('');
    return '<div class="stk-r" role="img" aria-label="'+e(p+' jours sur 30, encore '+left+' pour 30 jours de WaxDrop Pro')+'"><div class="stk-rb"><i style="width:'+pct+'%"></i></div>'+m+'</div>'+
      '<p class="stk-rt">'+(left>0?(proNow()?'Encore <b>'+left+' jour'+(left>1?'s':'')+'</b> : 2 Drops Or + 5 drops + 500 wax coins (tu es déjà Pro).':'Encore <b>'+left+' jour'+(left>1?'s':'')+'</b> pour <b>30 jours de WaxDrop Pro offerts</b>.'):'Jour 30 validé : WaxDrop Pro débloqué.')+'</p>'}
  function stkHTML(compact){
    var s=st();if(!s)return '';var R=RWD(),C=s.cyc;
    var next=R[s.pos-1],line;
    if(s.done)line='Validée aujourd’hui. Demain : jour '+(s.pos%C+1)+', '+rwTxt(R[s.pos%C],true)+'.';
    else if(s.saved)line='Hier manqué : ton protège-série te sauve si tu valides aujourd’hui.';
    else if(s.danger)line='En danger : valide avant minuit pour garder tes '+s.n+' jours.';
    else if(!s.play)line='Ouvre un drop aujourd’hui pour valider le jour '+s.pos+' : '+rwTxt(next,true)+'.';
    else line='Jour '+s.pos+' prêt : '+rwTxt(next,true)+'.';
    var B=compact&&C===30?[1,30]:block(s.pos,C),cells='';
    if(compact&&C===30){for(var j=1;j<=30;j++)cells+='<span class="stk-c '+cellCls(j,s)+(MIL.indexOf(j)>=0?' j7':'')+'"></span>'}
    else for(var i=B[0];i<=B[1];i++)cells+=cellHTML(i,s,R);
    var btn=s.ready?'<button class="pbtn stk-b" data-stk="claim">'+(compact?'Valider':'Valider le jour '+s.pos)+'</button>':!s.done&&!compact?'<button class="gbtn stk-b" data-stk="go">Ouvrir un drop</button>':'';
    var title=s.n?'Série de '+s.n+' jour'+(s.n>1?'s':''):C===30?'Série de 30 jours':'Série de 7 jours';
    var shb='<span class="stk-sh'+(s.sh?'':' off')+'" title="'+(s.sh?'Protège-série prêt : 1 jour raté pardonné':'Protège-série utilisé cette semaine')+'" aria-label="'+(s.sh?'Protège-série prêt':'Protège-série utilisé')+'">'+SH+'<span>'+(s.sh?'Protège-série':'Utilisé')+'</span></span>';
    if(compact)line=s.ready?'Jour '+s.pos+' : '+rwTxt(next,true):s.danger&&!s.saved?'En danger : un drop avant minuit':C===30&&!s.done?'Jour '+s.pos+' : '+rwTxt(next,true):line;
    var all=C===30&&!compact?'<button class="gbtn stk-all" data-stk="all">Voir les 30 jours</button>':'';
    return '<div class="stk glass'+(compact?' cmp':'')+(C===30?' s30':'')+(s.danger?' danger':'')+(s.ready?' ready':'')+'" role="group" aria-label="'+e(title)+'"><div class="stk-h"><span class="stk-f">'+FL+'</span><div class="stk-t"><b>'+title+'</b><small>'+line+'</small></div>'+(compact?btn||shb:shb)+'</div><div class="stk-d" style="--n:'+(B[1]-B[0]+1)+'">'+cells+'</div>'+(C===30&&!compact?road(s):'')+(compact?'':'<div class="stk-bt">'+btn+all+'</div>')+'</div>';
  }
  /* fenêtre « les 30 jours » : tout le barème, jour par jour */
  function stkAll(){
    var s=st();if(!s||s.cyc!==30)return;if(typeof closeMenu==='function')closeMenu();menuPage='stk30';
    var rows='';for(var i=1;i<=30;i++){var cls=cellCls(i,s),r=RWD30[i-1];
      rows+='<li class="s30-r '+cls+(MIL.indexOf(i)>=0?' mil':'')+(r.pro?' rp':'')+'"><em>J'+i+'</em><span>'+e(rwTxt(r,true))+'</span>'+(cls==='past'?'<i>'+ICON.check+'</i>':cls==='cur'?'<i class="now">'+(s.ready?'Prêt':'Aujourd’hui')+'</i>':'')+'</li>'}
    sh.innerHTML='<div class="scrim" data-act="mclose"></div><div class="sheet glass s30-sh" role="dialog" aria-label="Série de 30 jours"><div class="grab"></div><div class="shh"><h2>Série de 30 jours</h2><button class="gbtn sq" data-act="mclose" aria-label="Fermer">'+ICON.x+'</button></div>'+
      '<p class="cap" style="text-align:left">Une récompense chaque jour où tu ouvres un drop puis valides ta série. Gros paliers aux jours 7, 14 et 21. Au jour 30 : <b>30 jours de WaxDrop Pro offerts</b> (déjà Pro : 2 Drops Or + 5 drops + 500 wax coins). Un jour raté par semaine est pardonné par le protège-série. Après le jour 30, un nouveau cycle commence.</p>'+
      road(s)+'<ol class="s30-l">'+rows+'</ol></div>';
  }
  /* ---------- classement de la semaine ---------- */
  var WK=window.WK={d:null,ok:null,mode:'wk',t:0,busy:false};
  WK.load=function(force){
    if(!on()||WK.busy||WK.ok===false)return;if(!force&&WK.d&&Date.now()-WK.t<60e3)return;
    WK.busy=true;CL.sb.rpc('week_board',{lim:50}).then(function(r){WK.busy=false;WK.t=Date.now();
      if(r.error){WK.ok=false;return}WK.ok=true;WK.d=r.data;if(typeof tab!=='undefined'&&tab==='profil'&&profSub==='top'&&quiet0())render()},function(){WK.busy=false});
  };
  function relance(){
    var m=WK.d&&WK.d.me;if(!m)return '';
    if(!m.pts)return 'Ouvre un drop pour entrer au classement de la semaine.';
    if(m.ahead){var g=m.ahead.pts-m.pts+1;return 'Encore <b>'+g+'</b> point'+(g>1?'s':'')+' pour passer <b>'+e(m.ahead.pseudo)+'</b>.'}
    return 'Tu es en tête cette semaine. Garde ta place jusqu’à lundi.';
  }
  WK.head=function(){
    if(!on())return '';WK.load();if(!WK.ok)return '';
    var m=WK.d.me||{},left=Math.max(0,+new Date(WK.d.ends)-Date.now());
    var seg='<div class="wkseg" role="tablist" aria-label="Période du classement"><button role="tab" data-wk="wk" aria-selected="'+(WK.mode==='wk')+'">Cette semaine</button><button role="tab" data-wk="all" aria-selected="'+(WK.mode!=='wk')+'">Depuis le début</button></div>';
    if(WK.mode!=='wk')return seg;
    return seg+'<div class="wkh glass"><div class="wkr"><span class="wkk">Ta place</span><b>'+(m.rank?m.rank+(m.rank===1?'<sup>er</sup>':'<sup>e</sup>'):'-')+'</b><small>'+(m.pts|0).toLocaleString('fr-FR')+' pts</small></div><div class="wkt"><p>'+relance()+'</p><small>Remise à zéro lundi à 0 h, dans <span data-until="'+e(WK.d.ends)+'">'+dur(left)+'</span>. 10 points par drop, 5 par son nouveau, 50 par album complété.</small></div></div>';
  };
  WK.rows=function(){
    if(!on()||!WK.ok||WK.mode!=='wk'||!WK.d)return null;
    var me0=window.CL&&CL.pseudo,L=(WK.d.top||[]).map(function(x){return{n:x.pseudo,s:x.pts,av:x.avatar_url,r:x.rank,me:!!(me0&&x.pseudo===me0)}});
    if(!L.length)return '<p class="cap wke">Personne n’a encore de points cette semaine. Ouvre un drop pour prendre la 1<sup>re</sup> place.</p>';
    var h=L.map(boardRow).join('');var m=WK.d.me;
    if(m&&m.rank&&!L.some(function(x){return x.me}))h+='<div class="wkgap" aria-hidden="true">···</div>'+boardRow({n:me0||'Toi',s:m.pts,r:m.rank,me:true});
    return h;
  };

  /* ---------- notifications (web push) ---------- */
  /* retouches 08/11 : la clé publique vient du serveur (push_key), les clés sont créées par la fonction push ; un ancien abonnement est refait sans redemander */
  var VAPID=null;
  async function key(){if(VAPID)return VAPID;var r=await CL.sb.rpc('push_key');if(r.error||!r.data)throw new Error('cle');VAPID=r.data;return VAPID}
  function same(s,k){try{var a=new Uint8Array(s.options.applicationServerKey),b=u8(k);if(a.length!==b.length)return false;for(var i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true}catch(x){return true}}
  var ua=navigator.userAgent,isIOS=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  function pushOk(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
  function lsg(k){try{return localStorage.getItem(k)}catch(x){return null}}function lss(k,v){try{localStorage.setItem(k,v)}catch(x){}}
  function u8(b){var p='='.repeat((4-b.length%4)%4),s=atob((b+p).replace(/-/g,'+').replace(/_/g,'/')),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a}
  var NOTIF=window.NOTIF={busy:false};
  NOTIF.row=function(){
    if(!on())return '';var sub,ctl;
    if(isIOS&&!standalone){sub='Sur iPhone : dans Safari, Partager puis « Sur l’écran d’accueil ». Ouvre ensuite WaxDrop depuis son icône et active-les ici (iOS 16.4 ou plus).';ctl='<button class="gbtn" style="height:38px" data-ntf="inst">Installer</button>'}
    else if(!pushOk()){sub='Ce navigateur ne les reçoit pas. Les pastilles dans le jeu restent actives.';ctl=''}
    else if(Notification.permission==='denied'){sub='Bloquées dans les réglages du navigateur. Les pastilles dans le jeu restent actives.';ctl=''}
    else{var v=lsg('wd-push')==='1';sub='Drops prêts, baisse de prix d’un son de ta liste de souhaits, nouvel événement. 3 par jour au plus, jamais la nuit, jamais de pub.';ctl='<button class="sw" role="switch" aria-checked="'+v+'" data-ntf="sw" aria-label="Notifications"'+(NOTIF.busy?' disabled':'')+'></button>'}
    return '<div class="set"><b>Notifications<small>'+sub+'</small></b>'+ctl+'</div>';
  };
  async function pushOn(quiet){
    var p=await Notification.requestPermission();if(p!=='granted'){if(!quiet)toast('Notifications refusées');return}
    var k=await key();var reg=await navigator.serviceWorker.ready;var s=await reg.pushManager.getSubscription();
    if(s&&!same(s,k)){try{await s.unsubscribe()}catch(x){}s=null}
    if(!s)s=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(k)});
    var j=s.toJSON();var r=await CL.sb.rpc('push_save',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth});
    if(r.error){try{await s.unsubscribe()}catch(x){}toast(niceErr(r.error.message));return}
    lss('wd-push','1');if(!quiet)toast('Notifications activées');
  }
  async function pushOff(){
    try{var reg=await navigator.serviceWorker.ready;var s=await reg.pushManager.getSubscription();if(s){await CL.sb.rpc('push_del',{p_endpoint:s.endpoint});await s.unsubscribe()}}catch(x){}
    lss('wd-push','0');toast('Notifications coupées');
  }
  function instWin(){var b=document.getElementById('inst');if(!b)return;var h=document.getElementById('ith'),t=document.getElementById('itx'),i=document.getElementById('iios');
    if(h)h.textContent='Installe WaxDrop pour les notifications';if(t)t.textContent='Sur iPhone, Apple n’envoie les notifications qu’aux sites installés sur l’écran d’accueil (iOS 16.4 ou plus récent). Trois gestes dans Safari :';if(i)i.hidden=false;b.hidden=false}

  /* joueur déjà abonné (ancienne clé du lot 3) : on refait l'abonnement en silence, la permission est déjà donnée */
  setTimeout(function(){if(!on()||lsg('wd-push')!=='1'||!pushOk()||Notification.permission!=='granted')return;
    key().then(function(k){return navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription().then(function(s){
      if(s&&same(s,k))return;return pushOn(true)})})}).catch(function(){})},8000);

  /* ---------- clics ---------- */
  document.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-stk],[data-act="mswap"],[data-wk],[data-ntf]');if(!b)return;ev.stopPropagation();
    if(b.dataset.stk==='claim'){if(b.disabled)return;b.disabled=true;ECO.op('streak').then(function(r){if(r){var w=r.rw||{};toast(w.pro?'Jour 30 ! 30 jours de WaxDrop Pro offerts':w.alt?'Jour 30 ! Déjà Pro : 2 Drops Or + 5 drops + 500 wax coins':'Jour '+r.pos+' validé · '+rwTxt(w,true));if(window.fx&&fx.burst)try{fx.burst(b)}catch(x){}}render()})}
    else if(b.dataset.stk==='all'){stkAll()}
    else if(b.dataset.stk==='go'){if(typeof closeMenu==='function')closeMenu();setTab('ouvrir')}
    else if(b.dataset.act==='mswap'){if(b.disabled)return;b.disabled=true;var m=MISS.find(function(x){return x.k===b.dataset.k});
      ECO.op('mission_swap',{k:b.dataset.k}).then(function(r){if(r){var n=MISS.find(function(x){return x.k===r.k});toast('Nouvelle mission : '+(r.k==='topA'?'un son de ton top':n?n.t:'')) }render()})}
    else if(b.dataset.wk){WK.mode=b.dataset.wk;if(WK.mode==='wk')WK.load(true);render()}
    else if(b.dataset.ntf==='inst'){if(typeof closeMenu==='function')closeMenu();instWin()}
    else if(b.dataset.ntf==='sw'){if(NOTIF.busy)return;NOTIF.busy=true;var was=lsg('wd-push')==='1';
      (was?pushOff():pushOn()).catch(function(){toast('Impossible d’activer les notifications ici')}).then(function(){NOTIF.busy=false;if(typeof renderMenu==='function')renderMenu()})}
  },true);

  /* ---------- injection dans les vues + pastilles ---------- */
  function inject(){
    if(!on())return;var main=document.getElementById('main');if(!main)return;
    if(tab==='ouvrir'){var v=main.querySelector('.v-open');if(v&&!v.querySelector('.stk')){var a=v.querySelector('.qst')||v.querySelector('.otop');var d=document.createElement('div');d.innerHTML=stkHTML(true);if(d.firstChild){if(a)a.insertAdjacentElement('afterend',d.firstChild);else v.prepend(d.firstChild)}}}
    main.querySelectorAll('.mhead').forEach(function(h){var p=h.previousElementSibling;if(p&&p.classList.contains('stk'))return;var d=document.createElement('div');d.innerHTML=stkHTML(false);if(d.firstChild)h.insertAdjacentElement('beforebegin',d.firstChild)});
  }
  function badge(){
    if(!on()||!('setAppBadge' in navigator))return;
    var n=(typeof rsvN==='function'&&S.l3&&rsvN()>=S.l3.cap?1:0)+(window.SOC&&SOC.pending?SOC.pending():0)+(STK.alert()?1:0);
    try{n?navigator.setAppBadge(n).catch(function(){}):navigator.clearAppBadge().catch(function(){})}catch(x){}
  }
  if(typeof render==='function'){var r0=render;window.render=function(){var r=r0.apply(this,arguments);try{inject();badge()}catch(x){}return r}}
  setInterval(function(){if(document.hidden||!on())return;badge();if(S.day&&S.day.d!==new Date().toISOString().slice(0,10)&&window.ECO&&ECO.sync&&quiet0()&&!STK.sy2){STK.sy2=1;ECO.sync().then(function(){STK.sy2=0;render()})}var c=document.querySelector('#main .stk');if(c&&quiet0()){var s=st(),k=s&&(s.danger+'|'+s.ready+'|'+s.done);if(k!==STK.k){if(STK.k!==undefined)render();STK.k=k}}},30e3);
  try{inject()}catch(x){}
})();
