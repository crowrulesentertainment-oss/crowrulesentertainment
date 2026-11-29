/* CrowRules Sitewide Universal Shell V11
 * One Account. One Universe.
 * Universal navigation + membership + resilient Supabase auth bridge.
 * Browser-safe, duplicate-loader resistant, bounded startup, accessible menus.
 */
(function(){
'use strict';

if(window.__CrowRulesSitewideV11Booted)return;
window.__CrowRulesSitewideV9Booted=true;

const CONFIG={
  supabaseUrl:'https://cevylpnoexugwgygvtgu.supabase.co',
  supabaseKey:'sb_publishable_AdfM5y6RqvF3tbvEVzDZSg_JuGTQLD-',
  storageKey:'crowrules-universal-session-v1',
  membership:'https://crowrulesentertainment-oss.github.io/members/',
  home:'https://crowrulesentertainment-oss.github.io/crowrulesentertainment/',
};

const NAV_GROUPS=[
 {label:'UNIVERSE',items:[
  ['CrowRules Entertainment',CONFIG.home],
  ['CrowRules TV','https://crowrulesentertainment-oss.github.io/crowrulestv/'],
  ['Tacoma Nights','https://crowrulesentertainment-oss.github.io/tacomanights/'],
  ['Back Deck Live','https://crowrulesentertainment-oss.github.io/backdecklive/']
 ]},
 {label:'STORIES & MEDIA',items:[
  ['CrowRules Podcasting','https://crowrulesentertainment-oss.github.io/podcasting/'],
  ['CrowRules Memorials','https://crowrulesentertainment-oss.github.io/memorials/'],
  ['Dreamscapes','https://crowrulesentertainment-oss.github.io/dreamscapes/'],
  ['Bonded in Mystery','https://crowrulesentertainment-oss.github.io/bonded-in-mystery/'],
  ['Spectrum Awards','https://crowrulesentertainment-oss.github.io/spectrum/']
 ]},
 {label:'COMMUNITY',items:[
  ['Tacoma Community Hub','https://crowrulesentertainment-oss.github.io/tacoma/'],
  ['CrowSpace','https://crowrulesentertainment-oss.github.io/crowspace/'],
  ['Student Podcast','https://crowrulesentertainment-oss.github.io/studentpodcast/'],
  ['CrowRules Yearbooks','https://crowrulesentertainment-oss.github.io/yearbooks/'],
  ['CrowRules Records','https://crowrulesentertainment-oss.github.io/records/']
 ]},
 {label:'SPORTS',items:[
  ['CrowRules Sports','https://crowrulesentertainment-oss.github.io/sports/']
 ]},
 {label:'PARTNERSHIPS',items:[
  ['Media Partners','https://crowrulesentertainment-oss.github.io/crowrulesentertainment/media-partners.html'],
  ['Kit Creator Profile','https://crowrules-entertainment.kit.com/profile']
 ]},
 {label:'SHOP',items:[
  ['Official CrowRules Merchandise','https://jonathan-riehle-shop.fourthwall.com/']
 ]}
];

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const withTimeout=(promise,ms,label)=>{
 let timer;
 return Promise.race([
   Promise.resolve(promise),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label||'Timed out')),ms)})
 ]).finally(()=>clearTimeout(timer));
};

function ensureFavicon(){
 const href='https://crowrulesentertainment-oss.github.io/crowrulesentertainment/favicon.svg?v=1';
 let icon=document.querySelector('link[rel="icon"]');
 if(!icon){icon=document.createElement('link');icon.rel='icon';document.head.appendChild(icon);}
 icon.type='image/svg+xml';
 icon.href=href;
 let shortcut=document.querySelector('link[rel="shortcut icon"]');
 if(!shortcut){shortcut=document.createElement('link');shortcut.rel='shortcut icon';document.head.appendChild(shortcut);}
 shortcut.type='image/svg+xml';
 shortcut.href=href;
}

function loadSDK(){
 if(window.supabase?.createClient)return Promise.resolve(window.supabase);
 const existing=document.querySelector('script[data-crowrules-supabase-sdk]');
 if(existing){
  return withTimeout(new Promise((resolve,reject)=>{
   if(window.supabase?.createClient)return resolve(window.supabase);
   const ok=()=>window.supabase?.createClient?resolve(window.supabase):reject(new Error('Supabase SDK loaded without client'));
   existing.addEventListener('load',ok,{once:true});
   existing.addEventListener('error',()=>reject(new Error('Supabase SDK failed')), {once:true});
  }),10000,'Supabase SDK load timed out');
 }
 return withTimeout(new Promise((resolve,reject)=>{
  const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s.async=true;
  s.dataset.crowrulesSupabaseSdk='true';
  s.onload=()=>window.supabase?.createClient?resolve(window.supabase):reject(new Error('Supabase SDK loaded without client'));
  s.onerror=()=>reject(new Error('Supabase SDK failed to load'));
  document.head.appendChild(s);
 }),10000,'Supabase SDK load timed out');
}

