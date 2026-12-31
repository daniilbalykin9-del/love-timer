(() => {
  const app=window.LoveApp, el=id=>document.getElementById(id);
  const scene=el('wishScreen'), canvas=el('wishTree'), c=canvas.getContext('2d');
  const lines=[...el('wishCode').querySelectorAll('code')];
  const tau=2*Math.PI, rand=Math.random, clamp=v=>Math.min(1,Math.max(0,v));
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  const letters=Array.from('Ятебялюблю');
  const colors=['#076356','#0a9878','#19cf91','#80edc4','#c7fff0','#fffde4','#bd082e','#ff1941','#ff526b','#ffb7c6','#fff0ec'];
  const atlas=document.createElement('canvas'), pen=atlas.getContext('2d');
  atlas.width=letters.length*24;atlas.height=colors.length*28;
  pen.font='bold 22px monospace';pen.textAlign='center';pen.textBaseline='middle';
  colors.forEach((color,j)=>{
    pen.fillStyle=color;letters.forEach((letter,i)=>pen.fillText(letter,i*24+12,j*28+14));
  });
  function glyph(i,j,x,y,s){
    c.drawImage(atlas,i*24,j*28,24,28,x-s*.45,y-s*.525,s*.9,s*1.05);
  }
  const fir=[], heart=[], lights=[];
  // Scalloped skirts of drooping branches around a vertical axis.
  for(let layer=0;layer<7;layer++){
    const radius=34+layer*19.4, height=layer?72:77, bottom=121+layer*46;
    const branches=9+layer*2;
    for(let i=0;i<Math.round(radius*8.7);i++){
      const u=Math.sqrt(rand()), phi=rand()*tau, tip=.5+.5*Math.cos(branches*phi+layer);
      const r=radius*((layer ? .28 : .06)+(layer ? .72 : .94)*u)*(.86+.14*tip);
      const y=bottom-height*(1-u)+tip*12*u+rand()*6;
      const shade=clamp(.07+.72*u**4+.18*tip+.24*(rand()-.5));
      fir.push({phi,r,y,shade,l:i%letters.length,k:rand(),layer});
    }
  }
  fir.sort((a,b)=>a.y-b.y);
  for(let j=-34;j<29;j++)for(let i=-34;i<35;i++){
    const x=i/28,y=j/22+.12;
    if((x*x+y*y-1)**3+x*x*y**3>0)continue;
    const light=clamp(.46-.19*x-.21*y+.47*Math.exp(-((x+.56)**2+(y+.5)**2)*11)+rand()*.19);
    heart.push({x:i*2.65,y:j*3.4,l:(i+40)%letters.length,shade:6+Math.round(4*light),k:rand()});
  }
  for(let i=0;i<680;i++)lights.push({u:i/680,k:rand(),d:rand()*tau});
  let scale,w,h,frame,last,elapsed,step,turn=0;
  function resize(){
    w=scene.clientWidth;h=scene.clientHeight;
    const d=Math.min(devicePixelRatio||1,2);
    canvas.width=w*d;canvas.height=h*d;
    scale=Math.min(w/368,h*.68/440);
    c.setTransform(d*scale,0,0,d*scale,d*w*.5,d*(h*.425-220*scale));
    if(app.prefersReducedMotion)paint(11);
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function star(x,y,r){
    glow(x,y,r*2.3,'#ffb12eaa');
    c.fillStyle='#fffbe2';c.beginPath();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,s=i%2?r*.17:r;
      c.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s*1.3);
    }
    c.closePath();c.fill();
  }
  function spiral(u,t){
    const a=u*tau*3.18-1.25+turn+.17*Math.sin(t*.42);
    const r=151*(1-u)**1.12;
    return [Math.sin(a)*r,395-362*u+Math.cos(a)*r*.125,Math.cos(a)];
  }
  function paint(t){
    const stage=t<.65?0:t<1.65?1:t<4?2:t<9?3:4;
    if(stage!==step){
      step=stage;
      lines.forEach((line,i)=>line.className=i===step?'on':i<step&&i>=step-2?'past':'');
    }
    scene.classList.toggle('done',t>10);
    const rise=ease((t-1.95)/2.2), wind=clamp((t-4)/5.4), finish=ease((t-9.25)/.85);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    c.clearRect(-w/scale,-h/scale,2*w/scale,2*h/scale);
    const rot=t*.19+turn+2.4*(1-rise);
    for(const p of fir){
      const f=ease((t-1.25-p.k*.6-p.layer*.06)/2.35);
      if(f<.001)continue;
      const a=p.phi+rot+(1-f)*p.k*3,depth=Math.cos(a);
      const r=p.r*f+(1-f)*(69+p.k*50);
      const y=(210+Math.sin(p.phi)*r*.72)*(1-f)+f*(p.y+depth*p.r*.083);
      const x=Math.sin(a)*r;
      const twinkle=Math.sin(t*2.3+p.k*450);
      const intensity=clamp(p.shade+.1*twinkle+.09*depth);
      c.globalAlpha=f*(.62+.31*depth+.07*twinkle);
      glyph(p.l,Math.round(intensity*5),x,y,7.5+depth*1.2);
      if(p.k>.983&&depth>.15&&twinkle>.7)star(x,y,3*twinkle);
    }
    c.globalCompositeOperation='lighter';
    for(const p of lights){
      if(!wind||p.u>wind)break;
      const [x,y,z]=spiral(p.u,t);
      if(z<-.08)continue;
      const a=clamp((z+.08)*4)*(.45+.35*Math.sin(t*4+p.d)+.2*p.k);
      c.globalAlpha=a;
      glow(x,y,7,'#ffae254d');
      c.fillStyle=p.k>.55?'#fffad1':'#ffc043';
      c.fillRect(x-1,y-1,2.2,2.2);
      if(p.k>.48){
        c.fillRect(x+Math.cos(p.d)*p.k*7,y+Math.sin(p.d+t)*6,1.4,1.4);
      }
    }
    if(wind>0&&finish<1){
      const [x,y]=spiral(wind,t);c.globalAlpha=1-finish;
      star(x,y,8+finish*19);
      for(let i=1;i<48;i++){
        const [sx,sy]=spiral(Math.max(0,wind-i*.0009),t);
        c.globalAlpha=(1-i/48)*(1-finish);
        c.fillStyle='#ffe4a2';c.fillRect(sx+Math.sin(i*13)*i*.18,sy+Math.cos(i*7)*i*.2,2,2);
      }
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    const beat=1+.052*Math.max(0,Math.sin(t*5))**4;
    const size=(.92-.71*rise)*beat,cy=212-181*rise;
    glow(0,cy,116*size,'#ff003744');
    for(const p of heart){
      const f=ease((t-.06-p.k*.33)/.48);
      if(!f)continue;
      const x=p.x*size+(1-f)*Math.sin(p.k*90)*125;
      const y=cy+p.y*size+(1-f)*Math.cos(p.k*90)*130;
      c.globalAlpha=f;
      glyph(p.l,Math.max(6,p.shade-Math.round(rise*1.4)),x,y,6.1*size+.63*rise);
    }
    c.globalAlpha=1;
    if(finish>0&&finish<1)star(0,cy,29*Math.sin(Math.PI*finish));
  }
  function tick(now){
    frame=requestAnimationFrame(tick);
    if(document.hidden){last=now;return}
    if(now-last<32)return;
    elapsed+=Math.min(250,now-last)/1000;last=now;paint(elapsed);
  }
  function play(){
    cancelAnimationFrame(frame);step=-1;turn=0;last=performance.now();
    elapsed=app.prefersReducedMotion?11:0;
    paint(elapsed);
    if(!app.prefersReducedMotion)frame=requestAnimationFrame(tick);
  }
  function close(){
    cancelAnimationFrame(frame);window.removeEventListener('resize',resize);
    scene.classList.remove('active','done');scene.setAttribute('aria-hidden','true');
    app.clearScreenBack();app.resumeBgMusicIfEnabled();
  }
  canvas.onclick=()=>{
    app.hapticImpact('light');
    if(elapsed>10)play();
    else {elapsed=11;paint(elapsed)}
  };
  el('wishBack').onclick=close;
  el('openWish').onclick=()=>{
    app.stopAllAudioExcept(null);scene.classList.add('active');scene.setAttribute('aria-hidden','false');
    app.registerScreenBack(close,'#000000');resize();window.addEventListener('resize',resize);play();
  };
})();


