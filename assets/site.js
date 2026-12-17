(function(){
  var vc=document.querySelector('[data-views-slug]');
  var ld=document.querySelector('.like-dislike');
  var lc=ld&&ld.querySelector('.ld-count');
  var slug=(vc&&vc.getAttribute('data-views-slug'))||(ld&&ld.getAttribute('data-slug'));
  if(!slug) return;
  var L=0, mine='', key='gsv:'+slug;
  try{ mine=localStorage.getItem(key)||''; }catch(e){}
  function fmt(n){ function f(v,s){ return v.toFixed(2).replace(/\.?0+$/,'')+s; } return n>=1e6?f(n/1e6,'M'):(n>=1e3?f(n/1e3,'K'):String(Math.max(0,n))); }
  function paint(){
    if(!ld) return;
    var b=ld.querySelectorAll('.ld-btn');
    for(var i=0;i<b.length;i++){ var on=b[i].getAttribute('data-vote')===mine; b[i].classList.toggle('active',on); b[i].setAttribute('aria-pressed',on?'true':'false'); }
    if(lc) lc.textContent=fmt(L);
  }
  var shown=false;
  function show(d){
    if(d&&typeof d.likes==='number') L=d.likes;
    if(!shown){ shown=true;
      if(vc){ if(d&&typeof d.views==='number'){ vc.textContent=d.views.toLocaleString('en-US')+(vc.hasAttribute('data-bare')?'':' views'); vc.style.visibility='visible'; } else { var vb=vc.closest('.views,.hub-stat')||vc.parentNode; if(vb) vb.style.display='none'; } }
      if(lc){ if(d&&typeof d.likes==='number') lc.style.visibility='visible'; else lc.style.display='none'; }
    }
    paint();
  }
  var live=false;
  function api(extra){
    return fetch('/views.php?slug='+encodeURIComponent(slug)+(extra||''),{cache:'no-store'})
      .then(function(r){return r.ok?r.json():null;});
  }
  paint();
  if(ld){
    ld.addEventListener('click',function(e){
      var btn=e.target.closest('.ld-btn'); if(!btn) return;
      var type=btn.getAttribute('data-vote'), prev=mine;
      mine=(mine===type)?'':type;
      var action=mine===''?('un'+type):type;
      if(type==='like') L+=(mine==='like')?1:-1; else if(prev==='like') L-=1;
      try{ if(mine) localStorage.setItem(key,mine); else localStorage.removeItem(key); }catch(e){}
      paint();
      if(live) api('&vote='+action+'&prev='+(prev&&prev!==type?prev:'')).then(function(d){ if(d&&typeof d.likes==='number'){ L=d.likes; paint(); } }).catch(function(){});
    });
  }
  if(!live){ var hh=0; for(var ii=0;ii<slug.length;ii++) hh=(hh*31+slug.charCodeAt(ii))>>>0; show({views:20+hh%21, likes:3+(hh>>>7)%8+(mine==='like'?1:0)}); return; }
  api('').then(function(d){ show(d||undefined); }).catch(function(){ show(); });
})();
document.addEventListener('DOMContentLoaded',function(){
  var btn=document.querySelector('.js--open-menu');
  if(btn){btn.addEventListener('click',function(){btn.closest('.menu').classList.toggle('open');});}
  var start=document.querySelector('.player-overlay__start');
  if(start){
    start.addEventListener('click',function(e){
      e.preventDefault();
      var overlay=document.querySelector('.player-overlay');
      var frame=document.querySelector('.game-offer__window__frame');
      overlay.style.display='none';
      var win=document.querySelector('.game-offer__window'); if(win) win.classList.add('is-playing');
      frame.style.display='block';
      var fsBtn=document.querySelector('.btn-fullscreen');
      if(fsBtn) fsBtn.style.visibility='visible';
      var iframe=document.createElement('iframe');
      iframe.src=start.getAttribute('data-src');
      iframe.setAttribute('scrolling','no');
      iframe.setAttribute('allowfullscreen','');
      iframe.setAttribute('allow','fullscreen; autoplay; gamepad');
      var nm=document.querySelector('.player-overlay-name');
      iframe.title=nm?nm.textContent:'Game';
      iframe.setAttribute('frameborder','0');
      iframe.setAttribute('rel','nofollow');
      iframe.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;border:0';
      frame.appendChild(iframe);
    });
  }
  var fsBtn=document.querySelector('.btn-fullscreen');
  if(fsBtn){
    var fsOn=null, fsAnc=[];
    var fakeOff=function(){
      if(!fsOn) return;
      fsOn.classList.remove('gs-fs'); document.documentElement.classList.remove('gs-fs-lock');
      fsAnc.forEach(function(a){ a.classList.remove('gs-fs-anc'); }); fsAnc=[];
      var x=fsOn.querySelector('.gs-fs-close'); if(x) x.parentNode.removeChild(x);
      fsOn=null;
    };
    var fakeOn=function(f){
      fsOn=f; f.classList.add('gs-fs'); document.documentElement.classList.add('gs-fs-lock');
      for(var a=f.parentElement; a&&a!==document.body; a=a.parentElement){ a.classList.add('gs-fs-anc'); fsAnc.push(a); }
      var x=document.createElement('button'); x.type='button'; x.className='gs-fs-close'; x.setAttribute('aria-label','Exit fullscreen'); x.innerHTML='&times;';
      x.addEventListener('click',function(){ if(history.state&&history.state.gsfs) history.back(); else fakeOff(); });
      f.appendChild(x);
      try{ history.pushState({gsfs:1},''); }catch(err){}
    };
    window.addEventListener('popstate',fakeOff);
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&fsOn){ if(history.state&&history.state.gsfs) history.back(); else fakeOff(); } });
    fsBtn.addEventListener('click',function(e){
      e.preventDefault();
      var frame=document.querySelector('.game-offer__window__frame');
      if(!frame) return;
      if(fsOn){ if(history.state&&history.state.gsfs) history.back(); else fakeOff(); return; }
      var req=frame.requestFullscreen||frame.webkitRequestFullscreen;
      var isFs=function(){ return !!(document.fullscreenElement||document.webkitFullscreenElement); };
      var done=false, fallback=function(){ if(done) return; done=true; if(!isFs()) fakeOn(frame); };
      if(req){
        try{ var p=req.call(frame); if(p&&p.then) p.then(function(){ done=true; if(fsOn&&isFs()) fakeOff(); },fallback); }catch(err){ fallback(); return; }
        setTimeout(function(){ if(isFs()) done=true; else fallback(); },350);
        return;
      }
      fallback();
    });
  }
  function toast(t){ var d=document.createElement('div'); d.className='hub-toast'; d.setAttribute('role','status'); d.textContent=t; document.body.appendChild(d); setTimeout(function(){ d.remove(); },2200); }
  var rl=document.querySelector('.hub-reload');
  if(rl) rl.addEventListener('click',function(){ var f=document.querySelector('.game-offer__window__frame iframe'); if(!f) return; try{ f.contentWindow.location.reload(); }catch(e){ f.src=f.src; } });
  var sh=document.querySelector('.hub-share');
  if(sh) sh.addEventListener('click',function(){
    var u=location.href.split('#')[0];
    if(navigator.share){ navigator.share({title:document.title,url:u}).catch(function(){}); }
    else if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(u).then(function(){ toast('Link copied'); },function(){ toast(u); }); }
    else { toast(u); }
  });
  var rnd=document.querySelector('.js-random');
  if(rnd) rnd.addEventListener('click',function(e){
    var a=document.querySelectorAll('.game-card .thumb a,.character-games__list a'), l=[], i;
    for(i=0;i<a.length;i++){ var h=a[i].getAttribute('href'); if(h&&h.charAt(0)==='/'&&h!==location.pathname&&l.indexOf(h)<0) l.push(h); }
    if(l.length){ e.preventDefault(); location.href=l[Math.floor(Math.random()*l.length)]; }
  });
  document.addEventListener('click',function(e){
    var m=document.querySelector('.menu.open');
    if(m&&!e.target.closest('.menu nav')&&!e.target.closest('.btn-menu')) m.classList.remove('open');
  });
  var up=document.createElement('button');
  up.type='button'; up.className='to-top'; up.setAttribute('aria-label','Back to top'); up.title='Back to top';
  up.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(up);
  var ticking=false;
  function chk(){ ticking=false; up.classList.toggle('show',(window.pageYOffset||document.documentElement.scrollTop)>300); }
  window.addEventListener('scroll',function(){ if(!ticking){ ticking=true; requestAnimationFrame(chk); } },{passive:true});
  up.addEventListener('click',function(){
    var calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top:0,behavior:calm?'auto':'smooth'});
  });
  chk();
});
/* School template: "More Games" button under the grid — every click adds 2 rows.
   Category pages: all games are already in the HTML; the first 4 rows show, the rest wait.
   Home / game pages: the "Related" grid continues with games from /assets/games-feed.json.
   Nothing loads by itself while scrolling. */