function css(){
 if(document.getElementById('cr-sitewide-css'))return;
 const s=document.createElement('style');
 s.id='cr-sitewide-css';
 s.textContent=`
.cr-sitewide{position:fixed;top:0;left:0;right:0;z-index:99999;background:rgba(3,4,10,.97);backdrop-filter:blur(18px);border-bottom:1px solid rgba(120,239,255,.28);padding-top:env(safe-area-inset-top,0px);font:700 11px Arial,sans-serif}
.cr-sw-in{max-width:1500px;margin:auto;min-height:52px;display:flex;align-items:center;gap:7px;padding:6px 14px}
.cr-sw-brand{font:900 14px Arial;color:#fff;text-decoration:none;white-space:nowrap;margin-right:3px}.cr-sw-brand b{color:#78efff}
.cr-sw-nav{display:flex;align-items:center;gap:4px;overflow:visible;flex:1;min-width:0}
.cr-sw-drop{position:relative;flex:none}.cr-sw-drop>button{color:#cbd5e1;padding:8px 10px;border:1px solid transparent;border-radius:8px;background:transparent;font:800 10px Arial;white-space:nowrap;cursor:pointer}
.cr-sw-drop>button:hover,.cr-sw-drop.open>button{border-color:#78efff33;background:#78efff0d;color:#fff}
.cr-sw-drop>button .chev{font-size:9px;color:#78efff;margin-left:3px}
.cr-sw-menu{position:fixed;z-index:100002;min-width:210px;max-width:calc(100vw - 20px);padding:7px;background:rgba(7,11,22,.99);border:1px solid #78efff55;border-radius:12px;display:grid;gap:3px;box-shadow:0 20px 60px #000b;max-height:calc(100vh - 80px);overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;opacity:0;visibility:hidden;pointer-events:none;transform:translateY(-14px);transform-origin:top left;transition:opacity .22s ease,transform .28s cubic-bezier(.2,.75,.25,1),visibility .28s}
.cr-sw-drop.open>.cr-sw-menu{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0)}
.cr-sw-menu .cr-sw-heading{padding:6px 9px 4px;color:#78efff;font-size:8px;letter-spacing:.15em}
.cr-sw-menu a,.cr-sw-menu button{display:block;width:100%;padding:10px 9px;border:0;border-radius:8px;background:transparent;color:#fff;text-align:left;text-decoration:none;cursor:pointer;font:700 10px Arial}
.cr-sw-menu a:hover,.cr-sw-menu button:hover,.cr-sw-menu a:focus-visible,.cr-sw-menu button:focus-visible{background:#78efff0d;outline:none}
.cr-sw-menu a.cr-sw-current{background:#78efff12;color:#78efff}
.cr-sw-membership{border-color:#78efff44!important;background:linear-gradient(135deg,#087e98aa,#654bb3aa)!important;color:#fff!important}
.cr-sw-close{color:#cbd5e1;padding:8px 10px;border:1px solid #78efff33;border-radius:8px;background:transparent;font:900 9px Arial;letter-spacing:.06em;line-height:1.2;cursor:pointer;flex:none;white-space:nowrap}.cr-sw-close:hover,.cr-sw-close:focus-visible{color:#fff;border-color:#78efff55;background:#78efff0d;outline:none}
.cr-sw-visitor{display:inline-flex;align-items:center;gap:5px;flex:none;padding:8px 10px;border:1px solid rgba(120,239,255,.28);border-radius:8px;background:rgba(120,239,255,.06);color:#78efff;font:900 9px Arial;letter-spacing:.04em;white-space:nowrap;font-variant-numeric:tabular-nums}.cr-sw-visitor::before{content:'●';font-size:7px;color:#6affaa;text-shadow:0 0 7px #6affaa}
.cr-sw-account{margin-left:auto;color:#fff;padding:8px 10px;border:1px solid #78efff33;border-radius:8px;background:transparent;font:800 10px Arial;white-space:nowrap;cursor:pointer}
.cr-sw-account:hover,.cr-sw-account:focus-visible{background:#78efff0d;outline:none}
.cr-sw-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#6affaa;box-shadow:0 0 8px #6affaa;margin-right:6px}
.cr-sw-dot.offline{background:#ffb86b;box-shadow:0 0 8px #ffb86b}
.cr-sw-account-menu{position:fixed;right:14px;top:76px;z-index:100003;min-width:230px;padding:7px;background:#070b16;border:1px solid #78efff33;border-radius:12px;display:none;gap:3px;box-shadow:0 20px 60px #000b}
.cr-sw-account-menu.open{display:grid}
.cr-sw-account-menu a,.cr-sw-account-menu button{padding:10px 9px;border:0;border-radius:8px;background:transparent;color:#fff;text-align:left;text-decoration:none;cursor:pointer;font:700 10px Arial}
.cr-sw-account-menu a:hover,.cr-sw-account-menu button:hover{background:#78efff0d}
.cr-sw-account-menu .membership-link{color:#78efff}.cr-sw-divider{height:1px;background:#ffffff12;margin:3px 4px}
.cr-sw-status{padding:8px 9px 5px;color:#8fa2b8;font:700 9px Arial;line-height:1.4}
body{scroll-padding-top:90px}.cr-sitewide.cr-sw-hidden{display:none}.cr-sw-reopen{position:fixed;top:12px;left:10px;z-index:100001;display:none;padding:10px 14px;border:1px solid #78efff66;border-radius:9px;background:rgba(3,4,10,.97);color:#78efff;font:900 10px Arial;letter-spacing:.07em;cursor:pointer;box-shadow:0 10px 30px #0008}.cr-sw-reopen:hover,.cr-sw-reopen:focus-visible{background:#78efff12;color:#fff;outline:none}.cr-sw-nav-closed{scroll-padding-top:20px}
.cr-universal-notice{position:fixed;bottom:90px;left:50%;transform:translateX(-50%);width:min(1100px,calc(100vw - 28px));z-index:100004;display:flex;align-items:center;gap:14px;padding:13px 16px;border:1px solid rgba(120,239,255,.35);border-left:4px solid #78efff;border-radius:12px;background:rgba(5,10,22,.98);color:#f5f8ff;box-shadow:0 18px 50px #0009;font:600 13px/1.5 Arial,sans-serif}
.cr-universal-notice[data-severity="warning"]{border-left-color:#ffbf69;border-color:#ffbf6944}.cr-universal-notice[data-severity="important"]{border-left-color:#ff647c;border-color:#ff647c55}
.cr-universal-notice-copy{min-width:0;flex:1}.cr-universal-notice-title{display:block;margin:0 0 3px;color:#78efff;font-weight:900;letter-spacing:.04em}.cr-universal-notice[data-severity="warning"] .cr-universal-notice-title{color:#ffbf69}.cr-universal-notice[data-severity="important"] .cr-universal-notice-title{color:#ff8496}
.cr-universal-notice-message{margin:0;color:#e5eaf5}.cr-universal-notice-action{flex:none;padding:8px 12px;border:1px solid #78efff66;border-radius:8px;color:#78efff;text-decoration:none;font-weight:800;white-space:nowrap}.cr-universal-notice-dismiss{flex:none;border:0;background:transparent;color:#b8c3d8;font-size:20px;cursor:pointer;padding:4px 7px}
@media(max-width:600px){.cr-universal-notice{bottom:100px;align-items:flex-start;gap:8px;padding:11px}.cr-universal-notice-action{font-size:11px;padding:7px 8px}.cr-universal-notice-message{font-size:12px}}
@media(prefers-reduced-motion:reduce){.cr-universal-notice{scroll-behavior:auto}}
@media(max-width:850px){.cr-sw-in{flex-wrap:wrap}.cr-sw-nav{order:3;flex-basis:100%;display:flex;flex-wrap:wrap;overflow:visible;padding-bottom:2px;scrollbar-width:none}.cr-sw-nav::-webkit-scrollbar{display:none}.cr-sw-account{margin-left:auto}.cr-sw-drop>button{font-size:9px;padding:7px 8px}.cr-sw-brand{font-size:13px}}
@media(max-width:520px){.cr-sw-in{padding:6px 9px}.cr-sw-brand{font-size:12px}.cr-sw-account{font-size:9px;padding:7px 8px}.cr-sw-account-menu{right:9px;top:66px;width:calc(100vw - 18px)}}
`;
 document.head.appendChild(s);
}

