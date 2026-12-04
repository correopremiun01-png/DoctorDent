/**
 * data.js
 * Datos ficticios del negocio y utilidades compartidas (agenda y reservas).
 * Lo usan main.js (interfaz general) y assistant-service.js (motor del chatbot),
 * así ambos muestran exactamente la misma información.
 *
 * IMPORTANTE: todo es información de demostración. No se ejecutan reservas,
 * pagos ni operaciones reales. Las "citas" se guardan solo en este navegador.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Información general del negocio                                     */
  /* ------------------------------------------------------------------ */
  const business = {
    name: 'DoctorQDent',
    city: 'Lima, Perú',
    years: 20,
    address: 'Av. La Marina 2450, San Miguel, Lima (dirección ficticia)',
    phone: '(01) 555-0199',
    whatsapp: '+51 900 000 123',
    email: 'hola@doctorqdent.example',
    hours: [
      { days: 'Lunes a viernes', time: '9:00 a. m. – 8:00 p. m.' },
      { days: 'Sábados', time: '9:00 a. m. – 1:00 p. m.' },
      { days: 'Domingos y feriados', time: 'Solo urgencias por WhatsApp' }
    ],
    studentDiscount: 15 // % de descuento con carné universitario vigente
  };

  /* ------------------------------------------------------------------ */
  /* Servicios                                                           */
  /* ------------------------------------------------------------------ */
  const categories = [
    { id: 'todos', label: 'Todos' },
    { id: 'preventiva', label: 'Prevención' },
    { id: 'estetica', label: 'Estética' },
    { id: 'ortodoncia', label: 'Ortodoncia' },
    { id: 'restauradora', label: 'Restauración' },
    { id: 'cirugia', label: 'Cirugía' },
    { id: 'urgencias', label: 'Urgencias' }
  ];

  const services = [
    {
      id: 'evaluacion', category: 'preventiva', icon: 'fa-solid fa-stethoscope',
      name: 'Evaluación + radiografía', short: 'Evaluación',
      description: 'Tu punto de partida: revisamos boca, encías y mordida con radiografía digital.',
      features: ['Diagnóstico completo en 30 min', 'Radiografía panorámica digital', 'Plan de tratamiento por escrito'],
      benefit: 'Sabes qué necesitas y cuánto cuesta antes de empezar.',
      price: 50, priceLabel: 'S/ 50', unit: 'por consulta', duration: '30 min', student: true,
      keywords: ['evaluacion', 'chequeo', 'revision', 'radiografia', 'consulta', 'diagnostico', 'control']
    },
    {
      id: 'limpieza', category: 'preventiva', icon: 'fa-solid fa-tooth',
      name: 'Limpieza dental profunda', short: 'Limpieza',
      description: 'Eliminamos sarro y placa con ultrasonido y dejamos tus dientes pulidos y protegidos.',
      features: ['Destartraje con ultrasonido', 'Pulido y fluorización', 'Revisión general incluida'],
      benefit: 'Encías sanas, aliento fresco y menos riesgo de caries.',
      price: 90, priceLabel: 'S/ 90', unit: 'por sesión', duration: '45 min', student: true,
      keywords: ['limpieza', 'sarro', 'profilaxis', 'destartraje', 'placa', 'mal aliento']
    },
    {
      id: 'blanqueamiento', category: 'estetica', icon: 'fa-solid fa-wand-magic-sparkles',
      name: 'Blanqueamiento LED', short: 'Blanqueamiento',
      description: 'Una sonrisa más luminosa en una sola sesión, con gel que cuida la sensibilidad.',
      features: ['Hasta varios tonos más claro', 'Gel desensibilizante incluido', 'Kit de mantenimiento para casa'],
      benefit: 'Resultados visibles el mismo día, ideal antes de tu graduación.',
      price: 390, priceLabel: 'S/ 390', unit: 'tratamiento', duration: '60 min', student: true,
      keywords: ['blanqueamiento', 'blanquear', 'blancos', 'manchas', 'amarillo', 'amarillos', 'aclarar']
    },
    {
      id: 'resinas', category: 'restauradora', icon: 'fa-solid fa-shield-heart',
      name: 'Curaciones con resina', short: 'Curación',
      description: 'Tratamos caries con resina del color de tu diente: nadie notará la diferencia.',
      features: ['Resina estética de alta duración', 'Anestesia local indolora', 'Listo en una cita'],
      benefit: 'Detienes la caries a tiempo y evitas tratamientos más costosos.',
      price: 100, priceLabel: 'Desde S/ 100', unit: 'por pieza', duration: '40 min', student: true,
      keywords: ['caries', 'curacion', 'resina', 'calza', 'hueco', 'empaste', 'restauracion']
    },
    {
      id: 'brackets', category: 'ortodoncia', icon: 'fa-solid fa-teeth',
      name: 'Ortodoncia con brackets', short: 'Brackets',
      description: 'Alineamos tus dientes con brackets metálicos o estéticos y controles mensuales.',
      features: ['Metálicos o cerámicos', 'Controles mensuales incluidos', 'Cuota inicial desde S/ 600'],
      benefit: 'Mordida correcta y sonrisa alineada con un pago mensual que cabe en tu presupuesto.',
      price: 190, priceLabel: 'Desde S/ 190', unit: 'al mes', duration: 'Controles de 30 min', student: false,
      keywords: ['brackets', 'bracket', 'frenillos', 'ortodoncia', 'chuecos', 'torcidos', 'apinados', 'aparatos']
    },
    {
      id: 'alineadores', category: 'ortodoncia', icon: 'fa-solid fa-teeth-open',
      name: 'Alineadores invisibles', short: 'Alineadores',
      description: 'Ortodoncia casi invisible y removible, diseñada en 3D para tu sonrisa.',
      features: ['Simulación 3D del resultado', 'Removibles para comer', 'Hasta 12 cuotas sin intereses'],
      benefit: 'Corriges tu sonrisa sin que se note en clases, fotos o entrevistas.',
      price: 5200, priceLabel: 'Desde S/ 5,200', unit: 'tratamiento completo', duration: 'Controles de 20 min', student: false,
      keywords: ['alineadores', 'alineador', 'invisible', 'invisibles', 'transparentes', 'invisalign']
    },
    {
      id: 'endodoncia', category: 'restauradora', icon: 'fa-solid fa-syringe',
      name: 'Endodoncia', short: 'Endodoncia',
      description: 'Tratamiento de conducto para salvar un diente con el nervio dañado, sin dolor.',
      features: ['Localizador apical digital', 'Hasta 2 sesiones', 'Control posterior incluido'],
      benefit: 'Conservas tu diente natural y eliminas el dolor.',
      price: 420, priceLabel: 'Desde S/ 420', unit: 'por pieza', duration: '60–90 min', student: true,
      keywords: ['endodoncia', 'conducto', 'nervio', 'matar el nervio']
    },
    {
      id: 'juicio', category: 'cirugia', icon: 'fa-solid fa-user-doctor',
      name: 'Extracción de muelas del juicio', short: 'Muelas del juicio',
      description: 'Cirugía ambulatoria con anestesia local y seguimiento cercano.',
      features: ['Evaluación con radiografía previa', 'Técnica mínimamente invasiva', 'Control a los 7 días'],
      benefit: 'Evitas dolor, inflamación y que tus dientes se muevan.',
      price: 280, priceLabel: 'Desde S/ 280', unit: 'por pieza', duration: '45–60 min', student: true,
      keywords: ['juicio', 'cordal', 'cordales', 'extraccion', 'sacar', 'muela del juicio', 'muelas del juicio']
    },
    {
      id: 'urgencias', category: 'urgencias', icon: 'fa-solid fa-truck-medical',
      name: 'Atención de urgencias', short: 'Urgencia',
      description: '¿Dolor fuerte, diente roto o inflamación? Te atendemos el mismo día.',
      features: ['Atención el mismo día', 'Alivio del dolor inmediato', 'Plan de tratamiento posterior'],
      benefit: 'No esperas días con dolor: te damos solución rápida.',
      price: 70, priceLabel: 'S/ 70', unit: 'consulta de urgencia', duration: '30 min', student: false,
      keywords: ['urgencia', 'emergencia', 'dolor', 'duele', 'roto', 'rota', 'hinchado', 'inflamado', 'sangra']
    }
  ];

  /* ------------------------------------------------------------------ */
  /* Planes                                                              */
  /* ------------------------------------------------------------------ */
  const plans = [
    {
      id: 'basico', name: 'Sonrisa Básica', monthly: 29, featured: false,
      tagline: 'Lo esencial para mantener tu sonrisa sana.',
      perks: ['2 limpiezas al año', '1 evaluación con radiografía', '10 % de descuento en tratamientos', 'Urgencias al 50 %']
    },
    {
      id: 'universitario', name: 'Universitario Plus', monthly: 49, featured: true,
      tagline: 'El favorito de los estudiantes: todo cubierto y agenda prioritaria.',
      perks: ['2 limpiezas con fluorización', 'Evaluaciones ilimitadas', 'Blanqueamiento al 50 % (1 al año)', '20 % de descuento en tratamientos', 'Urgencias sin costo de consulta', 'Agenda prioritaria']
    },
    {
      id: 'ortodoncia', name: 'Ortodoncia Pro', monthly: 189, featured: false,
      tagline: 'Para quienes usan brackets o alineadores.',
      perks: ['Controles de ortodoncia incluidos', '2 limpiezas al año', 'Kit de higiene de ortodoncia', '25 % de descuento en tratamientos', 'Reposición de bracket sin costo (1 vez al año)']
    }
  ];

  const planComparison = [
    { label: 'Limpiezas al año', values: ['2', '2 + flúor', '2'] },
    { label: 'Evaluaciones', values: ['1', 'Ilimitadas', '2'] },
    { label: 'Descuento en tratamientos', values: ['10 %', '20 %', '25 %'] },
    { label: 'Urgencias', values: ['50 % dscto.', 'Sin costo de consulta', '50 % dscto.'] },
    { label: 'Blanqueamiento', values: [false, '50 % dscto.', false] },
    { label: 'Controles de ortodoncia', values: [false, false, true] },
    { label: 'Agenda prioritaria', values: [false, true, true] }
  ];

  /* ------------------------------------------------------------------ */
  /* Dentistas (ficticios)                                               */
  /* ------------------------------------------------------------------ */
  const dentists = [
    {
      id: 'paredes', name: 'Dra. Lucía Paredes', specialty: 'Ortodoncia', specialtyId: 'ortodoncia',
      avatar: './assets/images/dentista-paredes.svg', experience: 12,
      bio: 'Especialista en brackets y alineadores invisibles.',
      days: [1, 3, 5], shift: 'tarde', services: ['brackets', 'alineadores', 'evaluacion'],
      keywords: ['paredes', 'lucia']
    },
    {
      id: 'quispe', name: 'Dr. Martín Quispe', specialty: 'Odontología general', specialtyId: 'general',
      avatar: './assets/images/dentista-quispe.svg', experience: 20,
      bio: 'Fundador del consultorio. Prevención y curaciones.',
      days: [1, 2, 3, 4, 5, 6], shift: 'manana', services: ['evaluacion', 'limpieza', 'resinas', 'urgencias'],
      keywords: ['quispe', 'martin']
    },
    {
      id: 'rojas', name: 'Dra. Camila Rojas', specialty: 'Estética dental', specialtyId: 'estetica',
      avatar: './assets/images/dentista-rojas.svg', experience: 8,
      bio: 'Blanqueamientos y diseño de sonrisa.',
      days: [2, 4, 6], shift: 'manana', services: ['blanqueamiento', 'resinas', 'limpieza', 'evaluacion'],
      keywords: ['rojas', 'camila']
    },
    {
      id: 'salazar', name: 'Dr. Andrés Salazar', specialty: 'Endodoncia y cirugía', specialtyId: 'endodoncia',
      avatar: './assets/images/dentista-salazar.svg', experience: 15,
      bio: 'Tratamientos de conducto, extracciones y urgencias.',
      days: [2, 3, 5], shift: 'tarde', services: ['endodoncia', 'juicio', 'urgencias', 'evaluacion'],
      keywords: ['salazar', 'andres']
    }
  ];

  const specialties = [
    { id: 'todas', label: 'Todas' },
    { id: 'general', label: 'General' },
    { id: 'ortodoncia', label: 'Ortodoncia' },
    { id: 'estetica', label: 'Estética' },
    { id: 'endodoncia', label: 'Endodoncia y cirugía' }
  ];

  /* ------------------------------------------------------------------ */
  /* Preguntas frecuentes (las usa la página y el chatbot)               */
  /* ------------------------------------------------------------------ */
  const faqs = [
    { q: '¿Cómo agendo una cita?', a: 'Pulsa «Agendar cita», elige el tratamiento, el dentista, el día y la hora disponible. También puedes pedírselo a Denty en el chat. En este prototipo la reserva es de demostración y solo se guarda en tu navegador.' },
    { q: '¿Tienen descuento para estudiantes?', a: 'Sí. Con tu carné universitario vigente tienes 15 % de descuento en los servicios marcados como «Precio estudiante». Además, el plan Universitario Plus está pensado para ti.' },
    { q: '¿Qué medios de pago aceptan?', a: 'Efectivo, tarjetas de débito y crédito, Yape y Plin. Los tratamientos largos, como ortodoncia, se pueden pagar en cuotas mensuales.' },
    { q: '¿Puedo cancelar o cambiar mi cita?', a: 'Claro. Entra a «Mi cita», escribe tu código (por ejemplo DQD-A1B2) y cancélala. Te pedimos hacerlo con al menos 24 horas de anticipación para liberar el horario.' },
    { q: '¿La primera consulta duele?', a: 'No. La evaluación es una revisión visual con radiografía digital. Si te pones nervioso, cuéntanoslo: vamos a tu ritmo y te explicamos cada paso.' },
    { q: '¿Atienden urgencias?', a: 'Sí. De lunes a sábado te atendemos el mismo día según disponibilidad. Domingos y feriados coordinamos por WhatsApp.' },
    { q: '¿Cuánto dura un tratamiento con brackets?', a: 'Depende de cada caso, pero suele estar entre 12 y 24 meses. En la evaluación te damos un estimado personalizado y el presupuesto completo.' }
  ];

  /* ------------------------------------------------------------------ */
  /* Utilidades de fechas                                                */
  /* ------------------------------------------------------------------ */
  const MORNING = ['09:00', '10:00', '11:00', '12:00', '13:00'];
  const AFTERNOON = ['14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];

  function pad(n) { return String(n).padStart(2, '0'); }

  function toKey(date) {
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function parseKey(key) {
    const parts = String(key).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatDate(key, long) {
    const date = parseKey(key);
    const opts = long
      ? { weekday: 'long', day: 'numeric', month: 'long' }
      : { weekday: 'short', day: 'numeric', month: 'short' };
    return date.toLocaleDateString('es-PE', opts).replace(/\./g, '');
  }

  function formatTime(time) {
    const [h, m] = time.split(':').map(Number);
    const suffix = h >= 12 ? 'p. m.' : 'a. m.';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + pad(m) + ' ' + suffix;
  }

  /** Próximos días hábiles (lunes a sábado) a partir de hoy. */
  function getNextDays(count) {
    const days = [];
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    while (days.length < count) {
      if (cursor.getDay() !== 0) days.push(toKey(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return days;
  }

  /** Hash simple y determinista para simular horarios ya ocupados. */
  function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = (h << 5) - h + str.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  /* ------------------------------------------------------------------ */
  /* Reservas de demostración (localStorage con respaldo en memoria)     */
  /* ------------------------------------------------------------------ */
  const STORAGE_KEY = 'doctorqdent_citas_demo';
  let memoryStore = [];

  function readBookings() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : memoryStore;
    } catch (err) {
      return memoryStore;
    }
  }

  function writeBookings(list) {
    memoryStore = list;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      /* Navegación privada o almacenamiento bloqueado: se usa memoria. */
    }
  }

  function notify(type, booking) {
    document.dispatchEvent(new CustomEvent('dqd:booking-changed', { detail: { type: type, booking: booking } }));
  }

  function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;
    do {
      code = 'DQD-';
      for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    } while (readBookings().some(function (b) { return b.code === code; }));
    return code;
  }

  const bookings = {
    all: function () { return readBookings().slice(); },

    isTaken: function (dentistId, dateKey, time) {
      return readBookings().some(function (b) {
        return b.status === 'confirmada' && b.dentistId === dentistId && b.date === dateKey && b.time === time;
      });
    },

    create: function (data) {
      const service = getService(data.serviceId);
      const dentist = getDentist(data.dentistId);
      if (!service || !dentist) throw new Error('Faltan datos del servicio o del dentista.');
      if (!data.name || String(data.name).trim().length < 3) throw new Error('Necesitamos un nombre válido.');
      const slot = getSlots(dentist.id, data.date).find(function (s) { return s.time === data.time; });
      if (!slot || !slot.available) throw new Error('Ese horario acaba de ocuparse. Elige otro, por favor.');

      const booking = {
        code: generateCode(),
        serviceId: service.id,
        dentistId: dentist.id,
        date: data.date,
        time: data.time,
        name: String(data.name).trim(),
        email: data.email ? String(data.email).trim() : '',
        phone: data.phone ? String(data.phone).trim() : '',
        notes: data.notes ? String(data.notes).trim().slice(0, 300) : '',
        channel: data.channel || 'web',
        status: 'confirmada',
        createdAt: new Date().toISOString()
      };
      const list = readBookings();
      list.push(booking);
      writeBookings(list);
      notify('created', booking);
      return booking;
    },

    find: function (code) {
      const clean = String(code || '').trim().toUpperCase();
      return readBookings().find(function (b) { return b.code === clean; }) || null;
    },

    cancel: function (code) {
      const list = readBookings();
      const booking = list.find(function (b) { return b.code === String(code).trim().toUpperCase(); });
      if (!booking) throw new Error('No encontramos esa cita.');
      if (booking.status === 'cancelada') throw new Error('Esta cita ya estaba cancelada.');
      booking.status = 'cancelada';
      writeBookings(list);
      notify('cancelled', booking);
      return booking;
    }
  };

  /* ------------------------------------------------------------------ */
  /* Agenda                                                              */
  /* ------------------------------------------------------------------ */
  function worksOn(dentist, dateKey) {
    const weekday = parseKey(dateKey).getDay();
    if (!dentist.days.includes(weekday)) return false;
    if (weekday === 6 && dentist.shift === 'tarde') return false;
    return true;
  }

  /** Devuelve los horarios de un dentista para un día, marcando cuáles están libres. */
  function getSlots(dentistId, dateKey) {
    const dentist = getDentist(dentistId);
    if (!dentist || !worksOn(dentist, dateKey)) return [];
    const weekday = parseKey(dateKey).getDay();
    let times = dentist.shift === 'manana' ? MORNING : AFTERNOON;
    if (weekday === 6) times = MORNING.filter(function (t) { return t <= '12:00'; });

    const now = new Date();
    const isToday = dateKey === toKey(now);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    return times.map(function (time) {
      const parts = time.split(':').map(Number);
      let available = hash(dentistId + dateKey + time) % 10 >= 3; // ~30 % ocupado
      if (isToday && parts[0] * 60 + parts[1] <= nowMinutes + 60) available = false;
      if (bookings.isTaken(dentistId, dateKey, time)) available = false;
      return { time: time, available: available };
    });
  }

  function getAvailableDays(dentistId, count) {
    const dentist = getDentist(dentistId);
    if (!dentist) return [];
    return getNextDays(21).filter(function (key) {
      return getSlots(dentistId, key).some(function (s) { return s.available; });
    }).slice(0, count || 5);
  }

  /** Primer horario libre entre los dentistas indicados (o todos). */
  function getNextAvailable(dentistIds) {
    const ids = dentistIds && dentistIds.length ? dentistIds : dentists.map(function (d) { return d.id; });
    const days = getNextDays(14);
    for (let i = 0; i < days.length; i++) {
      let best = null;
      ids.forEach(function (id) {
        const slot = getSlots(id, days[i]).find(function (s) { return s.available; });
        if (slot && (!best || slot.time < best.time)) best = { dentistId: id, date: days[i], time: slot.time };
      });
      if (best) return best;
    }
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* Búsquedas                                                           */
  /* ------------------------------------------------------------------ */
  function getService(id) { return services.find(function (s) { return s.id === id; }) || null; }
  function getDentist(id) { return dentists.find(function (d) { return d.id === id; }) || null; }
  function getPlan(id) { return plans.find(function (p) { return p.id === id; }) || null; }
  function dentistsForService(serviceId) {
    return dentists.filter(function (d) { return d.services.includes(serviceId); });
  }
  function studentPrice(service) {
    return Math.round(service.price * (1 - business.studentDiscount / 100));
  }
  function money(n) {
    return 'S/ ' + Number(n).toLocaleString('es-PE');
  }

  window.DQD = Object.freeze({
    business: business,
    categories: categories,
    services: services,
    plans: plans,
    planComparison: planComparison,
    dentists: dentists,
    specialties: specialties,
    faqs: faqs,
    getService: getService,
    getDentist: getDentist,
    getPlan: getPlan,
    dentistsForService: dentistsForService,
    studentPrice: studentPrice,
    money: money,
    schedule: {
      toKey: toKey,
      formatDate: formatDate,
      formatTime: formatTime,
      getNextDays: getNextDays,
      getSlots: getSlots,
      worksOn: worksOn,
      getAvailableDays: getAvailableDays,
      getNextAvailable: getNextAvailable
    },
    bookings: bookings
  });
})();
