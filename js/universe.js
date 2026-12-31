(() => {
  const app = window.LoveApp;
  const el = id => document.getElementById(id);
  const scene = el('universeScreen'), canvas = el('universeCanvas'), c = canvas.getContext('2d');
  const photo = new Image(), portrait = document.createElement('canvas');
  const words = ['люблю тебя','нежность','рядом','счастье','навсегда','ты и я','обнимаю','моя любовь'];
  const random = Math.random, tau = Math.PI*2;
  const stars = Array.from({length:220},()=>[random(),random(),random()*1.5]);
  const dust = Array.from({length:app.isLowPower?1250:2450},(_,i)=>{
    const r = random()**1.25;
    return {r,angle:i%3*tau/3 + 5*r + (random()+random()-1)*.86,
      z:(random()+random()-1)*(.18-.11*r),x:random()-.5,y:random()-.5,s:random()};
  });
  let w,h,size,frame,last=0,progress=0,goal=0,tilt=0,ready=false;
  function resize(){
    w=scene.clientWidth; h=scene.clientHeight;
    size=Math.min(w*.96,h*.58);
    const scale=Math.min(devicePixelRatio,2);
    canvas.width=w*scale; canvas.height=h*scale;
    c.setTransform(scale,0,0,scale,0,0);
  }
  photo.onload=()=>{
    portrait.width=800; portrait.height=1000;
    const p=portrait.getContext('2d');
    p.filter='grayscale(1) contrast(1.45) brightness(1.38)';
    p.drawImage(photo,150,112,584,730,0,0,800,1000);
    p.filter='none';
    p.globalCompositeOperation='multiply';
    p.fillStyle='#dedfff'; p.fillRect(0,0,800,1000);
    const mask=document.createElement('canvas');
    mask.width=800; mask.height=1000;
    const m=mask.getContext('2d');
    m.fillStyle='#ffffffa8'; m.fillRect(0,0,800,1000);
    m.fillStyle='white'; m.font='bold 11px monospace';
    for(let i=0;i<100;i++) m.fillText(words.slice(i%8).concat(words,words).join(' · '),-random()*65,i*10);
    p.globalCompositeOperation='destination-in';
    p.drawImage(mask,0,0);
    const edge=p.createRadialGradient(400,464,185,400,464,438);
    edge.addColorStop(0,'white');edge.addColorStop(1,'transparent');
    p.fillStyle=edge;p.fillRect(0,0,800,1000);
    const side=p.createLinearGradient(0,0,800,0);
    side.addColorStop(0,'transparent');side.addColorStop(.23,'white');
    side.addColorStop(.67,'white');side.addColorStop(.85,'transparent');
    p.fillStyle=side;p.fillRect(0,0,800,1000);
    ready=true;
  };
  photo.onerror=()=>app.showToast('Не удалось загрузить фото');
  function draw(now){
    frame=requestAnimationFrame(draw);
    const dt=Math.min(65,now-last);
    if(dt<30 || document.hidden)return;
    last=now;
    const t=app.prefersReducedMotion?0:now/1000;
    progress=app.prefersReducedMotion?goal:Math.max(0,Math.min(1,progress+(goal?1:-1)*dt/1900));
    const a=progress*progress*(3-2*progress);
    c.clearRect(0,0,w,h);
    c.save();
    c.fillStyle='#dee5ff';
    for(const [x,y,s] of stars){
      c.globalAlpha=.52+.36*Math.sin(t*1.6+x*89);
      c.fillRect(x*w,y*h,s,s);
      if(s>1.41){c.fillRect(x*w-3,y*h,7,.65);c.fillRect(x*w,y*h-3,.65,7)}
    }
    c.translate(w*.5,h*.425);
    c.globalCompositeOperation='lighter';
    if(a<1){
      const R=size*.62;
      const glow=c.createRadialGradient(0,0,0,0,0,R);
      glow.addColorStop(0,'#fff5de');glow.addColorStop(.14,'#ffc38672');glow.addColorStop(.52,'#867bff26');glow.addColorStop(1,'#737fff00');
      c.save();c.globalAlpha=1-a;c.scale(1,.52+a*.42);c.fillStyle=glow;c.fillRect(-R,-R,2*R,2*R);c.restore();
      const rot=t*.19+tilt+a*3.4, slope=.48+.13*Math.sin(t*.57)+a*.48;
      c.font='italic '+Math.max(7,size*.022)+'px Georgia';
      for(let i=0;i<dust.length;i++){
        const d=dust[i],theta=d.angle+rot;
        const x=R*d.r*Math.cos(theta)*(1-a)+size*d.x*a;
        const y=R*(d.r*Math.sin(theta)*slope+d.z)*(1-a)+size*d.y*a;
        c.globalAlpha=(1-a)*(.38+.31*Math.sin(t*2+d.s*80)+.26*d.s);
        c.fillStyle=d.r<.25?'#ffeac9':'#c6caff';
        if(i%8===0)c.fillText(words[(i/8)%8],x-12,y);
        else c.fillRect(x,y,1+d.s*1.6,1+d.s);
      }
    }
    if(a && ready){
      c.globalAlpha=a;
      const b=size*(.78+.22*a);
      c.drawImage(portrait,-b/2,-b*.625,b,b*1.25);
    }
    c.restore();
  }
  function toggle(){
    if(!ready){app.showToast('Фото ещё загружается…');return}
    goal=1-goal;
    el('reveal').textContent=goal?'К звёздам ✦':'Нажми ✦';
    el('universeCaption').textContent=goal?'Ты — моя вселенная':'Моя вселенная';
    app.hapticImpact('light');
  }
  el('reveal').onclick=toggle;
  canvas.onclick=toggle;
  canvas.onpointermove=e=>{tilt=(e.clientX/w-.5)*1.25};
  function close(){
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',resize);
    scene.classList.remove('active');scene.setAttribute('aria-hidden','true');
    app.clearScreenBack();app.resumeBgMusicIfEnabled();
  }
  el('universeBack').onclick=close;
  el('openUniverse').onclick=()=>{
    progress=goal=tilt=0;
    el('reveal').textContent='Нажми ✦';
    el('universeCaption').textContent='Моя вселенная';
    if(!ready)photo.src='assets/portrait.jpg';
    app.stopAllAudioExcept(null);
    scene.classList.add('active');scene.setAttribute('aria-hidden','false');
    app.registerScreenBack(close,'#07091b');
    resize();window.addEventListener('resize',resize);
    frame=requestAnimationFrame(draw);
  };
})();






