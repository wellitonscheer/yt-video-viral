// The switch and the numbers on the demo. Without this file the badges just show.
document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  const demo = document.querySelector('.demo');
  const toggle = demo.querySelector('.switch');
  const videos = [...demo.querySelectorAll('.video')];
  const example = demo.querySelector('.example .video');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timers = [];
  let observers = [];

  const open = (video) => {
    for (const v of videos) v.setAttribute('aria-pressed', String(v === video));
  };

  const setOn = (on) => {
    demo.classList.toggle('is-on', on);
    toggle.setAttribute('aria-checked', String(on));
    for (const v of videos) v.disabled = !on;
  };

  const stopIntro = () => {
    observers.forEach((o) => o.disconnect());
    timers.forEach(clearTimeout);
    timers = [];
  };

  // Runs once, `delay` ms after most of the element is on screen.
  const whenSeen = (element, delay, action) => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      timers.push(setTimeout(action, delay));
    }, { threshold: 0.5 });
    observer.observe(element);
    return observer;
  };

  toggle.addEventListener('click', () => {
    stopIntro();
    setOn(toggle.getAttribute('aria-checked') !== 'true');
  });

  for (const v of videos) {
    v.addEventListener('click', () => {
      stopIntro();
      open(v.getAttribute('aria-pressed') === 'true' ? null : v);
    });
  }

  if (reducedMotion) {
    setOn(true);
  } else {
    // The one animation: the page starts as plain YouTube, then the extension turns on.
    open(null);
    setOn(false);
    observers = [
      whenSeen(videos.find((v) => v.offsetParent), 900, () => setOn(true)),
      whenSeen(example, 900, () => {
        setOn(true);
        timers.push(setTimeout(() => open(example), 1300));
      }),
    ];
  }
});
