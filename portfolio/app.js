const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
const mobile = matchMedia('(max-width: 740px)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.dataset.collapsed = String(!open);
}

function syncMenu() {
  menu.hidden = !mobile.matches;
  setMenu(!mobile.matches);
}

syncMenu();
mobile.addEventListener('change', syncMenu);
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
navigation.addEventListener('click', event => {
  if (mobile.matches && event.target.closest('a')) {
    setMenu(false);
    menu.focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobile.matches && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const trace = document.querySelector('#trace-controls');
if (trace) {
  const outcomes = {
    allow: {
      label: 'Allow',
      description: 'The approved prompt continues to the provider.',
      steps: ['Authentication', 'Trusted tenant scope', 'Policy decision', 'Provider stream', 'Audit record'],
    },
    mask: {
      label: 'Allow with masking',
      description: 'Only the sanitized prompt crosses the provider boundary.',
      steps: ['Authentication', 'PII detection', 'Mask sensitive spans', 'Provider stream', 'Audit record'],
    },
    block: {
      label: 'Block',
      description: 'Policy stops the request before any provider call.',
      steps: ['Authentication', 'Risk scoring', 'Policy decision', 'No provider call', 'Audit record'],
    },
  };
  const buttons = [...trace.querySelectorAll('button')];
  const label = document.querySelector('#trace-label');
  const description = document.querySelector('#trace-description');
  const steps = document.querySelector('#trace-steps');
  trace.hidden = false;

  trace.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const outcome = outcomes[button.dataset.trace];
    buttons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    label.textContent = outcome.label;
    description.textContent = outcome.description;
    steps.replaceChildren(...outcome.steps.map(step => {
      const item = document.createElement('li');
      item.textContent = step;
      return item;
    }));
  });
}

const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const hero = document.querySelector('.hero');
const portrait = document.querySelector('.hero-portrait');

if (hero && portrait) {
  hero.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType !== 'mouse') return;
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    portrait.style.setProperty('--portrait-x', x * 18 + 'px');
    portrait.style.setProperty('--portrait-y', y * 12 + 'px');
  });
  hero.addEventListener('pointerleave', () => {
    portrait.style.removeProperty('--portrait-x');
    portrait.style.removeProperty('--portrait-y');
  });
}

if (motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.15 });

  document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
}

import "./contact.js";

const projectFilters = document.querySelector('#project-filters');
if (projectFilters) {
  const projects = [...document.querySelectorAll('#work [data-kind]')];
  const collaborations = document.querySelector('#collaborations');
  const buttons = [...projectFilters.querySelectorAll('button')];
  const status = document.querySelector('#project-filter-status');

  function showProjects(filter) {
    for (const project of projects) {
      project.hidden = filter !== 'all' && !project.dataset.kind.split(' ').includes(filter);
    }
    collaborations.hidden = filter !== 'all' && filter !== 'collaborative';
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.projectFilter === filter));
    }
  }

  projectFilters.hidden = false;
  projectFilters.addEventListener('click', event => {
    const button = event.target.closest('button[data-project-filter]');
    if (!button) return;
    showProjects(button.dataset.projectFilter);
    const count = projects.filter(project => !project.hidden).length;
    status.textContent = `${count} projects shown`;
  });

  window.addEventListener('hashchange', () => {
    const project = projects.find(item => '#' + item.id === location.hash);
    const target = location.hash === '#collaborations' ? collaborations : project;
    if (target?.hidden) {
      showProjects('all');
      status.textContent = '';
      target.scrollIntoView();
    }
  });
}