function loadPodcastingNavigation(){
 if(!location.pathname.includes('/podcasting/'))return;
 if(window.__CrowRulesPodcastingNavV8)return;
 if(document.querySelector('script[data-crowrules-podcasting-nav]'))return;
 const s=document.createElement('script');
 s.src='https://crowrulesentertainment-oss.github.io/crowrulesentertainment/js/crowrules-podcasting-nav.js?v=8';
 s.defer=true;
 s.dataset.crowrulesPodcastingNav='true';
 s.onload=()=>window.dispatchEvent(new CustomEvent('crowrules-podcasting-nav-ready'));
 s.onerror=()=>console.warn('[CrowRules sitewide] Podcasting navigation failed to load');
 document.head.appendChild(s);
}

function closeDrops(except){
 document.querySelectorAll('.cr-sw-drop.open').forEach(x=>{
  if(x!==except){x.classList.remove('open');x.querySelector(':scope>button')?.setAttribute('aria-expanded','false')}
 });
}

function positionDrop(drop){
 const btn=drop.querySelector(':scope>button'),menu=drop.querySelector(':scope>.cr-sw-menu');
 if(!btn||!menu)return;
 const r=btn.getBoundingClientRect(),w=Math.min(320,window.innerWidth-20);
 const left=Math.max(10,Math.min(r.left,window.innerWidth-w-10));
 // Navigation is fixed at the top: menus open below their triggers.
 const available=Math.max(90,window.innerHeight-r.bottom-16);
 const maxHeight=Math.max(90,Math.min(window.innerHeight-20,available));
 menu.style.maxHeight=maxHeight+'px';
 const h=Math.min(menu.scrollHeight||180,maxHeight);
 const top=Math.min(window.innerHeight-h-10,r.bottom+8);
 menu.style.left=left+'px';
 menu.style.top=top+'px';
}

function wireDropdowns(nav){
 nav.querySelectorAll('.cr-sw-drop>button').forEach(btn=>{
  btn.onclick=e=>{
   e.stopPropagation();
   const p=btn.parentElement,open=p.classList.contains('open');
   if(open){p.classList.remove('open');btn.setAttribute('aria-expanded','false');return;}
   closeDrops(p);
   positionDrop(p);
   requestAnimationFrame(()=>{
    p.classList.add('open');
    btn.setAttribute('aria-expanded','true');
   });
  };
  btn.onkeydown=e=>{
   if(e.key==='Escape'){closeDrops();btn.focus()}
   if(e.key==='ArrowDown'){e.preventDefault();btn.click();setTimeout(()=>btn.parentElement.querySelector('.cr-sw-menu a,.cr-sw-menu button')?.focus(),0)}
  };
 });
 nav.querySelectorAll('.cr-sw-menu a,.cr-sw-menu button').forEach(i=>i.onkeydown=e=>{
  if(e.key==='Escape'){const p=i.closest('.cr-sw-drop');closeDrops();p?.querySelector(':scope>button')?.focus()}
 });
}

function isCurrent(url){
 try{
  const a=new URL(url,location.href),b=new URL(location.href);
  return a.origin===b.origin && (a.pathname==='/'?b.pathname==='/':b.pathname.startsWith(a.pathname));
 }catch{return false}
}

function menuLink(label,url){
 return '<a role="menuitem" href="'+esc(url)+'"'+(isCurrent(url)?' class="cr-sw-current" aria-current="page"':'')+'>'+esc(label)+'</a>';
}

