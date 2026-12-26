/* WaxDrop : comptes joueurs, sauvegarde en ligne, classement (Supabase) */
(function(){
  var SB_URL='https://ptoncebyqakclxqnmlzk.supabase.co';
  var SB_KEY='sb_publishable_6-9wecVefsCjpqMPnh9Afg_-x-PIjhv';
  var CL=window.CL={user:null,pseudo:null,avatar:null,top:null,msg:'',busy:false,ready:false,page:function(){return pageHTML()},board:function(){return boardRows()}};
  var sb=null;
  var loaded=false,pushT=0,recovery=false;
  function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function e(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
  function val(id){var el=document.getElementById(id);return el?el.value.trim():''}

  /* chaque sauvegarde locale part aussi en ligne (regroupée toutes les 1,5 s) */
  var origSave=window.save;
  /* bug #922 : chez un gros collectionneur la partie pèse ~2 Mo ; l'envoyer 1,5 s après chaque action (2 fois par drop) saturait le réseau et l'app.
     Petite partie : comme avant. Grosse partie (> 3 000 sons + numéros de série) : au plus un envoi toutes les 20 s, et toujours un envoi quand l'app passe en arrière-plan ou se ferme.
     Les wax coins, drops et cartes sont gérés par le serveur à chaque action, rien de tout ça n'attend cet envoi. */
  var lastPush=0;
  function gap(){try{return Object.keys(S.owned||{}).length+Object.keys(S.ser||{}).length>3000?20000:0}catch(e){return 0}}
  window.save=function(){S._t=Date.now();origSave();if(CL.user&&loaded){clearTimeout(pushT);pushT=setTimeout(push,Math.max(1500,lastPush+gap()-Date.now()))}};
  function flush(){if(CL.user&&loaded&&pushT){clearTimeout(pushT);pushT=0;push()}}
  addEventListener('pagehide',function(){if(CL.user&&loaded){clearTimeout(pushT);pushT=0;push()}});
  document.addEventListener('visibilitychange',function(){if(document.hidden)flush()});

  async function push(){
    if(!CL.user)return;pushT=0;lastPush=Date.now();
    var r=await sb.from('profiles').update({state:S,score:score(),coins:S.coins|0}).eq('id',CL.user.id);
    if(!r.error)lsSet('bd-uid',CL.user.id);
  }
  async function pull(){
    var r=await sb.from('profiles').select('pseudo,state,avatar_url').eq('id',CL.user.id).single();
    if(r.error){CL.pseudo=lsGet('bd-pseudo')||'…';CL.avatar=lsGet('bd-avatar');return}
    CL.pseudo=r.data.pseudo;if(CL.pseudo)lsSet('bd-pseudo',CL.pseudo);CL.avatar=r.data.avatar_url||null;
    var cloud=r.data.state||{};
    var sameUser=lsGet('bd-uid')===CL.user.id;
    var cloudHas=cloud&&cloud.owned&&Object.keys(cloud.owned).length>0;
    if(cloudHas&&!(sameUser&&(S._t||0)>(cloud._t||0))){
      S=Object.assign(fresh(),cloud);S.set=Object.assign({lite:false,skin:'auto'},S.set||{});
      ownAside(S);
      S.spot=null;S.pass=null;
      origSave();lsSet('bd-uid',CL.user.id);loaded=true;
      if(!reveal)render();
    }else{
      if(!sameUser&&lsGet('bd-uid')){S=fresh();origSave();if(!reveal)render()}
      loaded=true;await push();
    }
  }
  async function loadTop(){
    var r=await sb.rpc('leaderboard2',{lim:50});
    if(!r.error){CL.top=r.data||[];if(typeof tab!=='undefined'&&tab==='profil'&&profSub==='top'&&!reveal)render()}
  }
  function boardRows(){
    var me=score(),L=(CL.top||[]).map(function(x){return{n:x.pseudo,s:x.score,av:x.avatar_url,me:!!(CL.pseudo&&x.pseudo===CL.pseudo)}});
    if(!L.some(function(x){return x.me}))L.push({n:CL.pseudo||'Toi',s:me,me:true});
    L.forEach(function(x){if(x.me){x.s=me;x.av=CL.avatar}});
    L.sort(function(a,b){return b.s-a.s});
    return L.map(function(x,i){return Object.assign({},x,{r:i+1})});
  }

  /* ---------- écran de connexion (obligatoire) ---------- */
  var gate=document.createElement('div');gate.id='gate';gate.hidden=true;gate.setAttribute('role','dialog');gate.setAttribute('aria-label','Compte WaxDrop');
  document.body.appendChild(gate);
  var st=document.createElement('style');st.textContent=
    '.clf{display:flex;flex-direction:column;gap:10px}.clf input{height:48px;border-radius:14px;padding:0 14px;border:0;background:var(--soft);color:var(--fg);font:500 16px inherit;width:100%;min-width:0}.clf .row{display:flex;gap:8px}.clf .row .pbtn,.clf .row .gbtn{flex:1}';
  document.head.appendChild(st);
  /* premier passage sur cet appareil : on propose de créer un compte, sinon de se connecter */
  var mode=lsGet('bd-uid')?'in':'up';
  function narrow(){return matchMedia('(max-width:959px)').matches}
  if(!window.supabase||!window.supabase.createClient){showGate('offline');return}
  sb=CL.sb=window.supabase.createClient(SB_URL,SB_KEY);
  if(window.VIT)VIT.load(sb);
  /* Page de connexion (refonte 07/11/2026) : à gauche la promesse et de vraies pochettes du jeu, à droite la carte de verre.
     Sur téléphone, la carte passe sous la promesse. Les champs, identifiants et messages sont les mêmes qu'avant. */
  var gsw=false;
  /* 30/11 perf : la page d'accueil est redessinée 2 à 3 fois au chargement ; les 3 pochettes ne sont calculées qu'une fois par jour (balayage de ~78 000 sons) */
  var FANC=null,FANK='';
  function gateFan(){
    if(typeof CARDS==='undefined'||!CARDS.length||typeof RAR==='undefined')return '';
    var fk=new Date().toDateString()+'|'+CARDS.length;if(FANK===fk&&FANC!==null)return FANC;FANK=fk;return FANC=gateFan0()}
  function gateFan0(){
    /* lot 2 : trois styles différents chaque jour (rap, puis pop, rock, électro, afro…), plus seulement du rap */
    var by={},seen={};CARDS.forEach(function(c){if(c.img&&c.r>=3&&!seen[c.a]){seen[c.a]=1;var g=c.st==='Rap'?'Rap':c.st;(by[g]=by[g]||[]).push(c)}});
    var d=new Date(),k=d.getFullYear()*400+d.getMonth()*31+d.getDate();
    var oth=Object.keys(by).filter(function(g){return g!=='Rap'&&by[g].length}).sort();
    var gs=[oth[k%Math.max(1,oth.length)],'Rap',oth[(k+3)%Math.max(1,oth.length)]];if(gs[0]===gs[2])gs[2]=oth[(k+1)%Math.max(1,oth.length)];
    var L=gs.map(function(g,i){var b=by[g]||by.Rap||[];return b.length?b[(k*7+i*13)%b.length]:null}).filter(Boolean);
    if(L.length<3)return '';
    return '<div class="gfan" aria-hidden="true"><div class="gfi">'+L.map(function(c,i){var R=RAR[c.r]||RAR[0];return '<div class="gcd g'+i+'" data-id="'+e(c.id)+'" style="--im:url(&quot;'+e(c.img)+'&quot;);--rc:'+R.c+'"><i></i><span class="gr">'+e(R.n)+'</span><b>'+e(c.t)+'</b><small>'+e(c.a)+'</small></div>'}).join('')+'</div><i class="gsh"></i></div>';
  }
  function gateStats(){
    if(typeof CARDS==='undefined'||!CARDS.length)return '';var tt=window.WDTOT||{s:CARDS.length,a:ARTISTS.length};if(window.WDLITE&&!window.WDTOT)return '';
    var f=function(v){return v.toLocaleString('fr-FR')};
    return '<div class="gstats"><div><b>'+f(Math.floor(tt.s/1000)*1000)+'</b><span>sons</span></div><div><b>'+f(tt.a)+'</b><span>artistes</span></div><div><b>100 %</b><span>gratuit</span></div></div>';
  }
  /* Google et Discord : les boutons n'apparaissent que si le fournisseur est activé dans Supabase (lu dans /auth/v1/settings).
     Drops de bienvenue : affichés seulement si le serveur les donne vraiment (réglage signup_gift de game_cfg, lisible par tous une fois la migration appliquée). */
  var OA={},GIFT=0;
  var GI='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4z"/></svg>';
  var DI='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.3 5.3A17 17 0 0 0 15 4l-.5 1.1a15.7 15.7 0 0 0-5 0L9 4a17 17 0 0 0-4.3 1.3C2 9.4 1.3 13.4 1.6 17.3A17.2 17.2 0 0 0 6.9 20l1.1-1.8c-.6-.2-1.2-.5-1.7-.9l.4-.3a12.2 12.2 0 0 0 10.6 0l.4.3c-.5.4-1.1.7-1.7.9l1.1 1.8a17.1 17.1 0 0 0 5.3-2.7c.4-4.5-.7-8.5-3.1-12zM8.5 14.9c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1zm7 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1z"/></svg>';
  function oaHTML(){var b='';if(OA.google)b+='<button type="button" class="goa gg" data-oa="google">'+GI+'Continuer avec Google</button>';if(OA.discord)b+='<button type="button" class="goa gd" data-oa="discord">'+DI+'Continuer avec Discord</button>';
    return b?'<div class="goas">'+b+'</div><div class="gor"><span>ou avec ton e-mail</span></div>':''}
  function gateRefresh(){if(gate.hidden||!gate.innerHTML||(mode!=='in'&&mode!=='up'))return;
    /* on garde ce que le joueur a déjà tapé et l'endroit où il était */
    var y=gate.scrollTop,a=document.activeElement&&document.activeElement.id,v={};['gmail','gpass'].forEach(function(k){var el=document.getElementById(k);if(el)v[k]=el.value});
    paintGate();if(window.VIT)VIT.mounted();gate.scrollTop=y;Object.keys(v).forEach(function(k){var el=document.getElementById(k);if(el)el.value=v[k]});if(a){var f=document.getElementById(a);if(f)f.focus({preventScroll:true})}}
  fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:SB_KEY}}).then(function(r){return r.ok?r.json():null}).then(function(j){if(j&&j.external){OA={google:!!j.external.google,discord:!!j.external.discord};if(OA.google||OA.discord)gateRefresh()}}).catch(function(){});
  sb.from('game_cfg').select('v').eq('k','signup_gift').limit(1).then(function(r){var n=r&&!r.error&&r.data&&r.data[0]&&r.data[0].v?(r.data[0].v.n|0):0;if(n>0&&n<=50){GIFT=n;gateRefresh()}},function(){});
  function gateInfo(){
    var R=typeof RAR!=='undefined'?RAR:[];
    var steps=[['Ouvre','Un drop gratuit toutes les 10 minutes. 5 vrais sons à chaque fois, tirés au sort : rap, pop, rock, électro, afro, K-pop…'],['Collectionne','Complète les albums et la discographie de tes artistes. Chaque album fini rapporte des wax coins.'],['Échange','Ajoute tes potes, échange tes doubles, crée ou rejoins un label.'],['Joue la Bourse','Chaque son a un cours qui bouge. Achète au bon moment, revends quand il monte.']];
    var faq=[['C’est vraiment gratuit ?','Oui. Tout le jeu est gratuit. WaxDrop Pro est un abonnement optionnel pour ceux qui veulent plus de données et de drops.'],['Il faut un code ou une invitation ?','Non. Crée ton compte avec ton e-mail et joue tout de suite, sur téléphone ou ordinateur.'],['Ça marche sur iPhone ?','Oui, dans Safari. Tu peux l’ajouter à ton écran d’accueil comme une appli.'],['Mes cartes valent de l’argent réel ?','Non. Les wax coins et les cartes restent dans le jeu : pas de NFT, pas de retrait.']];
    return '<div class="ginfo">'+(window.VIT&&!narrow()?VIT.demoHTML():'')+
      '<section class="gsec"><span class="gk">Comment ça marche</span><h2>Quatre gestes, toute une collection.</h2><ol class="gsteps">'+steps.map(function(x,i){return '<li><b><i>'+(i+1)+'</i>'+x[0]+'</b><span>'+x[1]+'</span></li>'}).join('')+'</ol></section>'+
      (R.length?'<section class="gsec"><span class="gk">Les raretés</span><h2>Plus un son est écouté, plus sa carte est rare.</h2>'+(window.VIT?VIT.rarHTML():'<div class="grar">'+R.map(function(r){return '<div style="--rc:'+r.c+'"><i></i><b>'+e(r.n)+'</b><small>'+e(r.d)+(r.min<Infinity?' de streams':'')+'</small></div>'}).join('')+'</div>')+'</section>':'')+
      '<section class="gsec gduo"><div class="gbox"><span class="gk">La Bourse</span><h3>Un marché vivant</h3><p>Chaque son a un cours. Achète au cours, revends quand il monte. Des limites par jour gardent le marché propre.</p></div>'+
      '<div class="gbox gpro"><span class="gk">WaxDrop Pro</span><h3>Pour les vrais collectionneurs</h3><p>Drop gratuit toutes les 5 minutes, un drop offert par jour, un Drop Or chaque lundi, la Bourse en détail. 4,99 € par mois, sans engagement.</p></div></section>'+
      '<section class="gsec"><span class="gk">Questions</span><h2>Les réponses courtes.</h2><div class="gfaq">'+faq.map(function(x){return '<details><summary>'+x[0]+'</summary><p>'+x[1]+'</p></details>'}).join('')+'</div></section>'+
      '<footer class="gfoot"><button type="button" class="gb gup" data-g="up" data-top="1">Créer mon compte</button><a href="/a-propos.html">À propos</a> · <a href="/artistes/">Artistes</a> · <a href="/regles.html">Règles</a> · <a href="/retrait.html">Ayants droit</a> · <a href="/confidentialite.html">Confidentialité</a></footer></div>';
  }
  function gateHTML(){
    var m='<div class="gm" id="gmsg" role="status">'+e(CL.msg)+'</div>';
    /* 26/12 : sur téléphone, le drop d'essai est la première chose de la page, le compte vient après */
    var info=mode==='in'||mode==='up',demo=info&&window.VIT&&narrow()?VIT.demoHTML():'';
    var hero='<section class="ghero'+(demo?' gplay':'')+'"><div class="gbrand"><i></i>WaxDrop'+(demo?'<button type="button" class="glog" data-glog="1">Se connecter</button>':'')+'</div><span class="gkick"><i></i>Jeu de cartes musical · gratuit</span>'+
      '<h1>Ta musique,<br>en <em>cartes</em>.</h1><p>Rap, pop, rock, électro, afro, K-pop, jazz, chanson. Un drop gratuit toutes les 10 minutes, les albums de tes artistes à compléter, tes potes pour échanger.</p>'+(demo||gateFan())+gateStats()+(window.VIT?VIT.live()+(demo?'':'<button type="button" class="gtry" data-gtry="1"><i aria-hidden="true"></i>Essayer un drop sans compte</button>'):'')+'</section>';
    var card='',head='';
    if(mode==='offline')card='<h2>Connexion impossible</h2><p class="gp">Le serveur ne répond pas. Vérifie ta connexion internet puis recharge la page.</p>';
    else if(mode==='pseudo')card='<h2>Choisis ton pseudo</h2><p class="gp">Il apparaît au classement, dans les échanges et sur ton profil.</p><form id="gform" data-m="pseudo"><label for="gpseudo">Pseudo</label><input id="gpseudo" maxlength="20" autocomplete="nickname" placeholder="3 à 20 caractères" required><button class="gb" type="submit">Valider</button>'+m+'</form>';
    else if(mode==='newpass')card='<h2>Nouveau mot de passe</h2><p class="gp">Choisis ton nouveau mot de passe.</p><form id="gform" data-m="newpass"><label for="gpass">Nouveau mot de passe</label><input id="gpass" type="password" autocomplete="new-password" placeholder="8 caractères minimum" required><button class="gb" type="submit">Enregistrer</button>'+m+'</form>';
    else if(mode==='forgot')card='<h2>Mot de passe oublié</h2><p class="gp">Entre ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.</p><form id="gform" data-m="forgot"><label for="gmail">E-mail</label><input id="gmail" type="email" autocomplete="email" inputmode="email" placeholder="toi@exemple.fr" required><button class="gb" type="submit">Envoyer le lien</button><button class="gl" type="button" data-g="in">Retour à la connexion</button>'+m+'</form>';
    else{
      var up=mode==='up';
      head='<div class="gseg'+(gsw?' gmove':'')+'" data-on="'+(up?'up':'in')+'" role="tablist" aria-label="Compte"><button type="button" role="tab" data-g="in" aria-selected="'+!up+'">J’ai un compte</button><button type="button" role="tab" data-g="up" aria-selected="'+up+'">Créer un compte</button></div>'+
        (up&&GIFT>0?'<div class="gtick"><b>'+GIFT+'<small>drops</small></b><span><strong>'+GIFT+' drops offerts</strong>à la création du compte, puis un drop gratuit toutes les 10 minutes</span></div>'
          :'<div class="gtick"><b>10<small>min</small></b><span><strong>Un drop offert</strong>toutes les 10 minutes, 5 sons à chaque fois</span></div>')+oaHTML();
      card='<form id="gform" data-m="'+(up?'up':'in')+'"><label for="gmail">E-mail</label><input id="gmail" type="email" autocomplete="email" inputmode="email" placeholder="toi@exemple.fr" required>'+
        '<label for="gpass">Mot de passe</label><input id="gpass" type="password" autocomplete="'+(up?'new-password':'current-password')+'" placeholder="8 caractères minimum" required>'+
        '<button class="gb" type="submit">'+(up?'Créer mon compte':'Se connecter')+'</button>'+
        (up?'<p class="gfine">Gratuit, sans carte bancaire. Ta collection est sauvegardée sur tous tes appareils.</p>':'<button class="gl" type="button" data-g="forgot">Mot de passe oublié ?</button>')+m+'</form>';
    }
    gsw=false;
    return '<div class="gwrap">'+hero+'<section class="gcard">'+head+card+'</section>'+(info?'<a class="gmore" href="#ginfo" data-gmore="1">Comment ça marche<i aria-hidden="true"></i></a>':'')+'</div>'+(info&&window.VIT?VIT.marquee():'')+(info?'<div id="ginfo">'+gateInfo()+'</div>':'');
  }
  /* 26/12 : le drop d'essai en cours n'est pas remis à zéro quand la page se redessine */
  function paintGate(){var o=gate.querySelector('#gdemo .dm:not([data-st="0"])');gate.innerHTML=gateHTML();if(o){var n=gate.querySelector('#gdemo .dm');if(n)n.replaceWith(o)}}
  function toCard(){var c=gate.querySelector('.gcard');if(c)c.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
  function showGate(m){if(m)mode=m;if(!gate.isConnected)return;paintGate();gate.hidden=false;if(window.VIT)VIT.mounted()}
  function hideGate(){gate.hidden=true;gate.innerHTML='';CL.msg=''}
  function say(t){CL.msg=t;var el=document.getElementById('gmsg')||document.getElementById('clmsg');if(el)el.textContent=t}
  gate.addEventListener('click',async function(ev){
    var mo=ev.target.closest('[data-gmore]');if(mo){ev.preventDefault();var gi=document.getElementById('ginfo');if(gi)gi.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return}
    var lg=ev.target.closest('[data-glog]');if(lg){if(mode!=='in')showGate('in');toCard();return}
    var oa=ev.target.closest('[data-oa]');if(oa){if(window.WDI&&WDI.need())return;oa.disabled=true;say('Redirection…');var ro=await sb.auth.signInWithOAuth({provider:oa.dataset.oa,options:{redirectTo:location.origin}});if(ro&&ro.error){oa.disabled=false;say('Connexion avec '+(oa.dataset.oa==='google'?'Google':'Discord')+' indisponible pour le moment')}return}
    var tp=ev.target.closest('[data-top]');if(tp){if(narrow())setTimeout(toCard,0);else gate.scrollTo({top:0,behavior:'smooth'});if(mode==='up')return}
  });
  gate.addEventListener('click',function(ev){var b=ev.target.closest('[data-g]');if(!b)return;if(b.dataset.g===mode)return;gsw=b.getAttribute('role')==='tab';CL.msg='';showGate(b.dataset.g);var f=document.getElementById('gmail');if(f&&matchMedia('(pointer:fine)').matches)f.focus({preventScroll:true})});
  gate.addEventListener('submit',async function(ev){
    ev.preventDefault();var f=ev.target;var m=f.dataset.m;if((m==='in'||m==='up')&&window.WDI&&WDI.need())return;var btn=f.querySelector('.gb');if(btn)btn.disabled=true;
    try{
      if(m==='in'||m==='up'){
        var mail=val('gmail'),pass=val('gpass');
        if(!/^\S+@\S+\.\S+$/.test(mail)){say('Entre une adresse e-mail valide');return}
        if(pass.length<8){say('Le mot de passe doit faire au moins 8 caractères');return}
        say(m==='in'?'Connexion…':'Création du compte…');
        var r=m==='in'?await sb.auth.signInWithPassword({email:mail,password:pass}):await sb.auth.signUp({email:mail,password:pass,options:{emailRedirectTo:location.origin}});
        if(r.error){say(/Invalid login/i.test(r.error.message)?'E-mail ou mot de passe incorrect':/not confirmed|confirm/i.test(r.error.message)?'Confirme d’abord ton e-mail : clique sur le lien reçu':/registered|exists/i.test(r.error.message)?'Ce compte existe déjà, connecte-toi':/rate|limit/i.test(r.error.message)?'Trop d’essais, réessaie dans quelques minutes':r.error.message);return}
        if(m==='up'&&!r.data.session){mode='in';CL.msg='Compte créé. Clique sur le lien reçu par e-mail, puis connecte-toi.';showGate();return}
      }else if(m==='forgot'){
        var mail2=val('gmail');if(!/^\S+@\S+\.\S+$/.test(mail2)){say('Entre une adresse e-mail valide');return}
        var r2=await sb.auth.resetPasswordForEmail(mail2,{redirectTo:location.origin});
        say(r2.error?'Envoi impossible pour le moment, réessaie plus tard':'Lien envoyé. Regarde ta boîte de réception.');
      }else if(m==='newpass'){
        var p=val('gpass');if(p.length<8){say('Le mot de passe doit faire au moins 8 caractères');return}
        var r3=await sb.auth.updateUser({password:p});
        if(r3.error){say('Impossible de changer le mot de passe');return}
        recovery=false;afterLogin();
      }else if(m==='pseudo'){
        var ps=val('gpseudo');if(ps.length<3||ps.length>20){say('Le pseudo doit faire entre 3 et 20 caractères');return}
        var u=await sb.from('profiles').update({pseudo:ps}).eq('id',CL.user.id);
        if(u.error){say(/duplicate|unique/i.test(u.error.message)?'Ce pseudo est déjà pris':'Impossible d’enregistrer le pseudo');return}
        CL.pseudo=ps;lsSet('bd-pseudo',ps);hideGate();loadTop();
      }
    }finally{if(btn&&btn.isConnected)btn.disabled=false}
  });
  function afterLogin(){if(recovery){showGate('newpass');return}if(!CL.pseudo)showGate('pseudo');else hideGate()}

  /* ---------- page Compte du menu ---------- */
  function pageHTML(){
    var m='<p class="msg" id="clmsg">'+e(CL.msg)+'</p>';
    if(!CL.user)return '<div class="clf"><p class="cap">Non connecté</p></div>';
    return '<div class="clf"><div class="set"><span><b>'+e(CL.pseudo||'Sans pseudo')+'</b><br><small class="muted">'+e(CL.user.email)+'</small></span><span class="cap">Sauvegardé en ligne</span></div>'+
      '<label class="lbl" for="clpseudo">Pseudo</label><div class="row"><input id="clpseudo" maxlength="20" autocomplete="nickname" value="'+e(CL.pseudo||'')+'" placeholder="3 à 20 caractères"><button class="pbtn" data-act="clpseudo" style="height:48px">OK</button></div>'+
      '<div class="row"><button class="gbtn" data-act="clout">Se déconnecter</button></div>'+m+'</div>';
  }
  function rerender(){if(typeof menuPage!=='undefined'&&menuPage==='compte')renderMenu()}
  document.addEventListener('click',async function(ev){
    var t=ev.target.closest('[data-act]');if(!t)return;var a=t.dataset.act;
    if(a==='clout'){clearTimeout(pushT);if(loaded)await push();await sb.auth.signOut();closeMenu();}
    else if(a==='clpseudo'){
      var p=val('clpseudo');if(p.length<3||p.length>20){say('Le pseudo doit faire entre 3 et 20 caractères');return}
      var u=await sb.from('profiles').update({pseudo:p}).eq('id',CL.user.id);
      if(u.error){say(/duplicate|unique/i.test(u.error.message)?'Ce pseudo est déjà pris':'Impossible d’enregistrer le pseudo');return}
      CL.pseudo=p;lsSet('bd-pseudo',p);say('Pseudo enregistré');loadTop();
    }
  });

  sb.auth.onAuthStateChange(function(evt,session){
    if(evt==='PASSWORD_RECOVERY')recovery=true;
    var u=session?session.user:null,changed=(u&&u.id)!==(CL.user&&CL.user.id);
    /* 26/12 : connexion depuis l'accueil allégé : on finit de ranger le catalogue complet, puis on recharge. Rien n'est lu ni sauvegardé avant. */
    if(u&&window.WDLITE){if(!CL._go){CL._go=1;gate.innerHTML='<div class="gwait" role="status"><i aria-hidden="true"></i><b>Bienvenue</b><span>On prépare tes cartes…</span></div>';
      Promise.race([window.CATFULL(),new Promise(function(ok){setTimeout(ok,25000)})]).then(function(){location.replace(location.origin+'/')})}return}
    CL.user=u;
    if(!u){loaded=false;CL.pseudo=null;CL.avatar=null;CL.ready=true;showGate(mode==='up'?'up':'in');rerender();return}
    if(changed)setTimeout(function(){pull().then(function(){CL.ready=true;afterLogin();rerender();if(window.ECO)ECO.sync().then(function(){if(ECO.afterLogin)ECO.afterLogin();if(ECO.afterSync)ECO.afterSync()});if(window.MK)MK.kick();if(window.SOC)SOC.kick();if(!reveal)render()})},0);
    else if(recovery)showGate('newpass');
    else rerender();
  });
  loadTop();
})();
