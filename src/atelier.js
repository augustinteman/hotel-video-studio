// Each tool follows the live bounding box of the element it is placing.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const palette = ['#9ecfff', '#f4c985', '#b6e4d7', '#cebdf7'];
const targets = [
  '.tide-nav', '.tide-brand', '.tide-links a', '.tide-contact', '.tide-copy h1',
  '.tide-stage', '.tide-sub', '.tide-actions a', '.service-heading h2', '.offer',
  '.lab-heading h2', '.mood-choice', '.lab-stage', '.lab-cta', '.method h2',
  '.steps details', '.footer-brand'
];

function startAtelier() {
  const film = document.createElement('canvas');
  film.setAttribute('aria-hidden', 'true');
  Object.assign(film.style, { position:'fixed', inset:'0', width:'100%', height:'100%',
    pointerEvents:'none', zIndex:'90', visibility:'hidden' });
  const ctx = film.getContext('2d');
  if (!ctx) return;
  document.body.append(film);
  const items = new Map();
  const indices = new Map();
  let frame = 0;
  let ratio = 1;

  function resize() {
    ratio = Math.min(devicePixelRatio || 1, 2);
    film.width = Math.round(innerWidth * ratio);
    film.height = Math.round(innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resize();
  addEventListener('resize', resize);

  function pointer(x, y, color, pressed) {
    ctx.save();
    ctx.translate(x, y);
    const size = pressed ? .85 : 1;
    ctx.scale(size, size);
    ctx.shadowColor = '#101b2c88';
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(3, 21); ctx.lineTo(8, 15);
    ctx.lineTo(13, 23); ctx.lineTo(17, 21); ctx.lineTo(12, 13);
    ctx.lineTo(21, 12); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#203044'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }

  function paint(now) {
    ctx.clearRect(0, 0, film.width / ratio, film.height / ratio);
    for (const [el, item] of items) {
      const t = (now - item.start) / item.duration;
      if (t >= 1) {
        item.animation.cancel();
        items.delete(el);
        continue;
      }
      if (t < 0) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
      const { color, side } = item;
      const anchorX = Math.max(12, Math.min(innerWidth - 14, side > 0 ? r.right : r.left));
      const anchorY = Math.max(r.top + 2, Math.min(r.bottom, innerHeight - 16));
      const inbound = Math.max(0, 1 - t / .21);
      const outbound = Math.max(0, (t - .83) / .17);
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 14, (1 - t) * 9);
      if (t >= .2 && t < .85) {
        ctx.strokeStyle = color; ctx.lineWidth = 1;
        ctx.strokeRect(r.x + .5, r.y + .5, r.width - 1, r.height - 1);
        ctx.fillStyle = color;
        for (const x of [r.left, r.right]) {
          for (const y of [r.top, r.bottom]) ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
        }
        if (t > .64) {
          ctx.save(); ctx.globalAlpha *= .48; ctx.setLineDash([3,5]);
          ctx.beginPath(); ctx.moveTo(anchorX, r.bottom); ctx.lineTo(anchorX, r.bottom + 45);
          ctx.moveTo(anchorX, r.bottom); ctx.lineTo(anchorX + side * 65, r.bottom); ctx.stroke();
          ctx.restore();
        }
      }
      pointer(anchorX + side * (inbound * 70 + outbound * 55),
        anchorY - inbound * 70 + outbound * 32, color, t > .2 && t < .83);
      ctx.restore();
    }
    film.style.visibility = items.size ? 'visible' : 'hidden';
    frame = items.size ? requestAnimationFrame(paint) : 0;
  }

  function place(el, order) {
    const index = indices.get(el);
    const side = index % 2 ? 1 : -1;
    const duration = 1550 + (index % 3) * 130;
    const delay = Math.min(order, 7) * 85;
    const bar = el.matches('.tide-nav');
    const dx = side * Math.min(innerWidth * .065, 58);
    const initial = { translate: bar ? '0 -9px' : dx + 'px 16px',
      scale: bar ? '.9 1' : '.86', opacity: .35 };
    const animation = el.animate([
      { ...initial, offset:0 }, { ...initial, offset:.21 },
      { translate: side * 4 + 'px 2px', scale: bar ? '.98 1' : '.94', opacity:1, offset:.57 },
      { translate:'0 0', scale:'1', opacity:1, offset:.76 },
      { translate:'0 0', scale:'1', opacity:1, offset:1 }
    ], { duration, delay, fill:'backwards', easing:'ease-in-out' });
    items.set(el, { animation, start:performance.now() + delay, duration, side,
      color:palette[index % palette.length] });
    if (!frame) frame = requestAnimationFrame(paint);
  }

  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting || !entry.boundingClientRect.width) continue;
      observer.unobserve(entry.target);
      place(entry.target, order++);
    }
  }, { threshold:0.08 });
  document.querySelectorAll(targets.join(',')).forEach((el, index) => {
    indices.set(el, index);
    observer.observe(el);
  });
  function stop() {
    observer.disconnect(); cancelAnimationFrame(frame);
    items.forEach(item => item.animation.cancel()); items.clear(); film.remove();
    removeEventListener('resize', resize);
    motion.removeEventListener('change', stop);
  }
  motion.addEventListener('change', stop);
}

if (!motion.matches && 'IntersectionObserver' in window && Element.prototype.animate) startAtelier();