function renderAccount(menu,u,status){
 const signed=!!u && !!u.id;
 const onPodcasting=location.pathname.includes('/podcasting/');
 const profileBase='https://crowrulesentertainment-oss.github.io/podcasting/member-profile.html';
 const profileUrl=signed?profileBase+'?user='+encodeURIComponent(u.id):profileBase;
 const accountUrl='https://crowrulesentertainment-oss.github.io/members/';
 const returnUrl=encodeURIComponent(location.href);
 menu.innerHTML=signed
  ? '<a class="membership-link" href="'+CONFIG.membership+'">✦ Membership Center</a><a href="'+profileUrl+'">◉ My Profile</a><a href="'+accountUrl+'">⚙ Account</a><a href="'+accountUrl+'settings.html">◌ Settings</a><div class="cr-sw-status">Signed in as '+esc(u.email||u.user_metadata?.display_name||'CrowRules member')+'</div><div class="cr-sw-divider"></div><button id="cr-sw-out" type="button">↪ Sign Out</button>'
  : '<a class="membership-link" href="'+CONFIG.membership+'">✦ Explore Membership</a><a href="'+'https://crowrulesentertainment-oss.github.io/podcasting/login.html?redirect='+returnUrl+'">Log In</a><a href="'+'https://crowrulesentertainment-oss.github.io/podcasting/signup.html?redirect='+returnUrl+'">Create Universal Account</a><div class="cr-sw-status">'+esc(status||'Universal account ready')+'</div>';
}



async function applySitewideSettings(db){
 if(!db?.from)return;
 try{
  const {data,error}=await db.from('crowrules_sitewide_content').select('content').eq('page_key','global-settings').eq('is_published',true).maybeSingle();
  if(error)throw error;
  const content=data?.content||{};
  if(Array.isArray(content.navigationGroups)){
   const groups=content.navigationGroups.filter(g=>g&&typeof g.label==='string'&&Array.isArray(g.items)).map(g=>({
    label:g.label.slice(0,40),
    items:g.items.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&typeof x[1]==='string').map(x=>{
     try{const u=new URL(x[1],location.href);if(!['http:','https:'].includes(u.protocol))return null;return [x[0].slice(0,60),u.href]}catch(_){return null}
    }).filter(Boolean)
   })).filter(g=>g.items.length);
   if(groups.length)NAV_GROUPS.splice(0,NAV_GROUPS.length,...groups);
  }
  if(typeof content.footerAbout==='string'){
   const about=document.querySelector('.cr-footer-about');
   if(about)about.textContent=content.footerAbout.slice(0,500);
  }
  if(typeof content.companyTagline==='string'){
   const tagline=document.querySelector('.cr-footer-brand>p');
   if(tagline)tagline.textContent=content.companyTagline.slice(0,100);
  }
 }catch(err){console.warn('[CrowRules sitewide] Sitewide content settings unavailable:',err?.message||err)}
}


async function applyUniversalNotification(db){
 if(!db?.from)return;
 const existing=document.getElementById('cr-universal-notice');
 existing?.remove();
 try{
  const {data,error}=await db.from('crowrules_sitewide_content')
   .select('content,page_title,updated_at')
   .eq('page_key','universal-notification')
   .eq('is_published',true)
   .maybeSingle();
  if(error)throw error;
  const n=data?.content||{};
  if(n.type!=='universal_notification'||n.enabled!==true||n.publishTarget==="inbox")return;
  const now=Date.now();
  const start=n.startAt?Date.parse(n.startAt):NaN;
  const end=n.endAt?Date.parse(n.endAt):NaN;
  if(Number.isFinite(start)&&now<start)return;
  if(Number.isFinite(end)&&now>end)return;
  const title=String(n.title||data.page_title||'CrowRules Announcement').trim().slice(0,140);
  const message=String(n.message||'').trim().slice(0,1200);
  if(!message)return;
  const key='cr-universal-notice-dismissed-'+String(data.updated_at||'').replace(/[^0-9]/g,'');
  if(n.dismissible!==false){
   try{if(n.rememberDismissal!==false&&localStorage.getItem(key)==='1')return;}catch(_){}
  }
  const banner=document.createElement('aside');
  banner.id='cr-universal-notice';
  banner.className='cr-universal-notice';
  banner.dataset.severity=['info','warning','important'].includes(n.severity)?n.severity:'info';
  banner.setAttribute('role',banner.dataset.severity==='important'?'alert':'status');
  banner.setAttribute('aria-live',banner.dataset.severity==='important'?'assertive':'polite');
  const copy=document.createElement('div');copy.className='cr-universal-notice-copy';
  const heading=document.createElement('strong');heading.className='cr-universal-notice-title';heading.textContent=title;
  const body=document.createElement('p');body.className='cr-universal-notice-message';body.textContent=message;
  copy.append(heading,body);banner.appendChild(copy);
  if(typeof n.actionLabel==='string'&&n.actionLabel.trim()&&typeof n.actionUrl==='string'&&n.actionUrl.trim()){
   try{
    const url=new URL(n.actionUrl,location.href);
    if(['http:','https:'].includes(url.protocol)){
     const action=document.createElement('a');action.className='cr-universal-notice-action';
     action.href=url.href;action.textContent=n.actionLabel.trim().slice(0,60);
     banner.appendChild(action);
    }
   }catch(_){}
  }
  if(n.dismissible!==false){
   const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='cr-universal-notice-dismiss';
   dismiss.setAttribute('aria-label','Dismiss announcement');dismiss.textContent='×';
   dismiss.addEventListener('click',()=>{
    banner.remove();
    if(n.rememberDismissal!==false){try{localStorage.setItem(key,'1')}catch(_){}}
   });
   banner.appendChild(dismiss);
  }
  document.body.appendChild(banner);
 }catch(err){console.warn('[CrowRules sitewide] Universal notification unavailable:',err?.message||err)}
}

