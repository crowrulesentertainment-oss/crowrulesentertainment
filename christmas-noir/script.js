(() => {
const canvas=document.getElementById('snow'),ctx=canvas.getContext('2d');let flakes=[],w=0,h=0;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function resize(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(d,0,0,d,0,0);flakes=Array.from({length:Math.min(145,Math.floor(w/8))},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*2.2+.35,s:Math.random()*1.1+.35,drift:Math.random()*.7-.35,a:Math.random()*.6+.18}));}
function draw(){ctx.clearRect(0,0,w,h);for(const f of flakes){ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fillStyle='rgba(255,250,241,'+f.a+')';ctx.fill();f.y+=f.s;f.x+=f.drift+Math.sin(f.y/65)*.18;if(f.y>h+5){f.y=-5;f.x=Math.random()*w;}if(f.x>w+5)f.x=-5;if(f.x< -5)f.x=w;}requestAnimationFrame(draw);}
resize();if(!reduced)draw();addEventListener('resize',resize,{passive:true});
const els=document.querySelectorAll('.reveal');
if('IntersectionObserver'in window&&!reduced){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target);}}),{threshold:.14});els.forEach(el=>io.observe(el));}else els.forEach(el=>el.classList.add('visible'));
document.querySelectorAll('.hero .reveal').forEach((el,i)=>{el.style.transitionDelay=Math.min(i*180,900)+'ms';requestAnimationFrame(()=>el.classList.add('visible'));});
const menu=document.getElementById('primaryNav'),menuBtn=document.getElementById('menuToggle');
const progressFill=document.getElementById('readingProgressFill');
function updateProgress(){const max=document.documentElement.scrollHeight-innerHeight;const pct=max>0?Math.min(100,Math.max(0,scrollY/max*100)):0;progressFill.style.width=pct+'%';}
addEventListener('scroll',updateProgress,{passive:true});addEventListener('resize',updateProgress,{passive:true});updateProgress();
const navLinks=[...menu.querySelectorAll('a[href^="#"]')];
if('IntersectionObserver'in window){const sectionObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){navLinks.forEach(link=>{if(link.getAttribute('href')==='#'+entry.target.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}});},{rootMargin:'-30% 0px -60% 0px'});navLinks.forEach(link=>{const section=document.querySelector(link.getAttribute('href'));if(section)sectionObserver.observe(section);});}
document.getElementById('printGreeting').addEventListener('click',()=>window.print());
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.classList.contains('open')){menu.classList.remove('open');menuBtn.setAttribute('aria-expanded','false');menuBtn.querySelector('span').textContent='☰';menuBtn.focus();}});
menuBtn.addEventListener('click',()=>{const open=menu.classList.toggle('open');menuBtn.setAttribute('aria-expanded',String(open));menuBtn.querySelector('span').textContent=open?'×':'☰';});
menu.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{menu.classList.remove('open');menuBtn.setAttribute('aria-expanded','false');menuBtn.querySelector('span').textContent='☰';}));
const shareBtn=document.getElementById('shareToggle');
shareBtn.addEventListener('click',async()=>{const data={title:document.title,text:'A Christmas greeting from CrowRules Entertainment.',url:location.href};try{if(navigator.share){await navigator.share(data);}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(location.href);shareBtn.querySelector('span').textContent='Link copied';setTimeout(()=>shareBtn.querySelector('span').textContent='Share',2200);}else{shareBtn.querySelector('span').textContent='Copy unavailable';}}catch(e){if(e.name!=='AbortError')shareBtn.querySelector('span').textContent='Share unavailable';}});
const backTop=document.getElementById('backTop');
addEventListener('scroll',()=>backTop.classList.toggle('visible',scrollY>500),{passive:true});backTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:reduced?'auto':'smooth'}));
const audio=document.getElementById('holidayAudio'),btn=document.getElementById('soundToggle'),label=document.getElementById('soundLabel');let unavailable=false;
audio.addEventListener('error',()=>{unavailable=true;});
btn.addEventListener('click',async()=>{if(unavailable){label.textContent='Add music file';return;}if(audio.paused){try{await audio.play();label.textContent='Sound on';btn.setAttribute('aria-pressed','true');}catch(e){label.textContent='Music unavailable';}}else{audio.pause();label.textContent='Sound off';btn.setAttribute('aria-pressed','false');}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!audio.paused){audio.pause();label.textContent='Sound off';btn.setAttribute('aria-pressed','false');}});

const wishForm=document.getElementById('wishForm'),wishResult=document.getElementById('wishResult'),wishOutput=document.getElementById('wishOutput'),wishStatus=document.getElementById('wishStatus');
let generatedWish='';
wishForm.addEventListener('submit',event=>{event.preventDefault();const name=document.getElementById('wishName').value.trim();const wish=document.getElementById('wishType').value;generatedWish=(name?'Dear '+name+',\n\n':'')+wish+'\n\nMerry Christmas and warm wishes from CrowRules Entertainment.';wishOutput.textContent=generatedWish;wishResult.hidden=false;wishStatus.textContent='Your holiday wish is ready to share.';});
document.getElementById('copyWish').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(generatedWish);wishStatus.textContent='Copied — ready to paste into a message.';}catch(error){wishStatus.textContent='Copy is unavailable in this browser. Select the wish text to copy it.';}});
document.getElementById('downloadWish').addEventListener('click',()=>{if(!generatedWish)return;const blob=new Blob([generatedWish+'\n'],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='crowrules-christmas-wish.txt';document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);wishStatus.textContent='Your Christmas wish has been downloaded.';});
document.getElementById('shareWish').addEventListener('click',async()=>{try{if(navigator.share){await navigator.share({title:'A Christmas wish from CrowRules',text:generatedWish});wishStatus.textContent='Thanks for passing the warmth along.';}else{await navigator.clipboard.writeText(generatedWish);wishStatus.textContent='Your wish was copied — paste it into a message to share.';}}catch(error){if(error.name!=='AbortError')wishStatus.textContent='Sharing is unavailable right now.';}});
})();