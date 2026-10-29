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

// Tema sinematik (katalog dan detail): kartu bertahap, sorotan kursor, miring 3D pada foto detail.
(() => {
  if (!document.body.classList.contains('cine')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let queued = false;
  function indexCards() {
    queued = false;
    document.querySelectorAll('.item-card').forEach((card, i) => card.style.setProperty('--i', Math.min(i % 9, 8)));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(indexCards); } };
  new MutationObserver(queue).observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  queue();

  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const card = e.target.closest?.('.item-card');
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }
    const visual = e.target.closest?.('.detail-visual');
    if (visual) {
      const r = visual.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      visual.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
      visual.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
      visual.style.setProperty('--zoom', '1.06');
    }
  }, { passive: true });

  document.addEventListener('pointerout', e => {
    const visual = e.target.closest?.('.detail-visual');
    if (visual && !visual.contains(e.relatedTarget)) ['--rx', '--ry'].forEach(p => visual.style.removeProperty(p)), visual.style.removeProperty('--zoom');
  }, { passive: true });
})();