function ensureCorporateFooter(){
 let footer=document.querySelector('footer#cr-corporate-footer');
 if(!footer){
  footer=document.querySelector('body > footer, .home-shell > footer, body footer');
  if(!footer){footer=document.createElement('footer');document.body.appendChild(footer);}
  footer.id='cr-corporate-footer';
 }
 if(footer.dataset.crFooterReady==='1')return;
 footer.classList.add('cr-corporate-footer');
 footer.innerHTML=`
  <div class="cr-footer-inner">
   <div class="cr-footer-brand">
    <a class="cr-footer-wordmark" href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/">CROW<span>RULES</span></a>
    <p>One company. One universe.</p>
    <p class="cr-footer-about">An independent entertainment company building stories, creative opportunities, media and community from the Pacific Northwest.</p>
    <span class="cr-footer-location">TACOMA, WASHINGTON · PACIFIC NORTHWEST</span>
   </div>
   <div class="cr-footer-column"><h2>EXPLORE</h2>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/">Corporate Home</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/future.html">Our Future</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/media-partners.html">Media Partners</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/partnerships.html">Partnerships</a>
   </div>
   <div class="cr-footer-column"><h2>COMPANY</h2>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/mission.html">Our Mission</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/values.html">Our Values</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/employees.html">Our Team</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/contact.html">Contact</a>
   </div>
   <div class="cr-footer-column cr-footer-legal"><h2>LEGAL &amp; POLICIES</h2>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/legal-center.html">Legal Center <span aria-hidden="true">↗</span></a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/legal-center.html#terms">Terms of Use</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/legal-center.html#privacy">Privacy Notice</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/legal-center.html#community">Community Guidelines</a>
    <a href="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/legal-center.html#accessibility">Accessibility</a>
   </div>
  </div>
  <div class="cr-footer-bottom">
   <span>© <span data-cr-year></span> CrowRules Entertainment. All rights reserved.</span>
   <span class="cr-footer-tagline">ONE COMPANY. ONE UNIVERSE.</span>
  </div>`;
 footer.dataset.crFooterReady='1';
 const year=footer.querySelector('[data-cr-year]');if(year)year.textContent=String(new Date().getFullYear());
}
function ensureCorporateFooterStyles(){
 if(document.getElementById('cr-corporate-footer-css'))return;
 const style=document.createElement('style');style.id='cr-corporate-footer-css';
 style.textContent=`
 .cr-corporate-footer{position:relative;z-index:2;margin-top:70px;padding:0 24px!important;border-top:1px solid rgba(87,232,255,.2)!important;background:linear-gradient(180deg,rgba(8,11,22,.97),rgba(2,3,9,.99));color:#dce3f5!important;text-align:left!important;font:400 13px/1.6 Montserrat,Arial,sans-serif!important;letter-spacing:normal!important}
 .cr-footer-inner{width:min(1240px,100%);margin:auto;padding:58px 0 42px;display:grid;grid-template-columns:1.6fr repeat(3,minmax(130px,1fr));gap:42px}
 .cr-footer-wordmark{display:inline-block;color:#f7f8ff;text-decoration:none;font:900 23px/1 Orbitron,Arial,sans-serif;letter-spacing:.04em}.cr-footer-wordmark span{color:#57e8ff}
 .cr-footer-brand>p{color:#a8b2c8;margin:14px 0 0}.cr-footer-brand .cr-footer-about{max-width:330px;font-size:12px;line-height:1.8;color:#8994ad;margin-top:12px}
 .cr-footer-location{display:inline-block;margin-top:20px;color:#57e8ff;font:700 9px/1.5 Orbitron,Arial,sans-serif;letter-spacing:.14em}
 .cr-footer-column{display:flex;flex-direction:column;align-items:flex-start;gap:12px}.cr-footer-column h2{margin:2px 0 8px;color:#57e8ff;font:800 10px/1.3 Orbitron,Arial,sans-serif;letter-spacing:.17em}
 .cr-footer-column a{color:#aeb8cc;text-decoration:none;font-size:12px;transition:color .2s,transform .2s}.cr-footer-column a:hover,.cr-footer-column a:focus-visible{color:#fff;transform:translateX(3px);outline:none}.cr-footer-legal a:first-of-type{color:#fff;font-weight:800}
 .cr-footer-bottom{width:min(1240px,100%);margin:auto;border-top:1px solid rgba(255,255,255,.09);padding:20px 0 24px;display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;color:#758099;font:700 9px/1.5 Orbitron,Arial,sans-serif;letter-spacing:.08em}
 .cr-footer-tagline{color:#a9b5cb}
 @media(max-width:850px){.cr-footer-inner{grid-template-columns:repeat(2,minmax(0,1fr));gap:34px}.cr-footer-brand{grid-column:1/-1}}
 @media(max-width:520px){.cr-corporate-footer{padding:0 18px!important}.cr-footer-inner{padding:42px 0 32px;gap:28px 18px}.cr-footer-wordmark{font-size:20px}.cr-footer-column a{font-size:11px}.cr-footer-bottom{display:grid;gap:8px;font-size:8px}}
 @media(prefers-reduced-motion:reduce){.cr-footer-column a{transition:none}}
 `;
 document.head.appendChild(style);
}

