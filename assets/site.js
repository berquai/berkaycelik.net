/* berkaycelik.net · bütün sayfaların ortak betiği */

function L(tr,en){ return document.body.classList.contains('en') ? en : tr; }

function setLang(l){
  document.body.classList.toggle('en', l==='en');
  document.documentElement.lang = l;
  var t=document.getElementById('btn-tr'), e=document.getElementById('btn-en');
  if(t) t.classList.toggle('on', l==='tr');
  if(e) e.classList.toggle('on', l==='en');
  try{ localStorage.setItem('lang', l); }catch(err){}
  // Başlık, açıklama ve kanonik adres seçili dile göre
  var t0=document.querySelector('title'), d0=document.querySelector('meta[name="description"]'), c0=document.querySelector('link[rel="canonical"]');
  [[t0,'textContent'],[d0,'content']].forEach(function(p){
    var el=p[0]; if(!el || !el.getAttribute('data-en')) return;
    if(!el.hasAttribute('data-tr')) el.setAttribute('data-tr', p[1]==='content' ? el.content : el.textContent);
    var v=el.getAttribute(l==='en'?'data-en':'data-tr');
    if(p[1]==='content') el.content=v; else document.title=v;
  });
  if(c0){ c0.href=c0.href.split('?')[0]+(l==='en'?'?lang=en':''); }
  // Adres çubuğu paylaşılabilir kalsın
  try{
    var u=new URL(location.href);
    if(l==='en') u.searchParams.set('lang','en'); else u.searchParams.delete('lang');
    if(u.href!==location.href) history.replaceState(null,'',u.href);
  }catch(err){}
}

function copyMail(){
  var a='info@berkaycelik.net', b=document.getElementById('copybtn');
  function done(){ b.innerHTML=L('Kopyalandı','Copied'); setTimeout(function(){ b.innerHTML='<span data-tr>Kopyala</span><span data-en>Copy</span>'; },2000); }
  if(navigator.clipboard){ navigator.clipboard.writeText(a).then(done,function(){}); }
}

// İletişim formu
(function(){
  var f=document.getElementById('cform'); if(!f) return;
  var st=document.getElementById('fstatus'), btn=document.getElementById('sendbtn');
  // Uygulama sayfasından ?konu=… ile gelindiyse konu seçili gelir
  try{
    var k=new URLSearchParams(location.search).get('konu');
    if(k) [].forEach.call(f.konu.options, function(o){ if(o.value===k || o.text===k) f.konu.value=o.value; });
  }catch(e){}
  f.addEventListener('submit', function(e){
    e.preventDefault();
    if(!f.checkValidity()){ st.className='fstatus err'; st.textContent=L('Lütfen bütün alanları eksiksiz doldurunuz.','Please fill in all fields.'); return; }
    btn.disabled=true; st.className='fstatus'; st.textContent=L('Gönderiliyor…','Sending…');
    var d=new FormData(f); d.set('subject','berkaycelik.net: '+f.konu.value);
    fetch('https://api.web3forms.com/submit',{method:'POST',body:d,headers:{'Accept':'application/json'}})
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(j.success){ f.reset(); st.className='fstatus ok'; st.textContent=L('Mesajınız iletildi. Teşekkür ederim.','Your message has been sent. Thank you.'); }
        else { throw 0; }
      })
      .catch(function(){ st.className='fstatus err'; st.textContent=L('Mesaj gönderilemedi. Lütfen daha sonra yeniden deneyiniz ya da e-posta ile yazınız.','The message could not be sent. Please try again later or write by e-mail.'); })
      .then(function(){ btn.disabled=false; });
  });
})();

