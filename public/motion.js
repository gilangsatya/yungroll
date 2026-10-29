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
