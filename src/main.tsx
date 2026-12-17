// The loupe samples the exact same engraving at the coordinates below its glass.
const disc = document.querySelector<HTMLButtonElement>('.seal-disc');
const mode = document.querySelector<HTMLButtonElement>('#seal-mode');
if (disc && mode) {
  const glass = disc.querySelector<HTMLElement>('.seal-loupe')!;
  disc.disabled = false;
  mode.hidden = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let enlarged = false;
  let x = .56, y = .48;
  const scale = 2.35;
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

  function render() {
    const size = disc.clientWidth;
    const lens = glass.offsetWidth;
    disc.style.setProperty('--beam-x', (x * 100) + '%');
    disc.style.setProperty('--beam-y', (y * 100) + '%');
    if (!enlarged || !size) return;
    const cx = clamp(x * size, lens/2, size - lens/2);
    const cy = clamp(y * size, lens/2, size - lens/2);
    glass.style.left = cx + 'px';
    glass.style.top = cy + 'px';
    const imageSize = size * .98;
    const inset = (size - imageSize) / 2;
    glass.style.backgroundSize = (imageSize * scale) + 'px';
    glass.style.backgroundPosition = (lens/2 - (cx - inset) * scale) + 'px ' + (lens/2 - (cy - inset) * scale) + 'px';
  }
  function toggle(active: boolean) {
    enlarged = active;
    disc.setAttribute('aria-pressed', String(active));
    mode.setAttribute('aria-pressed', String(active));
    mode.firstChild!.textContent = active ? 'Vue d’ensemble ' : 'Observer la gravure ';
    mode.lastElementChild!.textContent = active ? '−' : '＋';
    render();
  }
  function aim(event: MouseEvent) {
    const r = disc.getBoundingClientRect();
    x = clamp((event.clientX - r.left) / r.width, 0, 1);
    y = clamp((event.clientY - r.top) / r.height, 0, 1);
    render();
  }
  disc.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse' && (enlarged || !reduced.matches)) aim(event);
  });
  disc.addEventListener('click', event => {
    if (event.detail) aim(event);
    if (!enlarged || !event.detail || matchMedia('(hover:hover)').matches) toggle(!enlarged);
  });
  mode.addEventListener('click', () => { toggle(!enlarged); if (enlarged) disc.focus({preventScroll:true}); });
  disc.addEventListener('keydown', event => {
    if (event.key === 'Escape') { toggle(false); return; }
    const steps: Record<string, [number, number]> = {ArrowRight:[.08,0],ArrowLeft:[-.08,0],ArrowDown:[0,.08],ArrowUp:[0,-.08]};
    if (!enlarged || !steps[event.key]) return;
    event.preventDefault();
    const [dx,dy] = steps[event.key];
    x=clamp(x+dx,0,1);y=clamp(y+dy,0,1);render();
  });
  new ResizeObserver(render).observe(disc);
}
