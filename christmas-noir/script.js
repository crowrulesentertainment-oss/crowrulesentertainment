(() => {
const canvas=document.getElementById('snow'),ctx=canvas.getContext('2d');let flakes=[],w=0,h=0;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function resize(){const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(d,0,0,d,0,0);flakes=Array.from({length:Math.min(145,Math.floor(w/8))},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*2.2+.35,s:Math.random()*1.1+.35,drift:Math.random()*.7-.35,a:Math.random()*.6+.18}));}
function draw(){ctx.clearRect(0,0,w,h);for(const f of flakes){ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fillStyle='rgba(255,250,241,'+f.a+')';ctx.fill();f.y+=f.s;f.x+=f.drift+Math.sin(f.y/65)*.18;if(f.y>h+5){f.y=-5;f.x=Math.random()*w;}if(f.x>w+5)f.x=-5;if(f.x< -5)f.x=w;}requestAnimationFrame(draw);}
resize();if(!reduced)draw();addEventListener('resize',resize,{passive:true});
const els=document.querySelectorAll('.reveal');
if('IntersectionObserver'in window&&!reduced){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target);}}),{threshold:.14});els.forEach(el=>io.observe(el));}else els.forEach(el=>el.classList.add('visible'));
document.querySelectorAll('.hero .reveal').forEach((el,i)=>{el.style.transitionDelay=Math.min(i*180,900)+'ms';requestAnimationFrame(()=>el.classList.add('visible'));});
const audio=document.getElementById('holidayAudio'),btn=document.getElementById('soundToggle'),label=document.getElementById('soundLabel');let unavailable=false;
audio.addEventListener('error',()=>{unavailable=true;});
btn.addEventListener('click',async()=>{if(unavailable){label.textContent='Add music file';return;}if(audio.paused){try{await audio.play();label.textContent='Sound on';btn.setAttribute('aria-pressed','true');}catch(e){label.textContent='Music unavailable';}}else{audio.pause();label.textContent='Sound off';btn.setAttribute('aria-pressed','false');}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!audio.paused){audio.pause();label.textContent='Sound off';btn.setAttribute('aria-pressed','false');}});
})();