function mount(state){
 css();ensureCorporateFooterStyles();ensureCorporateFooter();
 let bar=document.querySelector('.cr-sitewide');
 if(!bar){
  bar=document.createElement('div');
  bar.className='cr-sitewide';
  bar.innerHTML='<div class="cr-sw-in"><a class="cr-sw-brand" href="'+CONFIG.home+'">CROW<b>RULES</b></a><nav class="cr-sw-nav" aria-label="CrowRules universal navigation"></nav><button class="cr-sw-close" id="cr-sw-close" type="button" aria-label="Hide universal navigation" title="Hide navigation">− HIDE NAVIGATION</button><span class="cr-sw-visitor" aria-label="Sitewide visitor count"></span><button class="cr-sw-account" id="cr-sw-account" type="button" aria-haspopup="true" aria-expanded="false"><span class="cr-sw-dot"></span><span>CONNECTING</span></button></div>';
  document.body.prepend(bar);
 }
 const nav=bar.querySelector('.cr-sw-nav');
 const reopen=(()=>{let r=document.querySelector('.cr-sw-reopen');if(!r){r=document.createElement('button');r.className='cr-sw-reopen';r.id='cr-sw-reopen';r.type='button';r.textContent='☰ SHOW NAVIGATION';r.setAttribute('aria-label','Show CrowRules universal navigation');document.body.appendChild(r)}return r})();
 let navPreference='1';
 try{navPreference=localStorage.getItem('crowrules-sitewide-nav-closed')??'0'}catch(_){}
 const closed=navPreference!=='0';
 bar.classList.toggle('cr-sw-hidden',closed);document.body.classList.toggle('cr-sw-nav-closed',closed);reopen.style.display=closed?'block':'none';
 reopen.onclick=()=>{try{localStorage.setItem('crowrules-sitewide-nav-closed','0')}catch(_){}bar.classList.remove('cr-sw-hidden');document.body.classList.remove('cr-sw-nav-closed');reopen.style.display='none';bar.querySelector('#cr-sw-close')?.focus();};
 nav.innerHTML=NAV_GROUPS.map(g=>'<div class="cr-sw-drop"><button type="button" aria-haspopup="true" aria-expanded="false">'+esc(g.label)+' <span class="chev" aria-hidden="true">▾</span></button><div class="cr-sw-menu" role="menu"><div class="cr-sw-heading">'+esc(g.label)+'</div>'+g.items.map(x=>menuLink(x[0],x[1])).join('')+'</div></div>').join('')
  +'<div class="cr-sw-drop"><button class="cr-sw-membership" type="button" aria-haspopup="true" aria-expanded="false">MEMBERSHIP <span class="chev" aria-hidden="true">▾</span></button><div class="cr-sw-menu" role="menu"><div class="cr-sw-heading">UNIVERSAL MEMBERSHIP</div>'+menuLink('Membership Home',CONFIG.membership)+menuLink('Membership Plans',CONFIG.membership+'#plans')+menuLink('Benefits',CONFIG.membership+'#benefits')+menuLink('FAQ',CONFIG.membership+'#faq')+menuLink('My Account','https://crowrulesentertainment-oss.github.io/members/')+'</div></div>';
 wireDropdowns(nav);

 const closeBtn=bar.querySelector('#cr-sw-close');
 closeBtn.onclick=()=>{bar.classList.add('cr-sw-hidden');document.body.classList.add('cr-sw-nav-closed');try{localStorage.setItem('crowrules-sitewide-nav-closed','1')}catch(_){}document.querySelector('.cr-sw-account-menu')?.classList.remove('open');closeDrops();reopen.style.display='block';reopen.focus();};
 const btn=bar.querySelector('#cr-sw-account');
 const signed=!!state.user;
 btn.innerHTML='<span class="cr-sw-dot'+(state.error?' offline':'')+'"></span><span>'+esc(signed?'MEMBER':state.error?'OFFLINE':'LOG IN / JOIN')+'</span>';
 btn.setAttribute('aria-label',signed?'Open CrowRules account menu':'Open CrowRules login menu');

 let menu=document.querySelector('.cr-sw-account-menu');
 if(!menu){menu=document.createElement('div');menu.className='cr-sw-account-menu';document.body.appendChild(menu)}
 renderAccount(menu,state.user,state.error?'Connection unavailable — navigation remains available.':'One Account. One Universe.');
 btn.onclick=e=>{e.stopPropagation();const open=menu.classList.toggle('open');btn.setAttribute('aria-expanded',String(open));if(open)closeDrops()};
 menu.querySelector('#cr-sw-out')?.addEventListener('click',async()=>{
  btn.disabled=true;
  try{await withTimeout(state.client?.auth.signOut({scope:'global'}),10000,'Sign out timed out')}catch(err){console.warn('[CrowRules sitewide] sign out',err)}finally{location.reload()}
 });
}

function installGlobalEvents(){
 if(window.__crowRulesGlobalNavEvents)return;
 window.__crowRulesGlobalNavEvents=true;
 document.addEventListener('click',e=>{
  if(!e.target.closest('.cr-sw-drop'))closeDrops();
  if(!e.target.closest('#cr-sw-account')&&!e.target.closest('.cr-sw-account-menu'))document.querySelector('.cr-sw-account-menu')?.classList.remove('open');
 },{passive:true});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeDrops();const m=document.querySelector('.cr-sw-account-menu');m?.classList.remove('open');document.querySelector('#cr-sw-account')?.setAttribute('aria-expanded','false')}
 });
 const reposition=()=>document.querySelectorAll('.cr-sw-drop.open').forEach(positionDrop);
 window.addEventListener('resize',reposition,{passive:true});
 window.addEventListener('scroll',reposition,{passive:true});
 window.addEventListener('orientationchange',()=>setTimeout(reposition,50),{passive:true});
}


