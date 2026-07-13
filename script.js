const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

menuToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  });
});

document.getElementById('year').textContent = new Date().getFullYear();

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));

const cursorLight = document.querySelector('.cursor-light');
window.addEventListener('pointermove', event => {
  cursorLight.style.left = `${event.clientX}px`;
  cursorLight.style.top = `${event.clientY}px`;
});

document.querySelectorAll('.track-play').forEach(button => {
  button.addEventListener('click', () => {
    const url = button.dataset.url;
    if (url) {
      window.open(url, '_blank', 'noopener');
    }
  });
});

document.querySelectorAll('.magnetic').forEach(button => {
  button.addEventListener('pointermove', event => {
    const rect = button.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    button.style.transform = `translate(${x * 0.08}px, ${y * 0.08}px)`;
  });

  button.addEventListener('pointerleave', () => {
    button.style.transform = '';
  });
});

document.getElementById('contactForm').addEventListener('submit', event => {
  event.preventDefault();

  const data = new FormData(event.currentTarget);
  const subject = encodeURIComponent(`Nuevo proyecto Beats2me: ${data.get('project')}`);
  const body = encodeURIComponent(
`Hola Beats2me,

Mi nombre es ${data.get('name')}.
Correo: ${data.get('email')}
Proyecto: ${data.get('project')}

Mi idea:
${data.get('message')}

Me gustaría conversar sobre los siguientes pasos.`
  );

  window.location.href =
    `mailto:David@beats2me.com?subject=${subject}&body=${body}`;
});
