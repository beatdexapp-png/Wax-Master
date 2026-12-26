/* WaxDrop : transitions de l'interface. Rien ici ne touche au jeu : chaque écran marche pareil sans ce fichier.
   Pastille qui glisse sur les onglets et filtres, contenu qui part dans le sens du choix, fenêtres qui se referment,
   image qui voyage de la liste vers la fiche. Coupé en mode économie et si l'appareil demande moins d'animations. */
(function(){
  var M=window.Motion,main=document.getElementById('main');if(!M||!M.animate||!main)return;
  var R=matchMedia('(prefers-reduced-motion: reduce)');
  function off(){return R.matches||S.set.lite||document.hidden}
  var SP={type:'spring',stiffness:420,damping:36},OUT={duration:.2,ease:[.4,0,.8,.4]};

  /* ---------- fermetures : la fenêtre sort au lieu de disparaître ---------- */
  function sort(el){if(off()||!el.isConnected){el.remove();return}
    el.removeAttribute('id');el.querySelectorAll('[id]').forEach(function(x){x.removeAttribute('id')});el.style.pointerEvents='none';el.setAttribute('aria-hidden','true');
    M.animate(el,{opacity:0,y:36},OUT);setTimeout(function(){el.remove()},230)}
  function fantome(host){if(off()||!host.firstElementChild)return;
    var g=document.createElement('div');g.className='mvg';g.setAttribute('aria-hidden','true');g.inert=true;g.style.zIndex=getComputedStyle(host).zIndex;
    while(host.firstChild)g.appendChild(host.firstChild);g.querySelectorAll('[id]').forEach(function(x){if(!x.closest('svg'))x.removeAttribute('id')});document.body.appendChild(g);
    var s=g.querySelector('.scrim'),k=[].filter.call(g.children,function(x){return x!==s});
    if(s){s.style.animation='none';M.animate(s,{opacity:[1,0]},{duration:.2})}
    k.forEach(function(x){x.style.animation='none';var sh=x.classList.contains('sheet'),pg=x.classList.contains('page');M.animate(x,sh?{y:[0,innerWidth>760?26:x.offsetHeight*.5],opacity:[1,0]}:pg?{x:[0,60],opacity:[1,0]}:{opacity:[1,0],scale:[1,.94]},OUT)});
    setTimeout(function(){g.remove()},230)}
  [['closeMenu','sh'],['closeDD','dd'],['closeStack','dt']].forEach(function(p){var o=window[p[0]],h=document.getElementById(p[1]);if(typeof o!=='function'||!h)return;
    window[p[0]]=function(){fantome(h);return o.apply(this,arguments)}});

  /* ---------- image qui voyage de la liste vers la fiche ---------- */
  var src=null;
  function carre(el){var r=el.getBoundingClientRect(),q=r.width/(r.height||1);return r.width>=34&&r.width<=300&&q>.55&&q<1.8?r:null}
  function vol(to){if(off()||!to||!src||performance.now()-src.t>700)return;var a=src.r;src=null;
    var pop=to.closest('.pop');if(pop)pop.style.animation='none';var full=to.closest('.bxfull'),tr=full&&full.style.transform;if(full)full.style.transform='none';
    var b=to.getBoundingClientRect();if(full)full.style.transform=tr||'';if(!b.width)return;
    var k=a.width/b.width;M.animate(to,{x:[a.left+a.width/2-b.left-b.width/2,0],y:[a.top+a.height/2-b.top-b.height/2,0],scale:[k,1]},{type:'spring',stiffness:300,damping:30});
    setTimeout(function(){if(to.isConnected)to.style.transform=''},700);
    if(pop){var o=[].filter.call(pop.children,function(x){return x!==to&&!x.contains(to)});if(o.length)M.animate(o,{opacity:[0,1],y:[12,0]},{delay:M.stagger(.03,{startDelay:.12}),duration:.28})}}
  new MutationObserver(function(){var b=document.querySelector('#dd .pop .big');if(b&&!b._v){b._v=1;vol(b)}}).observe(document.getElementById('dd'),{childList:true});

  /* ---------- pastille glissante et sens du contenu ---------- */
  var GR='.seg,.chips,.vtabs,#tabs',P=null;
  function actif(g){return g.querySelector(':scope>[aria-pressed="true"],:scope>[aria-current="page"]:not(.tcen)')}
  function sign(g){return g.id||(g.className+'|'+[].map.call(g.children,function(b){return b.dataset.act||''}).join())}
  function rel(el,g){return{x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}}
  document.addEventListener('click',function(e){if(off())return;
    var act=e.target.closest('[data-act],[data-tab],[data-id]');if(act&&!act.closest('.mvg')){var r=carre(act);if(!r){var L=act.querySelectorAll('.bxa,.tile,.alb,img,span,div');for(var i=0;i<L.length&&i<14&&!r;i++)r=carre(L[i])}src=r?{r:r,t:performance.now()}:null}
    var hb=e.target.closest('.hb');P=hb?{hb:hb.getBoundingClientRect(),t:performance.now()}:null;
    var b=e.target.closest('.seg>button,.chips>.chip,.vtabs>.chip,#tabs>button[data-tab]');if(!b)return;
    var g=b.parentElement,o=actif(g);if(!o||o===b)return;
    P={s:sign(g),o:rel(o,g),sl:g.scrollLeft,d:[].indexOf.call(g.children,b)-[].indexOf.call(g.children,o),t:performance.now(),host:g.closest('#dt,#sh,#main,#tabs,.bxfull')||main};
    if(g.id==='tabs'){var v=b.querySelector('svg');if(v)M.animate(v,{y:[0,-4,0],scale:[1,1.12,1]},{duration:.34})}
    setTimeout(essai,0)},true);
  function essai(){if(!P)return;if(performance.now()-P.t>900){P=null;return}
    if(P.hb){var n=main.querySelector('.view:not(.v-hub)>.sbn');if(!n)return;var a=P.hb,b=n.getBoundingClientRect();P=null;if(!b.width||off())return;
      M.animate(n,{x:[a.left-b.left,0],y:[a.top-b.top,0],scale:[a.width/b.width,1],opacity:[.6,1]},{type:'spring',stiffness:320,damping:34});return}
    var gs=P.host.id==='tabs'?[P.host]:P.host.isConnected?[].slice.call(P.host.querySelectorAll(GR)):[],g=gs.find(function(x){return sign(x)===P.s});if(!g)return;
    var c=actif(g);if(!c)return;var q=P,r=rel(c,g);if(r.x===q.o.x&&r.y===q.o.y)return;P=null;
    if(g.scrollWidth>g.clientWidth+4){g.scrollLeft=q.sl;var to=Math.max(0,r.x-(g.clientWidth-r.w)/2);try{g.scrollTo({left:to,behavior:'smooth'})}catch(_){g.scrollLeft=to}}
    glisse(g,c,q.o,r);if(g.id!=='tabs')suite(g,q.d)}
  function glisse(g,c,a,b){g.querySelectorAll(':scope>.mvp').forEach(function(x){x.remove()});
    var cs=getComputedStyle(c),i=document.createElement('i');if(cs.backgroundColor==='rgba(0, 0, 0, 0)'&&cs.backgroundImage==='none')return;
    i.className='mvp';i.style.cssText='left:'+b.x+'px;top:'+b.y+'px;width:'+b.w+'px;height:'+b.h+'px;border-radius:'+cs.borderRadius+';background:'+cs.background;
    g.classList.add('mvs');c.style.transition='none';c.classList.add('mvc');g.appendChild(i);
    M.animate(i,{x:[a.x-b.x,0],y:[a.y-b.y,0],width:[a.w+'px',b.w+'px']},SP);
    setTimeout(function(){c.style.transition='none';c.classList.remove('mvc');void c.offsetWidth;i.remove();g.classList.remove('mvs');setTimeout(function(){c.style.transition=''},60)},420)}
  /* le contenu sous le filtre arrive du côté choisi */
  function suite(g,d){var v=g.closest('.view,.page,.sheet');if(!v||v===main.firstElementChild&&!v._same&&!v.classList.contains('v-bx'))return;var p=g;while(p.parentElement!==v)p=p.parentElement;
    var L=[],x=p;while((x=x.nextElementSibling)&&L.length<8)L.push(x);if(L.length)M.animate(L,{x:[d>0?26:-26,0],opacity:[.15,1]},{type:'spring',stiffness:380,damping:36})}
  new MutationObserver(essai).observe(main,{childList:true,subtree:true});
  ['dt','sh'].forEach(function(k){new MutationObserver(essai).observe(document.getElementById(k),{childList:true,subtree:true})});

  /* pages du catalogue : on avance vers la gauche, on revient vers la droite */
  var oR=window.renderStack,prof=0;if(typeof oR==='function')window.renderStack=function(keep){var n=stack.length,av=prof;var r=oR.apply(this,arguments);prof=n;
    if(!keep&&n&&!off()){var p=document.querySelector('#dt .page');if(p){p.style.animation='none';M.animate(p,av?{x:[n>=av?46:-46,0],opacity:[.2,1]}:{y:[46,0],opacity:[0,1]},SP)}}return r};
  var oC=window.closeStack;window.closeStack=function(){prof=0;return oC.apply(this,arguments)};

  /* interrupteurs : le bouton rebondit */
  document.addEventListener('click',function(e){var t=e.target.closest('.sw');if(t&&!off())M.animate(t,{scale:[.92,1]},{type:'spring',stiffness:600,damping:16})});
  window.MV={sort:sort,vol:vol};
})();
/* Collection : « Favoris et playlists » rejoint la ligne du bas, une rangée de moins */
(function(){var main=document.getElementById('main');if(!main)return;
  function f(){var r=main.querySelector('.v-col>.l5cb'),c=main.querySelector('.v-col>.cntr');if(!r||!c)return;var b=r.querySelector('button');if(!b)return;b.setAttribute('aria-label',b.textContent.trim());b.classList.add('sq','sm2','l5st');var s=c.querySelector('.dpill');c.insertBefore(b,s?s.nextSibling:null);r.remove()}
  new MutationObserver(f).observe(main,{childList:true,subtree:true});f()})();