function initNetworkVisitorCounter(db){
 if(window.__CRNetworkVisitorCounterStarted)return;
 if(!db?.rpc)return;
 window.__CRNetworkVisitorCounterStarted=true;
 const el=()=>document.querySelector('.cr-sw-visitor');
 const makeId=()=>window.crypto?.randomUUID?window.crypto.randomUUID():'cr-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 let visitorId='',sessionId='';
 try{
  visitorId=localStorage.getItem('cr_network_visitor_id')||'';
  if(!visitorId){visitorId=makeId();localStorage.setItem('cr_network_visitor_id',visitorId);}
 }catch(_){visitorId=makeId();}
 try{
  sessionId=sessionStorage.getItem('cr_network_tab_session')||'';
  if(!sessionId){sessionId=makeId();sessionStorage.setItem('cr_network_tab_session',sessionId);}
 }catch(_){sessionId=makeId();}
 const property=(()=>{
  const parts=(location.pathname||'/').split('/').filter(Boolean);
  const first=(parts[0]||'').toLowerCase();
  if(location.hostname.endsWith('.github.io')&&first){
   const aliases={crowrulesentertainment:'company',tacomanights:'tacoma-nights',backdecklive:'back-deck-live',podcasting:'podcasting',crowrulestv:'crowrules-tv',memorials:'memorials',dreamscapes:'dreamscapes',tacoma:'tacoma-community-hub',studentpodcast:'student-podcast',productions:'productions'};
   return (aliases[first]||first).slice(0,80);
  }
  return (location.hostname||'other').toLowerCase().slice(0,80);
 })();
 let lastPage='';
 let heartbeatBusy=false;
 const setLabel=(value,title)=>{
  const node=el();if(!node)return;
  node.textContent=value;
  node.title=title;
  node.setAttribute('aria-label',title);
 };
 const heartbeat=async()=>{
  let optedOut=false;try{optedOut=localStorage.getItem('cr_analytics_opt_out')==='1'}catch(_){}
  const adminPage=/(^|\\/)(admin|recruitment-admin|control-room)(\\.html)?\\/?$/i.test(location.pathname||'');
  if(adminPage){setLabel('ADMIN EXCLUDED','Administrator pages are excluded from audience analytics and live presence.');return;}
  if(optedOut){setLabel('TRACKING OFF','This browser has opted out of company analytics and live presence.');return;}
  if(heartbeatBusy||document.visibilityState==='hidden')return;
  heartbeatBusy=true;
  try{
   const page=(location.pathname||'/').slice(0,500);
   const {error}=await db.rpc('crowrules_track_live_visitor',{
    p_session_id:sessionId,p_visitor_id:visitorId,p_property:property,p_page_url:page
   });
   if(error)throw error;
   lastPage=page;
  }catch(err){
   console.warn('[CrowRules sitewide] Live visitor heartbeat failed:',err?.message||err);
  }finally{heartbeatBusy=false;}
 };
 let countBusy=false;
 const refreshCount=async()=>{
  if(countBusy)return;
  countBusy=true;
  try{
   const {data,error}=await db.rpc('crowrules_live_visitor_count');
   if(error)throw error;
   const total=Number(data);
   if(!Number.isFinite(total)||total<0)throw new Error('Invalid live visitor count');
   setLabel(total.toLocaleString()+' LIVE NOW','Live visitors across all connected CrowRules websites. Active within the last 75 seconds.');
  }catch(err){
   setLabel('LIVE COUNT UNAVAILABLE','The live visitor count could not be loaded.');
   console.warn('[CrowRules sitewide] Live visitor count unavailable:',err?.message||err);
  }finally{countBusy=false;}
 };
 const tick=async()=>{await heartbeat();await refreshCount();};
 tick();
 window.setInterval(tick,20000);
 window.setInterval(refreshCount,10000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')tick();});
 window.addEventListener('pageshow',()=>tick());
 window.addEventListener('pagehide',()=>{lastPage='';});
 window.addEventListener('popstate',()=>{if(location.pathname!==lastPage)heartbeat();});
 ['pushState','replaceState'].forEach(method=>{
  const original=history[method];
  if(typeof original!=='function')return;
  history[method]=function(){const result=original.apply(this,arguments);if(location.pathname!==lastPage)heartbeat();return result;};
 });
}
function initTacomaNightsAnalytics(db){
 if(!location.pathname.includes('/tacoma-nights/'))return;
 if(window.__TacomaNightsAnalyticsStarted)return;
 window.__TacomaNightsAnalyticsStarted=true;
 if(!db?.channel||!db?.from)return;
 let visitorId,sessionId;
 try{
  visitorId=localStorage.getItem('tn-analytics-visitor-v1');
  if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem('tn-analytics-visitor-v1',visitorId);}
 }catch(_){visitorId='tn-visitor-'+Date.now()+'-'+Math.random().toString(36).slice(2);}
 try{sessionId=crypto.randomUUID();}catch(_){sessionId='tn-'+Date.now()+'-'+Math.random().toString(36).slice(2);}
 const pagePath=(location.pathname||'/').slice(0,300);
 const pageTitle=(document.title||'').slice(0,200);
 let referrerHost='';
 try{if(document.referrer)referrerHost=new URL(document.referrer).hostname.slice(0,200);}catch(_){}
 // Record one anonymous page view per actual document load, not on BFCache restoration.
 db.from('tacoma_nights_page_views').insert({
  page_path:pagePath,page_title:pageTitle,session_hash:visitorId,referrer_host:referrerHost
 }).then(({error})=>{if(error)console.warn('[Tacoma Nights analytics] Page view was not recorded:',error.message);});
 let channel=null;
 const joinPresence=()=>{
  if(channel)return;
  try{
   const next=db.channel('tacoma-nights-live-'+sessionId,{config:{presence:{key:sessionId}}});
   channel=next;
   next.subscribe(async status=>{
    if(status==='SUBSCRIBED'){
     try{
      const result=await next.track({visitorId,pagePath,pageTitle,onlineAt:new Date().toISOString()});
      if(result?.status==='error')throw new Error('Presence tracking rejected');
     }catch(err){console.warn('[Tacoma Nights analytics] Live presence unavailable:',err);}
    }
   });
   window.__TacomaNightsAnalyticsChannel=next;
  }catch(err){channel=null;console.warn('[Tacoma Nights analytics] Could not start live presence:',err);}
 };
 const leavePresence=()=>{
  const previous=channel;channel=null;
  if(window.__TacomaNightsAnalyticsChannel===previous)window.__TacomaNightsAnalyticsChannel=null;
  if(previous)db.removeChannel(previous).catch(err=>console.warn('[Tacoma Nights analytics] Presence cleanup:',err));
 };
 joinPresence();
 // BFCache suspends the document and its socket. Leave cleanly, then rejoin
 // when the browser restores this document without inserting another page view.
 window.addEventListener('pagehide',leavePresence);
 window.addEventListener('pageshow',event=>{if(event.persisted)joinPresence();});
}

