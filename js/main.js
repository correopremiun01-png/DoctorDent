/**
 * main.js
 * Interacciones generales de la página: navegación, servicios, planes,
 * agenda, formularios, modales, notificaciones y acordeón.
 *
 * Todo funciona en el navegador con los datos ficticios de data.js.
 * Ninguna operación es real (no hay citas, cobros ni envíos de correo).
 */
(function () {
  'use strict';

  const D = window.DQD;
  if (!D) {
    console.error('[DoctorQDent] No se cargó data.js; la página funcionará de forma limitada.');
    return;
  }
  document.documentElement.classList.remove('no-js');

  /* ================================================================== */
  /* Utilidades                                                          */
  /* ================================================================== */
  const $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  const $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /** Crea un elemento de forma segura (el texto siempre va por textContent). */
  function el(tag, options, children) {
    const node = document.createElement(tag);
    const opts = options || {};
    if (opts.className) node.className = opts.className;
    if (opts.text !== undefined) node.textContent = opts.text;
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (key) {
        if (opts.attrs[key] !== null && opts.attrs[key] !== undefined) node.setAttribute(key, opts.attrs[key]);
      });
    }
    (children || []).forEach(function (child) { if (child) node.appendChild(child); });
    return node;
  }

  function icon(className) {
    return el('i', { className: className, attrs: { 'aria-hidden': 'true' } });
  }

  /** Ejecuta una función sin que un error rompa el resto de la página. */
  function safe(name, fn) {
    try { fn(); } catch (err) { console.error('[DoctorQDent] Error en ' + name + ':', err); }
  }

  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  function setLoading(button, loading) {
    button.classList.toggle('is-loading', loading);
    button.disabled = loading;
    button.setAttribute('aria-busy', loading ? 'true' : 'false');
  }

  const S = D.schedule;

  /* ================================================================== */
  /* Notificaciones (toasts)                                             */
  /* ================================================================== */
  const toastRegion = $('#toast-region');
  const TOAST_ICONS = { success: 'fa-solid fa-circle-check', error: 'fa-solid fa-circle-exclamation', info: 'fa-solid fa-circle-info' };

  function toast(message, type, title) {
    const kind = type || 'info';
    const content = el('div', {}, [title ? el('strong', { text: title }) : null, el('p', { text: message })]);
    const close = el('button', { className: 'toast-close', attrs: { type: 'button', 'aria-label': 'Cerrar notificación' } }, [icon('fa-solid fa-xmark')]);
    const node = el('div', { className: 'toast toast--' + kind, attrs: { role: kind === 'error' ? 'alert' : 'status' } }, [icon(TOAST_ICONS[kind]), content, close]);
    toastRegion.appendChild(node);
    const remove = function () {
      if (!node.isConnected) return;
      node.classList.add('is-leaving');
      setTimeout(function () { node.remove(); }, 260);
    };
    close.addEventListener('click', remove);
    setTimeout(remove, 4800);
  }

  /* ================================================================== */
  /* Modales                                                             */
  /* ================================================================== */
  /* Pila de modales: si se abre uno encima de otro (p. ej. la política de
     privacidad desde el formulario de reserva), al cerrarlo se vuelve al anterior
     sin perder lo que el usuario había escrito. */
  const Modal = (function () {
    const stack = []; // { modal, lastFocus }
    let openModal = null;

    function focusable(container) {
      return $$('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
        .filter(function (n) { return n.offsetParent !== null; });
    }

    function open(id) {
      const modal = document.getElementById(id);
      if (!modal) return;
      if (openModal === modal) return;
      stack.push({ modal: modal, lastFocus: document.activeElement });
      if (openModal) openModal.hidden = true;
      modal.hidden = false;
      openModal = modal;
      document.body.classList.add('no-scroll');
      const first = focusable(modal).find(function (n) { return !n.classList.contains('modal-close'); }) || focusable(modal)[0];
      setTimeout(function () { if (first) first.focus(); }, 30);
    }

    function close() {
      if (!openModal) return;
      const entry = stack.pop();
      openModal.hidden = true;
      const previous = stack.length ? stack[stack.length - 1].modal : null;
      openModal = previous;
      if (previous) previous.hidden = false;
      else document.body.classList.remove('no-scroll');
      if (entry && entry.lastFocus && typeof entry.lastFocus.focus === 'function' && entry.lastFocus.isConnected) entry.lastFocus.focus();
    }

    function closeAll() {
      while (openModal) close();
    }

    document.addEventListener('click', function (e) {
      if (openModal && e.target.closest('[data-close]') && openModal.contains(e.target)) close();
    });

    document.addEventListener('keydown', function (e) {
      if (!openModal) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') {
        const items = focusable(openModal);
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    return { open: open, close: close, closeAll: closeAll, isOpen: function () { return !!openModal; } };
  })();

  /* ================================================================== */
  /* Navegación                                                          */
  /* ================================================================== */
  function initNav() {
    const navbar = $('#navbar');
    const toggle = $('#nav-toggle');
    const links = $('#nav-links');

    function setMenu(open) {
      links.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    }

    toggle.addEventListener('click', function () { setMenu(!links.classList.contains('is-open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a, button')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    document.addEventListener('click', function (e) {
      if (links.classList.contains('is-open') && !e.target.closest('.nav-inner')) setMenu(false);
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setMenu(false); });

    const onScroll = function () { navbar.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Enlace activo según la sección visible
    if ('IntersectionObserver' in window) {
      const navLinks = $$('.nav-link');
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          navLinks.forEach(function (link) {
            link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      ['servicios', 'planes', 'agenda', 'beneficios', 'faq', 'contacto'].forEach(function (id) {
        const section = document.getElementById(id);
        if (section) observer.observe(section);
      });
    }
  }

  /* ================================================================== */
  /* Hero: próximo horario libre                                         */
  /* ================================================================== */
  function updateHeroSlot() {
    const target = $('#hero-next-slot');
    const next = S.getNextAvailable();
    if (!next) { target.textContent = 'Consulta la agenda'; return; }
    const today = S.toKey(new Date());
    const dayLabel = next.date === today ? 'Hoy' : S.formatDate(next.date);
    target.textContent = dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1) + ', ' + S.formatTime(next.time);
  }

  /* ================================================================== */
  /* Servicios: búsqueda y filtros                                       */
  /* ================================================================== */
  const serviceState = { category: 'todos', query: '' };

  function normalize(text) {
    return String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function renderServiceFilters() {
    const group = $('#service-filters');
    group.textContent = '';
    D.categories.forEach(function (cat) {
      const chip = el('button', {
        className: 'chip', text: cat.label,
        attrs: { type: 'button', 'data-category': cat.id, 'aria-pressed': String(cat.id === serviceState.category) }
      });
      group.appendChild(chip);
    });
  }

  function serviceCard(service) {
    const category = D.categories.find(function (c) { return c.id === service.category; });
    const features = el('ul', { className: 'service-features' }, service.features.map(function (f) {
      return el('li', {}, [icon('fa-solid fa-check'), el('span', { text: f })]);
    }));

    const priceBlock = el('div', { className: 'service-price' }, [
      el('span', { className: 'price', text: service.priceLabel }),
      el('span', { className: 'price-unit', text: service.unit }),
      service.student
        ? el('span', { className: 'price-student', text: 'Precio estudiante: ' + (service.priceLabel.indexOf('Desde') === 0 ? 'desde ' : '') + D.money(D.studentPrice(service)) })
        : el('span', { className: 'price-meta', text: 'Consulta opciones de pago en cuotas' }),
      el('span', { className: 'price-meta', text: 'Duración: ' + service.duration })
    ]);

    return el('article', { className: 'service-card', attrs: { 'aria-labelledby': 'svc-' + service.id } }, [
      el('div', { className: 'service-media' }, [
        el('span', { className: 'service-icon' }, [icon(service.icon)]),
        el('span', { className: 'tag', text: category ? category.label : '' })
      ]),
      el('div', { className: 'service-body' }, [
        el('h3', { text: service.name, attrs: { id: 'svc-' + service.id } }),
        el('p', { className: 'service-desc', text: service.description }),
        features,
        el('p', { className: 'service-benefit' }, [icon('fa-solid fa-heart-pulse'), el('span', { text: service.benefit })]),
        priceBlock,
        el('div', { className: 'service-actions' }, [
          el('button', { className: 'btn btn-primary btn-sm', text: 'Reservar', attrs: { type: 'button', 'data-action': 'open-booking', 'data-service': service.id, 'aria-label': 'Reservar ' + service.name } }),
          el('button', { className: 'btn btn-outline btn-sm', text: 'Preguntar a Denty', attrs: { type: 'button', 'data-action': 'ask-denty', 'data-service': service.id, 'aria-label': 'Preguntar a Denty sobre ' + service.name } })
        ])
      ])
    ]);
  }

  function renderServices() {
    const grid = $('#service-grid');
    const q = normalize(serviceState.query.trim());
    const list = D.services.filter(function (s) {
      const inCategory = serviceState.category === 'todos' || s.category === serviceState.category;
      if (!inCategory) return false;
      if (!q) return true;
      const haystack = normalize([s.name, s.description, s.features.join(' '), s.keywords.join(' ')].join(' '));
      return q.split(/\s+/).every(function (word) { return haystack.indexOf(word) !== -1; });
    });

    grid.textContent = '';
    list.forEach(function (s, i) {
      const card = serviceCard(s);
      card.style.animationDelay = (i * 40) + 'ms';
      grid.appendChild(card);
    });
    $('#service-empty').hidden = list.length > 0;
    $('#service-count').textContent = list.length === 1 ? '1 tratamiento encontrado' : list.length + ' tratamientos encontrados';
  }

  function initServices() {
    renderServiceFilters();
    renderServices();

    $('#service-filters').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-category]');
      if (!chip) return;
      serviceState.category = chip.getAttribute('data-category');
      $$('#service-filters .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      renderServices();
    });

    let timer;
    $('#service-search').addEventListener('input', function (e) {
      clearTimeout(timer);
      timer = setTimeout(function () { serviceState.query = e.target.value; renderServices(); }, 150);
    });

    $('#service-reset').addEventListener('click', function () {
      serviceState.category = 'todos';
      serviceState.query = '';
      $('#service-search').value = '';
      renderServiceFilters();
      renderServices();
      $('#service-search').focus();
    });
  }

  /* ================================================================== */
  /* Planes                                                              */
  /* ================================================================== */
  let billing = 'monthly';

  function planPrice(plan) {
    return billing === 'annual' ? Math.round((plan.monthly * 10) / 12) : plan.monthly;
  }

  function renderPlans() {
    const grid = $('#plan-grid');
    grid.textContent = '';
    D.plans.forEach(function (plan) {
      const billingText = billing === 'annual'
        ? 'Pago único de ' + D.money(plan.monthly * 10) + ' al año'
        : 'Sin permanencia mínima';
      const card = el('article', { className: 'plan-card reveal is-visible' + (plan.featured ? ' plan-card--featured' : ''), attrs: { 'aria-labelledby': 'plan-' + plan.id } }, [
        plan.featured ? el('span', { className: 'plan-ribbon', text: '★ Más elegido por estudiantes' }) : null,
        el('h3', { text: plan.name, attrs: { id: 'plan-' + plan.id } }),
        el('p', { className: 'plan-tagline', text: plan.tagline }),
        el('div', { className: 'plan-price' }, [el('strong', { text: D.money(planPrice(plan)) }), el('span', { text: '/mes' })]),
        el('p', { className: 'plan-billing', text: billingText }),
        el('ul', { className: 'plan-perks' }, plan.perks.map(function (perk) {
          return el('li', {}, [icon('fa-solid fa-circle-check'), el('span', { text: perk })]);
        })),
        el('button', {
          className: 'btn btn-block ' + (plan.featured ? 'btn-white' : 'btn-primary'),
          text: 'Elegir ' + plan.name,
          attrs: { type: 'button', 'data-action': 'open-plan', 'data-plan': plan.id }
        })
      ]);
      grid.appendChild(card);
    });
  }

  function renderComparison() {
    const table = $('#compare-table');
    $$('thead, tbody', table).forEach(function (n) { n.remove(); });
    const headRow = el('tr', {}, [el('th', { text: 'Incluye', attrs: { scope: 'col' } })].concat(D.plans.map(function (p) {
      return el('th', { text: p.name, className: p.featured ? 'is-featured' : '', attrs: { scope: 'col' } });
    })));
    const priceRow = el('tr', {}, [el('td', { text: 'Precio por mes' })].concat(D.plans.map(function (p) {
      return el('td', {}, [el('strong', { text: D.money(planPrice(p)) })]);
    })));
    const rows = D.planComparison.map(function (row) {
      return el('tr', {}, [el('td', { text: row.label })].concat(row.values.map(function (v) {
        if (v === true) return el('td', {}, [icon('fa-solid fa-check'), el('span', { className: 'sr-only', text: 'Sí' })]);
        if (v === false) return el('td', {}, [icon('fa-solid fa-minus'), el('span', { className: 'sr-only', text: 'No' })]);
        return el('td', { text: v });
      })));
    });
    table.appendChild(el('thead', {}, [headRow]));
    table.appendChild(el('tbody', {}, [priceRow].concat(rows)));
  }

  function setCompare(open) {
    const btn = $('#compare-toggle');
    $('#compare-panel').hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    $('span', btn).textContent = open ? 'Ocultar comparación' : 'Comparar planes en detalle';
  }

  function initPlans() {
    renderPlans();
    renderComparison();

    $$('.billing-option').forEach(function (btn) {
      btn.addEventListener('click', function () {
        billing = btn.getAttribute('data-billing');
        $$('.billing-option').forEach(function (b) {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderPlans();
        renderComparison();
      });
    });

    $('#compare-toggle').addEventListener('click', function () {
      setCompare($('#compare-panel').hidden);
    });
  }

  /* ---- Modal de afiliación a plan ---- */
  let selectedPlan = null;

  function openPlanModal(planId) {
    selectedPlan = D.getPlan(planId);
    if (!selectedPlan) return;
    $('#plan-form').reset();
    clearErrors($('#plan-form'));
    $('#plan-form-view').hidden = false;
    $('#plan-success-view').hidden = true;
    $('#plan-title').textContent = 'Afíliate a ' + selectedPlan.name;
    $('#plan-subtitle').textContent = D.money(planPrice(selectedPlan)) + '/mes · pago ' + (billing === 'annual' ? 'anual' : 'mensual') + ' · solicitud de demostración';
    Modal.open('modal-plan');
  }

  function initPlanForm() {
    const form = $('#plan-form');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearErrors(form);
      const name = $('#pl-name');
      const email = $('#pl-email');
      let ok = true;
      if (!NAME_RE.test(name.value.trim())) { setError(name, 'err-pl-name', 'Escribe tu nombre (solo letras, mínimo 3).'); ok = false; }
      if (!EMAIL_RE.test(email.value.trim())) { setError(email, 'err-pl-email', 'Ingresa un correo válido, por ejemplo ana@correo.com.'); ok = false; }
      if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }

      const btn = $('#plan-submit');
      setLoading(btn, true);
      await wait(1000);
      setLoading(btn, false);

      const firstName = name.value.trim().split(/\s+/)[0];
      $('#plan-success-text').textContent = '¡Gracias, ' + firstName + '! Registramos tu interés en ' + selectedPlan.name +
        ' (' + D.money(planPrice(selectedPlan)) + '/mes). En un servicio real, te escribiríamos a ' + email.value.trim() + ' para completar la afiliación.';
      $('#plan-form-view').hidden = true;
      $('#plan-success-view').hidden = false;
      $('#plan-success-title').focus();
      toast('Solicitud de afiliación simulada correctamente.', 'success', 'Plan ' + selectedPlan.name);
    });
  }

  /* ================================================================== */
  /* Agenda de dentistas                                                 */
  /* ================================================================== */
  const agendaState = { specialty: 'todas', day: null };

  function renderSpecialtyFilters() {
    const group = $('#specialty-filters');
    group.textContent = '';
    D.specialties.forEach(function (sp) {
      group.appendChild(el('button', {
        className: 'chip', text: sp.label,
        attrs: { type: 'button', 'data-specialty': sp.id, 'aria-pressed': String(sp.id === agendaState.specialty) }
      }));
    });
  }

  function renderDays() {
    const strip = $('#day-strip');
    strip.textContent = '';
    const days = S.getNextDays(10);
    if (!agendaState.day || days.indexOf(agendaState.day) === -1) {
      // Abrimos en el primer día que tenga algún horario libre
      agendaState.day = days.find(function (key) {
        return D.dentists.some(function (d) { return S.getSlots(d.id, key).some(function (s) { return s.available; }); });
      }) || days[0];
    }
    const today = S.toKey(new Date());
    days.forEach(function (key) {
      const date = new Date(key + 'T12:00:00');
      const weekday = key === today ? 'Hoy' : date.toLocaleDateString('es-PE', { weekday: 'short' }).replace('.', '');
      const month = date.toLocaleDateString('es-PE', { month: 'short' }).replace('.', '');
      strip.appendChild(el('button', {
        className: 'day-chip',
        attrs: { type: 'button', 'data-day': key, 'aria-pressed': String(key === agendaState.day), 'aria-label': S.formatDate(key, true) }
      }, [el('small', { text: weekday }), el('strong', { text: String(date.getDate()) }), el('small', { text: month })]));
    });
  }

  function renderDentists() {
    const grid = $('#dentist-grid');
    grid.textContent = '';
    const list = D.dentists.filter(function (d) {
      return agendaState.specialty === 'todas' || d.specialtyId === agendaState.specialty;
    });

    list.forEach(function (dentist, i) {
      const slots = S.getSlots(dentist.id, agendaState.day);
      let slotArea;
      if (!slots.length) {
        slotArea = el('p', { className: 'dentist-off' }, [icon('fa-regular fa-calendar-xmark'), el('span', { text: 'No atiende este día. Prueba con otra fecha.' })]);
      } else {
        const freeCount = slots.filter(function (s) { return s.available; }).length;
        slotArea = el('div', {}, [
          el('p', { className: 'dentist-meta', text: freeCount ? freeCount + ' horarios libres' : 'Agenda llena este día' }),
          el('div', { className: 'slot-row' }, slots.map(function (slot) {
            const label = S.formatTime(slot.time);
            const btn = el('button', {
              className: 'slot', text: label,
              attrs: {
                type: 'button', 'data-action': 'pick-slot', 'data-dentist': dentist.id, 'data-date': agendaState.day, 'data-time': slot.time,
                'aria-label': (slot.available ? 'Reservar ' : 'Ocupado ') + label + ' con ' + dentist.name
              }
            });
            btn.disabled = !slot.available;
            return btn;
          }))
        ]);
      }

      const card = el('article', { className: 'dentist-card' }, [
        el('div', { className: 'dentist-top' }, [
          el('img', { attrs: { src: dentist.avatar, alt: 'Ilustración de ' + dentist.name, width: '72', height: '72', loading: 'lazy' } }),
          el('div', {}, [
            el('h3', { text: dentist.name }),
            el('p', { className: 'dentist-meta', text: dentist.specialty + ' · ' + dentist.experience + ' años de experiencia' }),
            el('p', { className: 'dentist-meta', text: dentist.bio })
          ])
        ]),
        el('div', { className: 'dentist-tags' }, dentist.services.map(function (id) {
          const s = D.getService(id);
          return el('span', { className: 'tag tag--silver', text: s ? s.short : id });
        })),
        slotArea
      ]);
      card.style.animationDelay = (i * 50) + 'ms';
      grid.appendChild(card);
    });
  }

  function initAgenda() {
    renderSpecialtyFilters();
    renderDays();
    renderDentists();

    $('#specialty-filters').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-specialty]');
      if (!chip) return;
      agendaState.specialty = chip.getAttribute('data-specialty');
      $$('#specialty-filters .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      renderDentists();
    });

    $('#day-strip').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-day]');
      if (!chip) return;
      agendaState.day = chip.getAttribute('data-day');
      $$('#day-strip .day-chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      renderDentists();
    });
  }

  /* ================================================================== */
  /* Validación de formularios                                           */
  /* ================================================================== */
  const NAME_RE = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü' ]{3,60}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^9\d{8}$/;

  function setError(input, errorId, message) {
    if (input) input.setAttribute('aria-invalid', 'true');
    const box = document.getElementById(errorId);
    if (box) box.textContent = message;
  }

  function clearErrors(form) {
    $$('[aria-invalid]', form).forEach(function (n) { n.removeAttribute('aria-invalid'); });
    $$('.field-error', form).forEach(function (n) { n.textContent = ''; });
  }

  /* ================================================================== */
  /* Reserva de citas                                                    */
  /* ================================================================== */
  const bk = {
    form: null, service: null, dentist: null, date: null, times: null, summary: null,
    selectedTime: null
  };

  function fillSelect(select, options, value) {
    select.textContent = '';
    options.forEach(function (o) {
      const opt = el('option', { text: o.label, attrs: { value: o.value } });
      if (o.disabled) opt.disabled = true;
      select.appendChild(opt);
    });
    if (value && options.some(function (o) { return o.value === value && !o.disabled; })) select.value = value;
  }

  function refreshDentists(preferred) {
    const list = D.dentistsForService(bk.service.value);
    fillSelect(bk.dentist, list.map(function (d) { return { value: d.id, label: d.name + ' · ' + d.specialty }; }), preferred);
  }

  function refreshDates(preferred) {
    const dentist = D.getDentist(bk.dentist.value);
    const days = S.getNextDays(12).filter(function (key) { return dentist && S.worksOn(dentist, key); });
    const options = days.map(function (key) {
      const free = S.getSlots(dentist.id, key).filter(function (s) { return s.available; }).length;
      const label = S.formatDate(key, true);
      return { value: key, label: label.charAt(0).toUpperCase() + label.slice(1) + (free ? ' · ' + free + ' libres' : ' · sin horarios'), disabled: free === 0 };
    });
    fillSelect(bk.date, options, preferred);
    if (!preferred || bk.date.value !== preferred) {
      const firstFree = options.find(function (o) { return !o.disabled; });
      if (firstFree) bk.date.value = firstFree.value;
    }
  }

  function refreshTimes(preferred) {
    bk.times.textContent = '';
    bk.selectedTime = null;
    const slots = S.getSlots(bk.dentist.value, bk.date.value);
    if (!slots.some(function (s) { return s.available; })) {
      bk.times.appendChild(el('p', { className: 'empty-msg', text: 'No hay horarios libres este día. Elige otra fecha.' }));
    }
    slots.forEach(function (slot) {
      if (!slot.available) return;
      const btn = el('button', {
        className: 'slot', text: S.formatTime(slot.time),
        attrs: { type: 'button', role: 'radio', 'aria-checked': 'false', 'data-time': slot.time }
      });
      bk.times.appendChild(btn);
    });
    if (preferred) selectTime(preferred);
    updateSummary();
  }

  function selectTime(time) {
    const btn = bk.times.querySelector('[data-time="' + time + '"]');
    if (!btn) return;
    $$('.slot', bk.times).forEach(function (b) { b.setAttribute('aria-checked', String(b === btn)); });
    bk.selectedTime = time;
    $('#err-time').textContent = '';
    bk.times.removeAttribute('aria-invalid');
    updateSummary();
  }

  function updateSummary() {
    const service = D.getService(bk.service.value);
    const dentist = D.getDentist(bk.dentist.value);
    bk.summary.textContent = '';
    if (!service || !dentist || !bk.selectedTime) return;
    const student = $('#bk-student').checked && service.student;
    const price = student ? D.money(D.studentPrice(service)) + ' (precio estudiante)' : service.priceLabel;
    bk.summary.appendChild(el('p', { attrs: { style: 'margin:0' } }, [
      el('strong', { text: service.name }),
      document.createTextNode(' con ' + dentist.name + ', ' + S.formatDate(bk.date.value, true) + ' a las ' + S.formatTime(bk.selectedTime)),
      document.createTextNode(' · Precio referencial: ' + price)
    ]));
  }

  function openBooking(prefill) {
    const p = prefill || {};
    bk.form.reset();
    clearErrors(bk.form);
    $('#booking-form-view').hidden = false;
    $('#booking-success-view').hidden = true;

    let serviceId = p.serviceId;
    if (!serviceId && p.dentistId) {
      const d = D.getDentist(p.dentistId);
      serviceId = d ? d.services[0] : null;
    }
    fillSelect(bk.service, D.services.map(function (s) { return { value: s.id, label: s.name + ' · ' + s.priceLabel }; }), serviceId || 'evaluacion');
    refreshDentists(p.dentistId);
    refreshDates(p.date);
    refreshTimes(p.time);
    Modal.open('modal-booking');
  }

  function initBooking() {
    bk.form = $('#booking-form');
    bk.service = $('#bk-service');
    bk.dentist = $('#bk-dentist');
    bk.date = $('#bk-date');
    bk.times = $('#bk-times');
    bk.summary = $('#booking-summary');

    bk.service.addEventListener('change', function () { refreshDentists(bk.dentist.value); refreshDates(); refreshTimes(); });
    bk.dentist.addEventListener('change', function () { refreshDates(bk.date.value); refreshTimes(); });
    bk.date.addEventListener('change', function () { refreshTimes(); });
    $('#bk-student').addEventListener('change', updateSummary);

    bk.times.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-time]');
      if (btn) selectTime(btn.getAttribute('data-time'));
    });
    // Navegación con flechas dentro del grupo de horarios
    bk.times.addEventListener('keydown', function (e) {
      if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].indexOf(e.key) === -1) return;
      const items = $$('.slot', bk.times);
      const index = items.indexOf(document.activeElement);
      if (index === -1) return;
      e.preventDefault();
      const next = items[(index + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
      next.focus();
      selectTime(next.getAttribute('data-time'));
    });

    // Limpia el error de un campo al escribir
    bk.form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') {
        e.target.removeAttribute('aria-invalid');
        const errId = e.target.getAttribute('aria-describedby');
        if (errId && document.getElementById(errId)) document.getElementById(errId).textContent = '';
      }
    });

    bk.form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearErrors(bk.form);
      const name = $('#bk-name');
      const phone = $('#bk-phone');
      const email = $('#bk-email');
      const terms = $('#bk-terms');
      const phoneClean = phone.value.replace(/\s|-/g, '');
      let ok = true;

      if (!bk.selectedTime) { bk.times.setAttribute('aria-invalid', 'true'); $('#err-time').textContent = 'Elige un horario disponible.'; ok = false; }
      if (!NAME_RE.test(name.value.trim())) { setError(name, 'err-name', 'Escribe tu nombre (solo letras, mínimo 3).'); ok = false; }
      if (!PHONE_RE.test(phoneClean)) { setError(phone, 'err-phone', 'Ingresa un celular peruano de 9 dígitos que empiece con 9.'); ok = false; }
      if (!EMAIL_RE.test(email.value.trim())) { setError(email, 'err-email', 'Ingresa un correo válido, por ejemplo ana@correo.com.'); ok = false; }
      if (!terms.checked) { setError(terms, 'err-terms', 'Debes aceptar la política de privacidad.'); ok = false; }

      if (!ok) {
        const firstInvalid = bk.form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) (firstInvalid.querySelector('.slot') || firstInvalid).focus();
        toast('Revisa los campos marcados en rojo.', 'error', 'Faltan datos');
        return;
      }

      const submit = $('#booking-submit');
      setLoading(submit, true);
      await wait(1100); // Simula el envío al servidor
      try {
        const booking = D.bookings.create({
          serviceId: bk.service.value, dentistId: bk.dentist.value, date: bk.date.value, time: bk.selectedTime,
          name: name.value, email: email.value, phone: phoneClean, notes: $('#bk-notes').value, channel: 'web'
        });
        showBookingSuccess(booking);
        toast('Código ' + booking.code + '. Recuerda que es una simulación.', 'success', 'Cita de demostración registrada');
      } catch (err) {
        toast(err.message || 'No pudimos registrar la cita. Intenta de nuevo.', 'error', 'Ups');
        refreshDates(bk.date.value);
        refreshTimes();
      } finally {
        setLoading(submit, false);
      }
    });

    $('#booking-another').addEventListener('click', function () { openBooking(); });

    $('#copy-code').addEventListener('click', function () {
      const code = $('#booking-code').textContent;
      const done = function () { toast('Código ' + code + ' copiado al portapapeles.', 'success'); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(code).then(done).catch(function () { toast('Copia el código manualmente: ' + code, 'info'); });
      } else {
        toast('Copia el código manualmente: ' + code, 'info');
      }
    });
  }

  function bookingDetails(booking) {
    const service = D.getService(booking.serviceId);
    const dentist = D.getDentist(booking.dentistId);
    const rows = [
      ['Paciente', booking.name],
      ['Tratamiento', service ? service.name : booking.serviceId],
      ['Dentista', dentist ? dentist.name : booking.dentistId],
      ['Fecha', S.formatDate(booking.date, true)],
      ['Hora', S.formatTime(booking.time)],
      ['Lugar', D.business.address]
    ];
    const dl = el('dl', { className: 'detail-list' });
    rows.forEach(function (r) {
      dl.appendChild(el('dt', { text: r[0] }));
      dl.appendChild(el('dd', { text: r[1] }));
    });
    return dl;
  }

  function showBookingSuccess(booking) {
    $('#booking-code').textContent = booking.code;
    const holder = $('#booking-details');
    const dl = bookingDetails(booking);
    holder.textContent = '';
    Array.prototype.slice.call(dl.childNodes).forEach(function (n) { holder.appendChild(n); });
    $('#booking-form-view').hidden = true;
    $('#booking-success-view').hidden = false;
    $('#booking-success-title').focus();
  }

  /* ================================================================== */
  /* Mi cita (consultar estado / cancelar)                               */
  /* ================================================================== */
  function renderCita(booking) {
    const result = $('#mycita-result');
    result.textContent = '';
    if (!booking) return;
    const isActive = booking.status === 'confirmada';
    const card = el('div', { className: 'cita-card' }, [
      el('div', { className: 'cita-card-head' }, [
        el('strong', { text: booking.code }),
        el('span', {
          className: 'status-badge ' + (isActive ? 'status-badge--ok' : 'status-badge--cancel'),
          text: isActive ? 'Confirmada (demo)' : 'Cancelada'
        })
      ]),
      bookingDetails(booking)
    ]);

    if (isActive) {
      const cancelBtn = el('button', { className: 'btn btn-danger btn-sm', text: 'Cancelar esta cita', attrs: { type: 'button' } });
      let armed = false;
      cancelBtn.addEventListener('click', function () {
        if (!armed) {
          armed = true;
          cancelBtn.textContent = '¿Seguro? Toca de nuevo para cancelar';
          setTimeout(function () { if (cancelBtn.isConnected && armed) { armed = false; cancelBtn.textContent = 'Cancelar esta cita'; } }, 4000);
          return;
        }
        try {
          const updated = D.bookings.cancel(booking.code);
          renderCita(updated);
          renderRecent();
          toast('La cita ' + booking.code + ' fue cancelada (simulación).', 'success', 'Cita cancelada');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
      card.appendChild(cancelBtn);
    }
    result.appendChild(card);
  }

  function renderRecent() {
    const box = $('#mycita-recent');
    box.textContent = '';
    const list = D.bookings.all().slice(-4).reverse();
    if (!list.length) return;
    const group = el('div', { className: 'chip-group' }, list.map(function (b) {
      return el('button', { className: 'chip', text: b.code, attrs: { type: 'button', 'data-code': b.code } });
    }));
    box.appendChild(el('div', { className: 'recent-list' }, [el('p', { text: 'Citas guardadas en este navegador:' }), group]));
  }

  function lookupCita(code) {
    const input = $('#mycita-code');
    const err = $('#err-code');
    input.removeAttribute('aria-invalid');
    err.textContent = '';
    const clean = String(code).trim().toUpperCase();
    if (!/^DQD-[A-Z0-9]{4}$/.test(clean)) {
      setError(input, 'err-code', 'El código tiene el formato DQD-XXXX.');
      $('#mycita-result').textContent = '';
      return;
    }
    input.value = clean;
    const booking = D.bookings.find(clean);
    if (!booking) {
      $('#mycita-result').textContent = '';
      $('#mycita-result').appendChild(el('p', { className: 'alert alert--warning', text: 'No encontramos la cita ' + clean + ' en este navegador. Las reservas de demostración solo se guardan en el dispositivo donde se hicieron.' }));
      return;
    }
    renderCita(booking);
  }

  function openMyCita(code) {
    $('#mycita-form').reset();
    $('#mycita-result').textContent = '';
    $('#err-code').textContent = '';
    $('#mycita-code').removeAttribute('aria-invalid');
    renderRecent();
    Modal.open('modal-mycita');
    if (code) { $('#mycita-code').value = code; lookupCita(code); }
  }

  function initMyCita() {
    $('#mycita-form').addEventListener('submit', function (e) {
      e.preventDefault();
      lookupCita($('#mycita-code').value);
    });
    $('#mycita-recent').addEventListener('click', function (e) {
      const chip = e.target.closest('[data-code]');
      if (!chip) return;
      $('#mycita-code').value = chip.getAttribute('data-code');
      lookupCita(chip.getAttribute('data-code'));
    });
  }

  /* ================================================================== */
  /* Textos legales                                                      */
  /* ================================================================== */
  const LEGAL = {
    privacy: {
      title: 'Política de privacidad',
      sections: [
        ['Prototipo educativo', 'Este sitio es una demostración. No enviamos tus datos a ningún servidor: lo que escribes en los formularios se queda en tu navegador.'],
        ['Datos que se usan', 'Nombre, celular y correo solo se usan para mostrar el resumen de la reserva simulada. No pedimos datos financieros ni de salud.'],
        ['Almacenamiento local', 'Las citas de demostración se guardan en el almacenamiento local de tu navegador. Puedes borrarlas limpiando los datos del sitio.'],
        ['Tus derechos', 'En un servicio real, podrías pedir acceso, corrección o eliminación de tus datos según la Ley N.° 29733 de Protección de Datos Personales del Perú.']
      ]
    },
    terms: {
      title: 'Términos y condiciones',
      sections: [
        ['Uso del sitio', 'DoctorQDent es un negocio ficticio creado con fines educativos. Precios, dentistas y horarios son referenciales e inventados.'],
        ['Reservas', 'Las citas que se generan son simulaciones: no reservan un horario real ni generan obligación de pago.'],
        ['Asistente virtual', 'Denty responde con mensajes predefinidos. No ofrece diagnóstico ni reemplaza la consulta con un profesional de la salud.'],
        ['Planes', 'Las solicitudes de afiliación no crean contratos ni cobros. En un servicio real, las condiciones se firmarían por separado.']
      ]
    }
  };

  function openLegal(type) {
    const data = LEGAL[type] || LEGAL.privacy;
    $('#legal-title').textContent = data.title;
    const body = $('#legal-body');
    body.textContent = '';
    data.sections.forEach(function (s) {
      body.appendChild(el('h3', { text: s[0] }));
      body.appendChild(el('p', { text: s[1] }));
    });
    // Si se abre desde el formulario de reserva, volvemos a él al cerrar
    Modal.open('modal-legal');
  }

  /* ================================================================== */
  /* FAQ (acordeón)                                                      */
  /* ================================================================== */
  function initFaq() {
    const list = $('#faq-list');
    D.faqs.forEach(function (item, i) {
      const triggerId = 'faq-trigger-' + i;
      const panelId = 'faq-panel-' + i;
      const wrapper = el('div', { className: 'accordion-item reveal' }, [
        el('h3', { attrs: { style: 'margin:0' } }, [
          el('button', {
            className: 'accordion-trigger',
            attrs: { type: 'button', id: triggerId, 'aria-expanded': 'false', 'aria-controls': panelId }
          }, [el('span', { text: item.q }), el('span', { className: 'accordion-icon' }, [icon('fa-solid fa-plus')])])
        ]),
        el('div', { className: 'accordion-panel', attrs: { id: panelId, role: 'region', 'aria-labelledby': triggerId } }, [
          el('div', {}, [el('p', { text: item.a })])
        ])
      ]);
      list.appendChild(wrapper);
    });

    list.addEventListener('click', function (e) {
      const trigger = e.target.closest('.accordion-trigger');
      if (!trigger) return;
      const item = trigger.closest('.accordion-item');
      const willOpen = !item.classList.contains('is-open');
      $$('.accordion-item', list).forEach(function (other) {
        other.classList.remove('is-open');
        $('.accordion-trigger', other).setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  }

  /* ================================================================== */
  /* Footer                                                              */
  /* ================================================================== */
  function initFooter() {
    const b = D.business;
    $('#footer-address').textContent = b.address;
    $('#footer-phone').textContent = b.phone;
    $('#footer-whatsapp').textContent = b.whatsapp;
    $('#footer-email').textContent = b.email;
    const hours = $('#footer-hours');
    b.hours.forEach(function (h) {
      hours.appendChild(el('li', {}, [el('strong', { text: h.days }), el('span', { text: h.time })]));
    });
    $('#year').textContent = String(new Date().getFullYear());
  }

  /* ================================================================== */
  /* Acciones globales (data-action)                                     */
  /* ================================================================== */
  function openChat(message) {
    if (window.DentyChat) {
      if (message) window.DentyChat.openAndSend(message);
      else window.DentyChat.open();
    } else {
      toast('El asistente no está disponible en este momento.', 'error');
    }
  }

  function handleAction(action, data, trigger) {
    switch (action) {
      case 'open-booking':
        openBooking({ serviceId: data.service, dentistId: data.dentist, date: data.date, time: data.time });
        break;
      case 'pick-slot':
        openBooking({ dentistId: data.dentist, date: data.date, time: data.time });
        break;
      case 'open-mycita':
        openMyCita(data.code);
        break;
      case 'open-plan':
        openPlanModal(data.plan);
        break;
      case 'open-compare':
        document.getElementById('planes').scrollIntoView({ behavior: 'smooth' });
        setCompare(true);
        break;
      case 'open-legal':
        openLegal(data.legal);
        break;
      case 'open-chat':
        openChat();
        break;
      case 'ask-denty': {
        const s = D.getService(data.service);
        openChat(s ? 'Cuéntame sobre ' + s.short.toLowerCase() : null);
        break;
      }
      case 'scroll': {
        const target = document.querySelector(data.target);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
        break;
      }
      case 'social':
        toast('Las redes de ' + (data.network || 'DoctorQDent') + ' son ficticias en este prototipo.', 'info', 'Enlace de demostración');
        break;
      default:
        console.warn('[DoctorQDent] Acción desconocida:', action, trigger);
    }
  }

  function initActions() {
    document.addEventListener('click', function (e) {
      const trigger = e.target.closest('[data-action]');
      if (!trigger || trigger.closest('#chatbot')) return;
      e.preventDefault();
      safe('acción ' + trigger.getAttribute('data-action'), function () {
        handleAction(trigger.getAttribute('data-action'), trigger.dataset, trigger);
      });
    });

    // Acciones que llegan desde el chatbot (botones dentro de sus respuestas)
    document.addEventListener('dqd:action', function (e) {
      const detail = e.detail || {};
      safe('acción del chat', function () { handleAction(detail.type, detail.payload || {}); });
    });

    // Cuando cambia una reserva (web o chat) se refrescan agenda y hero
    document.addEventListener('dqd:booking-changed', function () {
      safe('refresco de agenda', function () { renderDentists(); updateHeroSlot(); });
    });
  }

  /* ================================================================== */
  /* Animación de aparición                                              */
  /* ================================================================== */
  function initReveal() {
    const items = $$('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (n) { n.classList.add('is-visible'); });
      return;
    }
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (n) { observer.observe(n); });
  }

  /* ================================================================== */
  /* Inicio                                                              */
  /* ================================================================== */
  safe('navegación', initNav);
  safe('servicios', initServices);
  safe('planes', initPlans);
  safe('formulario de plan', initPlanForm);
  safe('agenda', initAgenda);
  safe('reservas', initBooking);
  safe('mi cita', initMyCita);
  safe('preguntas frecuentes', initFaq);
  safe('pie de página', initFooter);
  safe('acciones', initActions);
  safe('hero', updateHeroSlot);
  safe('animaciones', initReveal);

  // Recalcula horarios cada minuto (los de hoy van venciendo)
  setInterval(function () { safe('actualización de horarios', function () { renderDentists(); updateHeroSlot(); }); }, 60000);

  window.addEventListener('error', function (e) {
    console.error('[DoctorQDent] Error no controlado:', e.message);
  });

  window.DQDUI = Object.freeze({ toast: toast, openBooking: openBooking, openMyCita: openMyCita });
})();
