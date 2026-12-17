// Each tool follows the live bounding box of the element it is placing.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const ink = '#080808';
const rim = 'rgba(255,255,255,.82)';
const targets = [
  '.tide-nav', '.tide-brand', '.tide-links a', '.tide-contact', '.tide-copy h1',
  '.tide-stage', '.tide-sub', '.tide-actions a', '.service-heading h2', '.offer',
  '.lab-heading .display', '.mood-choice', '.lab-stage', '.lab-cta', '.method .display',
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

  function pointer(x, y, pressed) {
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
    ctx.fillStyle = ink; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = rim; ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }

  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }
  function mix(a, b, t) { return a + (b - a) * t; }

  function selection(r, handleX, handleY, t) {
    ctx.save();
    ctx.globalAlpha *= ease((t - .19) / .05) * (1 - ease((t - .84) / .07));
    ctx.strokeStyle = ink;
    ctx.shadowColor = rim;
    ctx.shadowBlur = 2;
    ctx.lineWidth = 1;
    ctx.strokeRect(r.left, r.top, r.width, r.height);
    for (const x of [r.left, r.right]) {
      for (const y of [r.top, r.bottom]) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.strokeRect(x - 3, y - 3, 6, 6);
      }
    }
    if (t >= .68) {
      // Extend the two edges through the handle as the piece snaps into place.
      const reach = 42 * ease((t - .68) / .09);
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(handleX - reach, handleY); ctx.lineTo(handleX + reach, handleY);
      ctx.moveTo(handleX, handleY - reach); ctx.lineTo(handleX, handleY + reach);
      ctx.stroke();
    }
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
      const left = item.fromLeft;
      const edgeX = left ? -26 : innerWidth + 26;
      const handleX = left ? r.left : r.right;
      const handleY = item.upper ? r.top : r.bottom;
      // Grip inside the frame for the drag, then travel to its true resize handle.
      const gripX = mix(handleX, left ? r.right : r.left, .22);
      const gripY = mix(handleY, item.upper ? r.bottom : r.top, .18);
      const approach = ease(t / .19);
      const reach = ease((t - .49) / .13);
      const leave = ease((t - .88) / .12);
      const laneY = Math.max(18, Math.min(innerHeight - 22, gripY - 38));
      const x = mix(mix(mix(edgeX, gripX, approach), handleX, reach), edgeX, leave);
      const y = mix(mix(mix(laneY, gripY, approach), handleY, reach), laneY, leave);
      if (t >= .19 && t < .91) selection(r, handleX, handleY, t);
      pointer(x, y, (t >= .19 && t < .49) || (t >= .62 && t < .84));
    }
    film.style.visibility = items.size ? 'visible' : 'hidden';
    frame = items.size ? requestAnimationFrame(paint) : 0;
  }

  function place(el, order, rect) {
    const fromLeft = rect.left + rect.width / 2 <= innerWidth / 2;
    const upper = rect.bottom > innerHeight - 32 || rect.top >= innerHeight / 2;
    const bar = el.matches('.tide-nav');
    const duration = bar || el.matches('h1,.tide-stage,.lab-stage') ? 3500 : 3100;
    const delay = Math.min(order, 9) * 145;
    const dx = (fromLeft ? -1 : 1) * Math.min(innerWidth * .085, 84);
    const small = bar ? '.83 1' : '.84';
    const origin = (fromLeft ? 'right ' : 'left ') + (upper ? 'bottom' : 'top');
    const initial = { translate: dx + 'px 12px', scale: small, opacity: .24 };
    const placed = { translate: '0 0', scale: small, opacity: 1 };
    const final = { translate: '0 0', scale: '1', opacity: 1 };
    const poses = [
      { ...initial, offset: 0 }, { ...initial, offset: .19 },
      { ...placed, offset: .49 }, { ...placed, offset: .62 },
      { ...final, offset: .80 }, { ...final, offset: 1 }
    ];
    const animation = el.animate(poses.map(pose => ({
      ...pose, transformOrigin: origin, easing: 'ease-in-out'
    })), { duration, delay, fill: 'backwards' });
    items.set(el, { animation, start: performance.now() + delay, duration, fromLeft, upper });
    if (!frame) frame = requestAnimationFrame(paint);
  }

  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting || !entry.boundingClientRect.width) continue;
      observer.unobserve(entry.target);
      place(entry.target, order++, entry.boundingClientRect);
    }
  }, { threshold:0.08 });
  document.querySelectorAll(targets.join(',')).forEach(el => {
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