function loadSitewideThemes(){
 // The appearance selector belongs exclusively to the Tacoma Nights section.
 // Do not inject it into other CrowRules sites that share the universal shell.
 if(!location.pathname.includes('/tacoma-nights/'))return;
 if(window.__CrowRulesThemeLoaderStarted)return;
 window.__CrowRulesThemeLoaderStarted=true;
 const existing=document.querySelector('script[data-crowrules-theme-system],script[src*="crowrules-themes.js"]');
 if(existing)return;
 const script=document.createElement('script');
 script.src='https://crowrulesentertainment-oss.github.io/crowrulesentertainment/js/crowrules-themes.js?v=12';
 script.async=true;
 script.dataset.crowrulesThemeSystem='true';
 script.onerror=()=>console.warn('[CrowRules sitewide] Theme selector failed to load');
 document.head.appendChild(script);
}

async function boot(){
 loadSitewideThemes();
 ensureFavicon();css();installGlobalEvents();mount({user:null,session:null,client:null});
 if(!location.pathname.includes('/podcasting/'))loadPodcastingNavigation();
 try{
  let db=null,session=null,user=null;

  if(window.CrowSpaceAuth?.ready){
   try{
    await withTimeout(window.CrowSpaceAuth.ready,12000,'CrowSpace auth timed out');
    db=window.CrowSpaceAuth.client||null;
    session=window.CrowSpaceAuth.session||null;
    user=window.CrowSpaceAuth.user||session?.user||null;
   }catch(e){console.warn('[CrowRules sitewide] shared auth unavailable',e)}
  }

  if(!db){
   const sdk=await loadSDK();
   db=sdk.createClient(CONFIG.supabaseUrl,CONFIG.supabaseKey,{
    auth:{
     autoRefreshToken:true,
     persistSession:true,
     detectSessionInUrl:true,
     flowType:'pkce',
     storageKey:CONFIG.storageKey,
     storage:window.localStorage
    }
   });
   const result=await withTimeout(db.auth.getSession(),12000,'Auth session lookup timed out');
   session=result.data?.session||null;
   user=session?.user||null;
  }

  window.CrowRulesAuth=window.CrowRulesAuth||{};
  Object.assign(window.CrowRulesAuth,{client:db,session,user,ready:Promise.resolve(db)});
  if(!window.__CRUniversalNotificationsLoader){
   window.__CRUniversalNotificationsLoader=true;
   const existingNotificationScript=document.querySelector('script[src*="crowrules-notifications.js"]');
   if(existingNotificationScript){
    if(!existingNotificationScript.src.includes('v=7'))existingNotificationScript.src='https://crowrulesentertainment-oss.github.io/crowrulesentertainment/js/crowrules-notifications.js?v=7';
   }else{
    const notificationScript=document.createElement('script');
    notificationScript.src='https://crowrulesentertainment-oss.github.io/crowrulesentertainment/js/crowrules-notifications.js?v=7';
    notificationScript.defer=true;
    notificationScript.dataset.crUniversalNotifications='true';
    document.head.appendChild(notificationScript);
   }
  }
  initTacomaNightsAnalytics(db);
  initNetworkVisitorCounter(db);
  await applySitewideSettings(db);
  await applyUniversalNotification(db);
  mount({client:db,session,user});

  if(!window.__CrowRulesSitewideAuthBound){
   window.__CrowRulesSitewideAuthBound=true;
   const {data}=db.auth.onAuthStateChange((event,nextSession)=>{
    const nextUser=nextSession?.user||null;
    window.CrowRulesAuth.session=nextSession||null;
    window.CrowRulesAuth.user=nextUser;
    mount({client:db,session:nextSession||null,user:nextUser});
    window.dispatchEvent(new CustomEvent('crowrules-auth',{detail:{event,session:nextSession||null,user:nextUser}}));
   });
   window.CrowRulesAuth.subscription=data?.subscription||null;
  }
 }catch(e){
  console.warn('[CrowRules sitewide]',e);
  window.CrowRulesAuth=window.CrowRulesAuth||{client:null,session:null,user:null,ready:Promise.resolve(null)};
  mount({client:null,session:null,user:null,error:e?.message||'Connection unavailable'});
 }
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
/* Company analytics bridge: reports this page and SPA route changes to headquarters. */
(function(){
 if(window.__CRAnalyticsLoader__)return;window.__CRAnalyticsLoader__=true;
 var s=document.createElement("script");
 s.src="https://crowrulesentertainment-oss.github.io/crowrulesentertainment/js/company-analytics.js?v=20261129-v4";
 s.dataset.division="company";s.defer=true;document.head.appendChild(s);
})();