// Sürüm bilgisi ve geliştirme günlüğü GitHub'dan çekilir; ulaşılamazsa sayfadaki hazır değerler kalır.
(function(){
  var TR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  var EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var NAMES={'goz-konforu':'Göz Konforu','metin-dinleyici':'Metin Dinleyici','tez-denetci':'Tez Denetçi'}, SHOW=5, MINI=3;
  function esc(t){ return String(t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function day(iso){
    var d=new Date(iso); if(isNaN(d)) return null;
    var n=d.getDate(), m=d.getMonth(), y=d.getFullYear();
    return '<span data-tr>'+n+' '+TR[m]+' '+y+'</span><span data-en>'+n+' '+EN[m]+' '+y+'</span>';
  }
  function ver(tag){ var v=String(tag||'').replace(/^v/i,''); return /^[0-9][0-9A-Za-z.\-]*$/.test(v) ? v : null; }
  function notes(body){
    var L=String(body||'').split(/\r?\n/), out=[], on=false;
    for(var k=0;k<L.length;k++){
      var s=L[k].trim();
      if(/yenilik/i.test(s) && !/^[-*]\s/.test(s)){ on=true; continue; }
      if(!on) continue;
      if(/^[-*]\s+/.test(s)){ out.push(s.replace(/^[-*]\s+/,'')); continue; }
      if(s==='') continue;
      if(out.length) break;
    }
    return out.map(function(x){
      var m=x.match(/^\*\*(.+?)\*\*/);
      if(m) return m[1].trim().replace(/[:：]\s*$/,'');
      var t=x.replace(/\*\*|`/g,''), dot=t.indexOf('. ');
      if(dot>20 && dot<120) t=t.slice(0,dot+1);
      if(t.length>90){ t=t.slice(0,90); t=t.slice(0,t.lastIndexOf(' '))+'…'; }
      return t;
    });
  }
  var log=document.getElementById('log'), mini=document.getElementById('log-mini'), more=document.getElementById('log-more');
  if(more && log) more.addEventListener('click', function(){
    [].forEach.call(log.querySelectorAll('.log-item[hidden]'), function(li){ li.hidden=false; });
    more.hidden=true;
  });
  if(!window.fetch) return;

  // Hangi depolara bakılacak: kartlardaki sürüm satırları ya da (günlük varsa) bütün Windows programları
  var targets=[];
  [].forEach.call(document.querySelectorAll('.ver[data-repo]'), function(el){
    targets.push({repo:el.getAttribute('data-repo'), rel:el.getAttribute('data-kind')==='release', el:el});
  });
  if((log || mini) && !targets.some(function(t){ return t.rel; })){
    Object.keys(NAMES).forEach(function(r){ targets.push({repo:r, rel:true, el:null}); });
  }

  var all=[], jobs=targets.map(function(t){
    var url='https://api.github.com/repos/berquai/'+t.repo+(t.rel?'/releases?per_page=30':'');
    return fetch(url,{headers:{'Accept':'application/vnd.github+json'}})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(j){
        if(!t.rel){ var d0=day(j.pushed_at); if(d0 && t.el) t.el.querySelector('.d').innerHTML=d0; return; }
        var list=j.filter(function(r){ return !r.draft && !r.prerelease && ver(r.tag_name) && day(r.published_at); });
        if(!list.length) return;
        if(t.el){
          t.el.querySelector('.d').innerHTML=day(list[0].published_at);
          t.el.querySelector('.v').innerHTML='<span data-tr>Sürüm</span><span data-en>Version</span> '+esc(ver(list[0].tag_name));
        }
        list.forEach(function(r){ if(/^https:\/\/github\.com\//.test(r.html_url)) all.push({d:r.published_at, name:NAMES[t.repo]||t.repo, v:ver(r.tag_name), url:r.html_url, n:notes(r.body)}); });
      })
      .catch(function(){ all.failed=true; });
  });

  function item(i, k, limit, pointsMax){
    var pts=i.n.slice(0,pointsMax).map(function(t){ return '<li>'+esc(t)+'</li>'; }).join('');
    if(i.n.length>pointsMax) pts+='<li class="log-plus"><span data-tr>ve '+(i.n.length-pointsMax)+' yenilik daha</span><span data-en>and '+(i.n.length-pointsMax)+' more</span></li>';
    return '<li class="log-item"'+(k>=limit?' hidden':'')+'><time datetime="'+esc(i.d.slice(0,10))+'">'+day(i.d)+'</time><div><h3><a href="'+esc(i.url)+'">'+esc(i.name+' '+i.v)+'</a></h3>'+(pts?'<ul>'+pts+'</ul>':'')+'</div></li>';
  }
  Promise.all(jobs).then(function(){
    if(all.failed || !all.length) return;
    all.sort(function(a,b){ return a.d<b.d ? 1 : -1; });
    if(log){
      log.innerHTML=all.map(function(i,k){ return item(i,k,SHOW,3); }).join('');
      if(more) more.hidden=all.length<=SHOW;
    }
    if(mini) mini.innerHTML=all.slice(0,MINI).map(function(i,k){ return item(i,k,MINI,2); }).join('');
  });
})();

// Ekran görüntüsü galerisi
(function(){
  var lb=document.getElementById('lb'); if(!lb) return;
  var img=document.getElementById('lb-img'), c=document.getElementById('lb-c'),
      prev=document.getElementById('lb-prev'), next=document.getElementById('lb-next'), list=[], i=0, back=null;
  function show(){ img.src=list[i]; img.alt=back ? back.querySelector('img').alt : ''; c.textContent=list.length>1 ? (i+1)+' / '+list.length : '';
    prev.hidden=next.hidden=list.length<2; }
  function open(btn){ back=btn; list=btn.getAttribute('data-shots').split('|'); i=0; show(); lb.hidden=false; document.body.style.overflow='hidden'; document.getElementById('lb-x').focus(); }
  function close(){ lb.hidden=true; img.removeAttribute('src'); document.body.style.overflow=''; if(back) back.focus(); }
  function step(d){ i=(i+d+list.length)%list.length; show(); }
  [].forEach.call(document.querySelectorAll('.shot'), function(b){ b.addEventListener('click', function(){ open(b); }); });
  document.getElementById('lb-x').addEventListener('click', close);
  prev.addEventListener('click', function(e){ e.stopPropagation(); step(-1); });
  next.addEventListener('click', function(e){ e.stopPropagation(); step(1); });
  lb.addEventListener('click', function(e){ if(e.target===lb) close(); });
  document.addEventListener('keydown', function(e){
    if(lb.hidden) return;
    if(e.key==='Escape') close(); else if(e.key==='ArrowLeft') step(-1); else if(e.key==='ArrowRight') step(1);
  });
})();

// Dil tercihi
try{
  var q = new URLSearchParams(location.search).get('lang');
  var saved = localStorage.getItem('lang');
  if(q==='en' || q==='tr'){ setLang(q); }
  else if(saved){ setLang(saved); }
  else if((navigator.language||'').slice(0,2)!=='tr'){ setLang('en'); }
}catch(e){}