(function(){
  var B=document.body;
  if(!B||!B.classList.contains('tpl-school')||!window.fetch) return;
  if(/^\/search\//.test(location.pathname)) return;
  var grid=document.querySelector('.similiar-games .catalog__list')||document.querySelector('.catalog .catalog__list');
  if(!grid) return;
  var tpl=grid.querySelector('.game-card');
  if(!tpl) return;
  var isCat=!grid.closest('.similiar-games');
  var ROWS=2, busy=false, done=false, queue=[], feed=null, io=null;
  function cols(){ var t=getComputedStyle(grid).gridTemplateColumns||''; var n=t.split(' ').filter(function(x){return x&&x!=='0px';}).length; return n||6; }
  if(isCat){
    var cards=[].slice.call(grid.querySelectorAll('.game-card')), first=cols()*4;
    queue=cards.slice(first);
    if(!queue.length) return;
    queue.forEach(function(c){ c.classList.add('sc-wait'); });
  }
  var sentinel=document.createElement('div'); sentinel.className='sc-sentinel';
  var btn=document.createElement('button'); btn.type='button'; btn.className='sc-more-btn';
  btn.innerHTML='<span></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  btn.firstChild.textContent=B.getAttribute('data-sc-more')||'More Games';
  grid.parentNode.insertBefore(sentinel, grid.nextSibling);
  sentinel.parentNode.insertBefore(btn, sentinel.nextSibling);
  function cleanup(){ done=true; if(io) io.disconnect(); if(btn.parentNode) btn.parentNode.removeChild(btn); if(sentinel.parentNode) sentinel.parentNode.removeChild(sentinel); }
  function makeCard(g){
    var c=tpl.cloneNode(true);
    c.classList.remove('sc-wait');
    [].forEach.call(c.querySelectorAll('a'),function(a){ a.setAttribute('href','/'+g.s+'/'); });
    var img=c.querySelector('img');
    if(img){ img.removeAttribute('srcset'); img.setAttribute('loading','lazy'); img.src=g.i; img.alt=g.n; }
    var nm=c.querySelector('.name a'); if(nm) nm.textContent=g.n;
    c.classList.add('sc-in');
    return c;
  }
  function getFeed(cb){
    if(feed) return cb();
    fetch('/assets/games-feed.json',{cache:'no-cache'}).then(function(r){ return r.json(); }).then(function(d){
      var have={}; have[location.pathname]=1;
      [].forEach.call(grid.querySelectorAll('.game-card a[href]'),function(a){ have[a.getAttribute('href')]=1; });
      feed=(Array.isArray(d)?d:[]).filter(function(g){ return g&&g.s&&!have['/'+g.s+'/']; });
      if(location.pathname!=='/'){ // each game page continues in its own order (stable per page)
        var x=2166136261, p=location.pathname, i, j, t;
        for(i=0;i<p.length;i++){ x^=p.charCodeAt(i); x=Math.imul(x,16777619)>>>0; }
        for(i=feed.length-1;i>0;i--){ x^=x<<13; x>>>=0; x^=x>>>17; x^=x<<5; x>>>=0; j=x%(i+1); t=feed[i]; feed[i]=feed[j]; feed[j]=t; }
      }
      cb();
    }).catch(function(){ cleanup(); });
  }
  function finish(end){
    busy=false;
    if(end) cleanup();
  }
  function step(){
    if(busy||done) return; busy=true;
    var n=cols()*ROWS;
    if(isCat){
      queue.splice(0,n).forEach(function(c){ c.classList.remove('sc-wait'); c.classList.add('sc-in'); });
      finish(!queue.length);
    } else getFeed(function(){
      if(done) return;
      var f=document.createDocumentFragment();
      feed.splice(0,n).forEach(function(g){ f.appendChild(makeCard(g)); });
      grid.appendChild(f);
      finish(!feed.length);
    });
  }
  btn.addEventListener('click',step);
})();
