// An engraved pear built from latitude rings and chased meridians.
const stage = document.querySelector<HTMLElement>('#tideStage');
const canvas = document.querySelector<HTMLCanvasElement>('#tideCanvas');
const pause = document.querySelector<HTMLButtonElement>('.motion-control');
if (stage && canvas && pause) {
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frozen = reduced.matches, visible = true, frame = 0, last = 0, time = 0;
    let width = 1, height = 1;
    const tau = Math.PI * 2;
    function project(a: number, u: number) {
      const latitude = u * Math.PI;
      const radius = Math.pow(Math.sin(latitude), .76) * (.28 + .67 * u + .15 * Math.cos(tau * (u - .61)));
      const theta = a + .17 * Math.sin(latitude * 1.8) + time * .15;
      const x = Math.cos(theta) * radius + .07 * (1-u);
      const depth = Math.sin(theta) * radius;
      return [x * .81 - (u - .55) * .13, (u - .5) * 1.48 - depth * .14, depth];
    }
    function draw() {
      ctx.clearRect(0,0,width,height);
      ctx.save();
      const unit = Math.min(width * .53, height * .48);
      ctx.translate(width * .5, height * .56);
      ctx.scale(unit, unit);
      function engrave(points: number[][], alpha: number) {
        ctx.beginPath();
        let drawing=false;
        for (const [x,y,z] of points) {
          if(z < -.012) {drawing=false;continue;}
          if(drawing) ctx.lineTo(x,y); else ctx.moveTo(x,y);
          drawing=true;
        }
        ctx.strokeStyle='rgba(236,210,171,'+alpha+')';
        ctx.lineWidth=.85/unit;
        ctx.stroke();
      }
      for(let ring=1;ring<48;ring++){
        const u=ring/48;
        engrave(Array.from({length:89},(_,i)=>project(i*tau/88,u)),.35+.30*Math.sin(u*Math.PI));
      }
      for(let meridian=0;meridian<92;meridian++){
        const a=meridian*tau/92;
        engrave(Array.from({length:49},(_,i)=>project(a,i/48)),.38+.44*Math.pow(Math.cos(a+time*.15),4));
      }
      ctx.strokeStyle='#d5b894'; ctx.lineWidth=2/unit;
      ctx.beginPath();ctx.moveTo(.12,-.73);ctx.quadraticCurveTo(.12,-.87,.24,-.99);ctx.stroke();
      ctx.beginPath();ctx.moveTo(.14,-.83);ctx.bezierCurveTo(.01,-.83,-.06,-.93,-.09,-1.02);
      ctx.quadraticCurveTo(.10,-1.02,.14,-.83);ctx.closePath();ctx.stroke();
      ctx.lineWidth=.8/unit;
      for(let i=1;i<8;i++){const u=i/9;ctx.beginPath();ctx.moveTo(.14-.22*u,-.83-.18*u);ctx.lineTo(.14-.19*u,-.83-.23*u);ctx.stroke();}
      ctx.restore();
    }
    function tick(now:number) {
      frame=0;
      if(frozen || !visible || document.hidden) {last=0;return;}
      if(!last || now-last>=32) {time+=last?Math.min(.08,(now-last)/1000):0;last=now;draw();}
      frame=requestAnimationFrame(tick);
    }
    function sync() {
      if(frame) cancelAnimationFrame(frame);
      frame=0;last=0;
      if(!frozen && visible && !document.hidden) frame=requestAnimationFrame(tick);
      pause.textContent=frozen?'Animer':'Pause';
      pause.setAttribute('aria-label', frozen?'Animer la sculpture':'Mettre la sculpture en pause');
    }
    new ResizeObserver(()=>{
      width=stage.clientWidth;height=stage.clientHeight;
      const dpr=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);draw();
    }).observe(stage);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(stage);
    pause.hidden=false;pause.onclick=()=>{frozen=!frozen;sync();};
    reduced.addEventListener('change',()=>{frozen=reduced.matches;sync();});
    document.addEventListener('visibilitychange',sync);sync();
  }
}
