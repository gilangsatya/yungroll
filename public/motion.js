// Interaksi scroll beranda: parallax hero dan cerita yang menempel. Tanpa library.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const story = document.querySelector('[data-story]');
  if (reduce) { story?.classList.add('story-static'); return; }

  document.documentElement.classList.add('motion-on');
  const hero = document.querySelector('.flash-hero');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const steps = story ? [...story.querySelectorAll('.story-step')] : [];
  const imgs = story ? [...story.querySelectorAll('.story-stage img')] : [];
  const bars = story ? [...story.querySelectorAll('.story-progress i')] : [];
  let ticking = false, active = -1;

  function setStep(i) {
    if (i === active) return;
    active = i;
    steps.forEach((el, n) => el.classList.toggle('on', n === i));
    imgs.forEach((el, n) => el.classList.toggle('on', n === i));
    bars.forEach((el, n) => el.classList.toggle('on', n <= i));
  }

  function update() {
    ticking = false;
    if (hero) {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--hp', clamp(-r.top / Math.max(r.height, 1)).toFixed(3));
    }
    if (story) {
      const r = story.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(r.height - innerHeight, 1));
      story.style.setProperty('--sp', p.toFixed(3));
      setStep(Math.min(steps.length - 1, Math.floor(p * steps.length)));
    }
  }

  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();
})();

// Redesign v2: kartu bertahap, miring 3D kartu/foto detail, hero 3D mengikuti kursor.
(() => {
  if (!document.body.classList.contains('v2')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;

  let queued = false;
  const indexCards = () => { queued = false; document.querySelectorAll('.item-card').forEach((c, i) => c.style.setProperty('--i', i % 9)); };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(indexCards); } };
  new MutationObserver(queue).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  queue();

  const tilt = (el, e, max, target = el) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    target.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
    target.style.setProperty('--rx', (-y * max * .7).toFixed(2) + 'deg');
    return [x, y];
  };
  const reset = (t, ...props) => props.forEach(p => t.style.removeProperty(p));

  document.addEventListener('pointermove', e => {
    const art = e.target.closest?.('.item-art');
    if (art) tilt(art, e, 14);
    const visual = e.target.closest?.('.detail-visual');
    if (visual) { tilt(visual, e, 16); visual.style.setProperty('--zoom', '1.06'); }
    const hero = e.target.closest?.('.flash-hero');
    if (hero) {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--px', (((e.clientX - r.left) / r.width - .5) * 2).toFixed(3));
      hero.style.setProperty('--py', (((e.clientY - r.top) / r.height - .5) * 2).toFixed(3));
    }
  }, { passive: true });

  document.addEventListener('pointerout', e => {
    const art = e.target.closest?.('.item-art');
    if (art && !art.contains(e.relatedTarget)) reset(art, '--rx', '--ry');
    const visual = e.target.closest?.('.detail-visual');
    if (visual && !visual.contains(e.relatedTarget)) reset(visual, '--rx', '--ry', '--zoom');
    const hero = e.target.closest?.('.flash-hero');
    if (hero && !hero.contains(e.relatedTarget)) reset(hero, '--px', '--py');
  }, { passive: true });
})();
