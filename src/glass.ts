// The dry portrait and typography stay in the DOM. Only the wet pane is
// redrawn. Its smaller alpha mask holds both the finger marks and rain trails.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function pane(screen:HTMLElement) {
  const plate=screen.querySelector<HTMLImageElement>('.rain')!;
  const canvas=screen.querySelector<HTMLCanvasElement>('.glass')!;
  const ctx=canvas.getContext('2d')!;
  const mask=document.createElement('canvas');
  const ink=mask.getContext('2d')!;
  if(!ink || !ctx)return;

  const brush=document.createElement('canvas');
  brush.width=brush.height=160;
  const stamp=brush.getContext('2d')!;
  const soft=stamp.createRadialGradient(80,80,0,80,80,80);
  soft.addColorStop(0,'#000');
  soft.addColorStop(.42,'#000d');
  soft.addColorStop(.82,'#0003');
  soft.addColorStop(1,'#0000');
  stamp.fillStyle=soft;
  stamp.fillRect(0,0,160,160);

  let width=0,height=0,visible=false,frame=0,last=0,start=0,lastTouch=0;
  let left=0,top=0,scale=1;
  let previous:{x:number,y:number}|undefined;
  const drops=[
    {x:.12,y:.03,r:2.8,delay:850,speed:84},
    {x:.42,y:.14,r:4.2,delay:200,speed:136},
    {x:.78,y:.02,r:3.5,delay:1150,speed:108},
    {x:.92,y:.29,r:2.6,delay:1800,speed:76}
  ];
  const trails=drops.map(()=>({x:0,y:0}));

  function draw(now:number){
    frame=0;
    if(!visible || !width || document.hidden)return;
    const elapsed=now-start;
    const dt=Math.min(100,now-last);
    // Only direct contact needs the full display refresh rate.
    if(!reduced.matches && dt<30 && last!==start && now-lastTouch>120){wake();return}
    last=now;
    const moving=!reduced.matches && elapsed<4650;
    const drying=lastTouch && now-lastTouch<2600;
    if(!moving && !drying){
      ink.clearRect(0,0,width,height);
    }else{
      ink.save();
      ink.globalCompositeOperation='destination-out';
      ink.globalAlpha=1-Math.exp(-dt/570);
      ink.fillRect(0,0,width,height);
      ink.restore();
    }
    ctx.drawImage(plate,left,top,scale*plate.naturalWidth,scale*plate.naturalHeight);
    if(moving){
      drops.forEach((d,i)=>{
        const t=(elapsed-d.delay)/1000;
        if(t<0)return;
        // Small drops stick briefly, accelerate and lose mass as they run.
        const distance=d.speed*(t-.32*(1-Math.exp(-t/.32))+.055*Math.sin(t*8));
        const y=d.y*height+distance;
        const x=d.x*width+Math.sin(distance*.071+i)*1.2+Math.sin(distance*.019)*3;
        const r=d.r*Math.min(1,t*5,(4650-elapsed)/420)*Math.min(1,.48+width/1800);
        const trail=trails[i];
        if(trail.y && y>trail.y){
          ink.beginPath();
          ink.moveTo(trail.x,trail.y);
          ink.lineTo(x,y);
          ink.strokeStyle='#0004';
          ink.lineWidth=r*1.2;
          ink.lineCap='round';
          ink.stroke();
        }
        trail.x=x;trail.y=y;
        if(y>height+r || !r)return;
        const c=ctx;
        c.save();
        c.beginPath();
        c.ellipse(x,y,r,r*1.33,0,0,Math.PI*2);
        c.clip();
        // A bead shows a small inverted patch of the street behind the glass.
        c.translate(x,y);
        c.rotate(Math.PI);
        c.drawImage(plate,(x-left-5*r)/scale,(y-top-6*r)/scale,10*r/scale,12*r/scale,-r,-1.4*r,r*2,r*2.8);
        c.fillStyle='#0808089a';
        c.fillRect(-r,-r,r*2,r*1.7);
        c.fillStyle='#fff';
        c.beginPath();c.arc(-r*.35,-r*.72,r*.31,0,Math.PI*2);c.fill();
        c.restore();
      });
    }
    ctx.globalCompositeOperation='destination-out';
    ctx.drawImage(mask,0,0,width,height);
    ctx.globalCompositeOperation='source-over';
    if(moving || drying)wake();
  }
  function wake(){
    if(!frame && visible && !document.hidden)frame=requestAnimationFrame(draw);
  }
  function prepare(){
    if(!visible || !plate.naturalWidth)return;
    const w=screen.clientWidth,h=screen.clientHeight;
    if(w!==width || h!==height){
      width=w;height=h;
      const ratio=Math.min(devicePixelRatio,1.75,1600/w);
      canvas.width=Math.round(w*ratio);
      canvas.height=Math.round(h*ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      mask.width=Math.ceil(w/2);mask.height=Math.ceil(h/2);
      ink.setTransform(mask.width/w,0,0,mask.height/h,0,0);
      scale=Math.max(w/plate.naturalWidth,h/plate.naturalHeight)*Math.max(1,Math.min(1.65,660/w));
      left=(w-plate.naturalWidth*scale)/2;
      top=(h-plate.naturalHeight*scale)*.53;
      previous=undefined;
    }
    canvas.hidden=false;
    wake();
  }
  function begin(){
    start=last=performance.now();
    for(const trail of trails)trail.y=0;
    prepare();
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.12;
    if(visible){
      screen.classList.add('seen');
      begin();
    }
    else {
      cancelAnimationFrame(frame);frame=lastTouch=0;
      previous=undefined;
    }
  },{threshold:.12}).observe(screen);
  screen.classList.add('pending');
  new ResizeObserver(prepare).observe(screen);
  plate.addEventListener('load',prepare);
  reduced.addEventListener('change',()=>{lastTouch=0;begin()});
  document.addEventListener('visibilitychange',wake);

  let pointer=-1,downX=0,downY=0,drag=false;
  screen.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    pointer=e.pointerId;drag=false;
    downX=e.clientX;downY=e.clientY;
    previous=undefined;
  });
  screen.addEventListener('pointermove',e=>{
    if(!e.isPrimary || !visible || !width)return;
    if(e.pointerId===pointer && Math.hypot(e.clientX-downX,e.clientY-downY)>9)drag=true;
    if(reduced.matches || (e.pointerType!=='mouse' && !drag))return;
    const box=screen.getBoundingClientRect();
    const x=e.clientX-box.left,y=e.clientY-box.top;
    const radius=Math.min(152,Math.max(74,width*.14));
    const prev=previous??{x,y};
    const steps=Math.ceil(Math.hypot(x-prev.x,y-prev.y)/(radius*.19))||1;
    for(let i=1;i<=steps;i++){
      ink.drawImage(brush,prev.x+(x-prev.x)*i/steps-radius,prev.y+(y-prev.y)*i/steps-radius,2*radius,2*radius);
    }
    previous={x,y};
    lastTouch=performance.now();
    wake();
  });
  screen.addEventListener('pointerleave',()=>{previous=undefined});
  screen.addEventListener('pointercancel',()=>{pointer=-1;previous=undefined});
  screen.addEventListener('pointerup',()=>{pointer=-1});
  screen.addEventListener('click',e=>{
    if(drag && e.detail)e.preventDefault();
    drag=false;
  });
}

document.querySelectorAll<HTMLElement>('#video .screen').forEach(pane);
