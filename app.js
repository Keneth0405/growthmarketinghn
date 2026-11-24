const select = s => document.querySelector(s);
const toggle = select('#toggle');
function menu(open) {
  select('#menu').classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
}
toggle.onclick = () => menu(toggle.getAttribute('aria-expanded') === 'false');
const servicesMenu = select('.service-menu');
select('#menu').addEventListener('click', event => {
  if (event.target.closest('a')) {menu(false); servicesMenu.open = false;}
});
document.addEventListener('click', event => {
  if (!servicesMenu.contains(event.target)) servicesMenu.open = false;
});
servicesMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && servicesMenu.open) {
    event.stopPropagation();
    servicesMenu.open = false;
    servicesMenu.querySelector('summary').focus();
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {menu(false); toggle.focus();}
});
const photo = select('#heroimg');
function loaded(){photo.parentElement.classList.add('ready');document.documentElement.classList.remove('loading');}
if (photo) {
  if (photo.complete) loaded();
  else {photo.addEventListener('load', loaded);photo.addEventListener('error', loaded);}
}
// Reiniciar el efecto cuando el elemento sale completamente de la pantalla.
if ('IntersectionObserver' in window) {
  const visibility = new IntersectionObserver(entries => {
    entries.forEach(({target, isIntersecting}) => target.classList.toggle('entering', isIntersecting));
  });
  document.querySelectorAll('[data-reveal], .herotext, .art, .about > div').forEach(el => visibility.observe(el));
}

const form = select('#quote');
if (form) initializeQuote(form);

function initializeQuote(form) {
  const pages = Array.from(form.querySelectorAll('fieldset'));
  const bars = form.querySelectorAll('.progress-bars i');
  const result = select('#result');
  let step = 0;
  function showStep(index, focus = true) {
    step = index;
    form.hidden = false;
    result.hidden = true;
    pages.forEach((page, i) => {page.hidden = i !== step;});
    bars.forEach((bar, i) => bar.classList.toggle('complete', i <= step));
    select('#step-count').textContent = 'Paso ' + (step + 1) + ' de ' + pages.length;
    select('#prev').hidden = step === 0;
    select('#next').textContent = step === pages.length - 1 ? 'Preparar mi solicitud' : 'Continuar';
    select('#step-error').textContent = '';
    if (focus) pages[step].querySelector('legend').focus();
  }
  showStep(0, false);
  select('#prev').onclick = () => showStep(step - 1);
  select('#edit').onclick = () => showStep(0);
  const digits = /^[0-9]{8}$/;
  const letters = /^[\p{L}\p{M}\s]+$/u;
  function filterField(input) {
    if (!input.dataset.format) return;
    const numeric = input.dataset.format === 'digits';
    const normalize = value => numeric ? value.replace(/[^0-9]/g, '').slice(0,8) : value.replace(/[^\p{L}\p{M}\s]/gu, '');
    const clean = normalize(input.value);
    if (input.value === clean) return;
    const cursor = normalize(input.value.slice(0, input.selectionStart)).length;
    input.value = clean;
    input.setSelectionRange(cursor,cursor);
  }
  form.addEventListener('input', event => {
    if (!event.isComposing) filterField(event.target);
    select('#step-error').textContent = '';
  });
  form.addEventListener('compositionend', event => filterField(event.target));
  function validateStep() {
    const page = pages[step];
    function fail(input, message) {
      select('#step-error').textContent = message;
      input.focus();
      return false;
    }
    const choice = page.querySelector('[type="checkbox"]');
    if (choice && !page.querySelector(':checked')) return fail(choice, 'Elegí al menos un área.');
    for (const input of page.querySelectorAll('[required], [data-format]')) {
      const value = input.value.trim();
      if (input.required && !value) return fail(input, 'Completá este campo para continuar.');
      if (input.dataset.format === 'digits' && !digits.test(value)) return fail(input,'Ingresá ocho dígitos.');
      if (value && input.dataset.format === 'letters' && !letters.test(value)) return fail(input,'Usá letras y espacios.');
    }
    return true;
  }
  form.onsubmit = event => {
    event.preventDefault();
    if (!validateStep()) return;
    if (step < pages.length - 1) {showStep(step + 1); return;}
    const data = new FormData(form);
    const text = name => data.get(name).trim();
    const lines = [
      'Solicitud de cotización · Growth Marketing HN',
      'Servicios: ' + data.getAll('areas').join(', '),
      'Negocio: ' + text('negocio'),
      text('ciudad') && 'Ciudad: ' + text('ciudad'),
      'Objetivo: ' + text('objetivo'),
      'Inicio previsto: ' + text('plazo'),
      'Contacto: ' + text('nombre'),
      'WhatsApp: +504 ' + text('telefono')
    ];
    const brief = lines.filter(Boolean).join('\n');
    select('#brief').textContent = brief;
    select('#quote-message').value = brief;
    select('#wa').href = 'https://wa.me/50489476991?text=' + encodeURIComponent(brief);
    select('#status').textContent = '';
    form.hidden = true;
    result.hidden = false;
    result.querySelector('h3').focus();
  };
  select('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(select('#brief').textContent);
      select('#status').textContent = 'Resumen copiado.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(select('#brief'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      select('#status').textContent = 'Texto seleccionado. Usá la opción Copiar de tu dispositivo.';
    }
  };
  const requested = new URLSearchParams(location.search).get('area');
  for (const checkbox of form.querySelectorAll('[name="areas"]')) {
    if (checkbox.value === requested) checkbox.checked = true;
  }
}

// Los encabezados permanecen completos en el HTML para lectura y búsqueda.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const headingObserver = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('typing', entry.isIntersecting);
  });
  document.querySelectorAll('main h1, main h2').forEach(heading => {
    const reader = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (reader.nextNode()) nodes.push(reader.currentNode);
    let position = 0;
    const label = heading.innerText.replace(/\s+/g, ' ').trim();
    for (const node of nodes) {
      const line = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\s+)/)) {
        if (!part.trim()) {line.append(part); continue;}
        const word = document.createElement('g-word');
        word.className = 'type-word';
        for (const character of part) {
          const letter = document.createElement('g-letter');
          letter.className = 'type-letter';
          letter.style.setProperty('--delay', (position++ * 47) + 'ms');
          letter.textContent = character;
          word.append(letter);
        }
        line.append(word);
      }
      node.replaceWith(line);
    }
    heading.setAttribute('aria-label',label);
    headingObserver.observe(heading);
  });
}
