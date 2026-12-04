/**
 * assistant-service.js
 * Capa de servicio del asistente virtual Denty.
 *
 * Responsabilidades:
 *   1. Configuración del asistente (ASSISTANT_CONFIG).
 *   2. Punto único de entrada: getAssistantResponse(message, history).
 *   3. Motor de respuestas simuladas (mock) basado en palabras clave.
 *   4. Esqueleto de la futura comunicación con un backend (requestBackend).
 *
 * La interfaz (chatbot.js) solo llama a getAssistantResponse(). Para conectar
 * un LLM en el futuro basta con cambiar ASSISTANT_CONFIG.mode a 'api' y
 * definir ASSISTANT_CONFIG.apiUrl: no hay que tocar el diseño ni el chat.
 *
 * NUNCA pongas claves de API en este archivo: se descarga en el navegador.
 */
(function () {
  'use strict';

  /* ================================================================== */
  /* 1. Configuración del asistente                                      */
  /* ================================================================== */
  const ASSISTANT_CONFIG = {
    name: 'Denty',
    role: 'Asistente virtual de DoctorQDent, especializado en sus servicios, planes, precios y agenda de citas.',
    personality: 'Amable y juguetón',
    tone: 'Casual y amistoso',
    goal: 'Informar sobre tipos de atención, planes, precios y servicios, y ayudar a agendar una cita.',
    mode: 'mock',          // 'mock' = respuestas simuladas | 'api' = backend con LLM
    apiUrl: '',            // Ej.: 'https://tu-backend.example.com/api/chat' (sin claves aquí)
    requestTimeoutMs: 20000,
    minDelayMs: 800,
    maxDelayMs: 1500
  };

  const D = window.DQD;
  const S = D ? D.schedule : null;

  /* ================================================================== */
  /* 2. Punto de entrada                                                 */
  /* ================================================================== */

  /**
   * Obtiene la respuesta del asistente.
   * @param {string} message  Mensaje actual del usuario.
   * @param {Array<{role:'user'|'assistant', content:string}>} history  Historial previo (sin el mensaje actual).
   * @returns {Promise<{content:string, suggestions?:string[], actions?:Array<{label:string,type:string,payload?:object}>}>}
   */
  async function getAssistantResponse(message, history) {
    if (typeof message !== 'string' || !message.trim()) {
      throw new Error('El mensaje está vacío.');
    }
    const safeHistory = Array.isArray(history) ? history : [];

    if (ASSISTANT_CONFIG.mode === 'api') {
      return requestBackend(message, safeHistory);
    }

    await wait(randomBetween(ASSISTANT_CONFIG.minDelayMs, ASSISTANT_CONFIG.maxDelayMs));
    if (!D) throw new Error('No se cargaron los datos del negocio.');
    return mockEngine(message.trim(), safeHistory);
  }

  /* ================================================================== */
  /* 3. Comunicación futura con el backend (no se usa en modo mock)      */
  /* ================================================================== */
  /**
   * Arquitectura prevista:
   *   Usuario → Interfaz web → API Backend → LLM / agente → API Backend → Interfaz web
   * El backend guarda la API key del proveedor y devuelve { reply, suggestions? }.
   */
  async function requestBackend(message, history) {
    if (!ASSISTANT_CONFIG.apiUrl) throw new Error('No se configuró la URL del backend (ASSISTANT_CONFIG.apiUrl).');
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, ASSISTANT_CONFIG.requestTimeoutMs);
    try {
      const response = await fetch(ASSISTANT_CONFIG.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.concat([{ role: 'user', content: message }])
        }),
        signal: controller.signal
      });
      if (!response.ok) throw new Error('El servidor respondió con el estado ' + response.status + '.');
      const data = await response.json();
      const content = typeof data.reply === 'string' ? data.reply : (typeof data.content === 'string' ? data.content : '');
      if (!content) throw new Error('La respuesta del servidor llegó vacía.');
      return {
        content: content,
        suggestions: Array.isArray(data.suggestions) ? data.suggestions.slice(0, 5) : [],
        actions: []
      };
    } catch (err) {
      if (err.name === 'AbortError') throw new Error('El asistente tardó demasiado en responder.');
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /* ================================================================== */
  /* 4. Motor de respuestas simuladas                                    */
  /* ================================================================== */
  const session = { flow: null, step: null, data: {} };

  function resetSession() {
    session.flow = null;
    session.step = null;
    session.data = {};
  }

  const STARTERS = [
    '¿Qué servicios ofrecen?',
    '¿Cuánto cuestan los planes?',
    'Quiero agendar una cita',
    '¿Tienen descuento para estudiantes?',
    'Necesito una recomendación'
  ];

  function getWelcome() {
    return {
      content: '¡Hola! Soy Denty 🦷✨, el asistente de DoctorQDent.\nTe cuento sobre tratamientos, precios y planes, y te ayudo a separar tu cita en un toque.\n(Estoy en modo demo: mis respuestas son predefinidas).',
      suggestions: STARTERS.slice()
    };
  }

  /* ---------- utilidades ---------- */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function randomBetween(min, max) { return Math.floor(min + Math.random() * (max - min + 1)); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function normalize(text) {
    return String(text).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[¿?¡!.,;:()"]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  function hasAny(text, words) {
    return words.some(function (w) { return text.indexOf(w) !== -1; });
  }

  function reply(content, suggestions, actions) {
    return { content: content, suggestions: suggestions || [], actions: actions || [] };
  }

  function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function findService(text) {
    let best = null;
    let bestScore = 0;
    D.services.forEach(function (s) {
      let score = 0;
      s.keywords.forEach(function (k) { if (text.indexOf(k) !== -1) score += k.length; });
      if (text.indexOf(normalize(s.short)) !== -1) score += 3;
      if (score > bestScore) { bestScore = score; best = s; }
    });
    return best;
  }

  function findDentist(text) {
    return D.dentists.find(function (d) {
      return d.keywords.some(function (k) { return text.indexOf(k) !== -1; });
    }) || null;
  }

  function priceLine(s) {
    let line = '• ' + s.name + ': ' + s.priceLabel + ' ' + s.unit;
    if (s.student) line += ' (estudiante: ' + D.money(D.studentPrice(s)) + ')';
    return line;
  }

  const DEMO_NOTE = 'Recuerda: es una reserva de demostración, no se agenda una cita real.';

  /* ---------- intenciones generales ---------- */
  const INTENTS = [
    {
      id: 'saludo', words: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'hey', 'holi', 'que tal', 'saludos'],
      handle: function () {
        return reply(pick([
          '¡Holaaa! 👋 Qué bueno verte por aquí. ¿En qué te ayudo hoy?',
          '¡Hola, hola! 😁 Soy Denty. ¿Buscas info de algún tratamiento o quieres separar una cita?'
        ]), STARTERS.slice(0, 4));
      }
    },
    {
      id: 'gracias', words: ['gracias', 'genial', 'perfecto', 'excelente', 'chevere', 'bacan', 'buenazo'],
      handle: function () {
        return reply(pick(['¡De nada! 🦷💙 Tu sonrisa me hace feliz.', '¡Para eso estoy! ✨ ¿Algo más en lo que te ayude?']),
          ['Quiero agendar una cita', '¿Cuál es el horario?', 'No, eso es todo']);
      }
    },
    {
      id: 'despedida', words: ['chau', 'adios', 'hasta luego', 'nos vemos', 'bye', 'eso es todo', 'nada mas'],
      handle: function () {
        return reply('¡Nos vemos! 👋 Cepíllate antes de dormir, ¿ok? 😉 Si me necesitas, aquí estaré.', ['Quiero agendar una cita']);
      }
    },
    {
      id: 'mi_cita', words: ['mi cita', 'mi reserva', 'estado de mi', 'codigo', 'cancelar mi cita', 'ver mi cita', 'consultar cita'],
      handle: function () {
        const last = D.bookings.all().filter(function (b) { return b.status === 'confirmada'; }).pop();
        if (last) {
          return reply('Tu última cita guardada en este navegador es la ' + last.code + '. Escríbeme el código y te digo su estado, o ábrela directamente. 🔎',
            [last.code], [{ label: 'Abrir «Mi cita»', type: 'open-mycita', payload: { code: last.code } }]);
        }
        return reply('¡Claro! Escríbeme tu código (se ve así: DQD-A1B2) y te digo cómo va tu cita. 🔎',
          [], [{ label: 'Abrir «Mi cita»', type: 'open-mycita', payload: {} }]);
      }
    },
    {
      id: 'agendar', words: ['agendar', 'agenda', 'reservar', 'reserva', 'separar', 'cita', 'turno', 'sacar una hora', 'atenderme'],
      handle: function (text) { return startBooking(findService(text), findDentist(text)); }
    },
    {
      id: 'recomendacion', words: ['recomienda', 'recomendacion', 'que me conviene', 'no se que', 'ayudame a elegir', 'cual me sirve', 'que necesito', 'aconsejas'],
      handle: function () { return startRecommendation(); }
    },
    {
      id: 'promos', words: ['promo', 'descuento', 'oferta', 'estudiante', 'universitari', 'carne', 'cupon', 'barato', 'economico'],
      handle: function () {
        return reply('¡Buenas noticias para estudiantes! 🎓\n• 15 % de descuento con carné universitario vigente en evaluación, limpieza, blanqueamiento, curaciones, endodoncia y muelas del juicio.\n• Evaluación + radiografía: ' + D.money(D.studentPrice(D.getService('evaluacion'))) + ' con carné (precio normal S/ 50).\n• Plan Universitario Plus a S/ 49/mes con evaluaciones ilimitadas y 20 % en tratamientos.\n¿Te separo una evaluación?',
          ['Agendar evaluación', '¿Qué incluye Universitario Plus?', '¿Cuánto cuesta la limpieza?']);
      }
    },
    {
      id: 'planes', words: ['plan', 'planes', 'membresia', 'mensualidad', 'suscrip', 'afiliar', 'universitario plus', 'sonrisa basica', 'ortodoncia pro'],
      handle: function (text) {
        const plan = D.plans.find(function (p) { return text.indexOf(normalize(p.name)) !== -1; });
        if (plan) {
          return reply('El plan ' + plan.name + ' cuesta ' + D.money(plan.monthly) + ' al mes (o pagas 10 meses y te llevas 12 si eliges anual).\nIncluye:\n• ' + plan.perks.join('\n• ') + '\n' + plan.tagline,
            ['Comparar planes', 'Quiero agendar una cita'],
            [{ label: 'Elegir ' + plan.name, type: 'open-plan', payload: { plan: plan.id } }]);
        }
        const lines = D.plans.map(function (p) { return '• ' + p.name + ': ' + D.money(p.monthly) + '/mes. ' + p.tagline; });
        return reply('Tenemos 3 planes sin permanencia mínima 💙\n' + lines.join('\n') + '\nSi pagas anual, ¡2 meses gratis! ¿Cuál te llama más la atención?',
          ['¿Qué incluye Universitario Plus?', 'Necesito una recomendación'],
          [{ label: 'Comparar planes', type: 'open-compare', payload: {} }]);
      }
    },
    {
      id: 'comparar', words: ['comparar', 'diferencia', 'cual es mejor', 'versus', ' vs '],
      handle: function () {
        return reply('¡Te abro la tabla comparativa! 📊 En resumen: Sonrisa Básica es para prevención, Universitario Plus es el más completo para estudiantes y Ortodoncia Pro es para quienes usan brackets o alineadores.',
          ['¿Qué incluye Universitario Plus?'], [{ label: 'Ver comparación', type: 'open-compare', payload: {} }]);
      }
    },
    {
      id: 'precios', words: ['precio', 'precios', 'cuesta', 'cuestan', 'costo', 'cuanto', 'tarifa', 'caro', 'cobran', 'lista'],
      handle: function () {
        return reply('Aquí va la lista de precios 💸\n' + D.services.map(priceLine).join('\n') + '\nTodos los precios son referenciales de este prototipo.',
          ['¿Tienen descuento para estudiantes?', '¿Aceptan pagos en cuotas?', 'Quiero agendar una cita']);
      }
    },
    {
      id: 'servicios', words: ['servicio', 'servicios', 'tratamiento', 'tratamientos', 'atenciones', 'que hacen', 'que ofrecen', 'tipos de atencion', 'especialidades'],
      handle: function () {
        return reply('¡Hacemos de todo para tu sonrisa! 😁\n🛡️ Prevención: evaluación con radiografía y limpieza profunda.\n✨ Estética: blanqueamiento LED.\n🦷 Ortodoncia: brackets y alineadores invisibles.\n🔧 Restauración: curaciones con resina y endodoncia.\n🏥 Cirugía y urgencias: muelas del juicio y atención el mismo día.\n¿Sobre cuál quieres saber más?',
          ['Blanqueamiento', 'Brackets', 'Limpieza', 'Urgencias', '¿Cuánto cuestan?'],
          [{ label: 'Ver todos los servicios', type: 'scroll', payload: { target: '#servicios' } }]);
      }
    },
    {
      id: 'dentistas', words: ['dentista', 'dentistas', 'doctor', 'doctora', 'especialista', 'quien atiende', 'odontolog', 'equipo'],
      handle: function () {
        const lines = D.dentists.map(function (d) { return '• ' + d.name + ': ' + d.specialty + ' (' + d.experience + ' años). ' + d.bio; });
        return reply('Te presento al equipo 👩‍⚕️👨‍⚕️\n' + lines.join('\n') + '\n¿Quieres ver sus horarios libres?',
          ['Agendar con la Dra. Paredes', 'Agendar con el Dr. Quispe'],
          [{ label: 'Ver agenda', type: 'scroll', payload: { target: '#agenda' } }]);
      }
    },
    {
      id: 'horario', words: ['horario', 'horarios', 'abren', 'cierran', 'atienden', 'sabado', 'domingo', 'feriado', 'a que hora'],
      handle: function () {
        const lines = D.business.hours.map(function (h) { return '• ' + h.days + ': ' + h.time; });
        return reply('Nuestro horario 🕘\n' + lines.join('\n') + '\nPerfecto para ir antes o después de clases. 😉',
          ['Quiero agendar una cita', '¿Dónde quedan?']);
      }
    },
    {
      id: 'ubicacion', words: ['donde', 'ubicacion', 'direccion', 'llegar', 'llego', 'quedan', 'local', 'sede', 'mapa', 'distrito'],
      handle: function () {
        return reply('Estamos en ' + D.business.address + ' 📍\nEs un consultorio ficticio de este prototipo, así que no intentes ir todavía. 😅',
          ['¿Cuál es el horario?', 'Quiero agendar una cita']);
      }
    },
    {
      id: 'pagos', words: ['pago', 'pagar', 'yape', 'plin', 'tarjeta', 'efectivo', 'cuotas', 'financiamiento', 'credito'],
      handle: function () {
        return reply('Aceptamos efectivo, tarjetas de débito y crédito, Yape y Plin 💳📱\nLa ortodoncia se paga en cuotas mensuales y los alineadores hasta en 12 cuotas sin intereses.\nEn esta demo no se procesa ningún pago.',
          ['¿Cuánto cuestan los brackets?', 'Ver planes']);
      }
    },
    {
      id: 'miedo', words: ['miedo', 'nervios', 'nervioso', 'nerviosa', 'ansiedad', 'temor', 'panico', 'me da cosa'],
      handle: function () {
        return reply('¡Te entiendo un montón! 🫶 Mucha gente siente nervios. Aquí vamos a tu ritmo: te explicamos cada paso, usamos anestesia local cuando hace falta y puedes pedir una pausa cuando quieras.\nLa evaluación inicial no duele: es una revisión con radiografía digital.',
          ['Agendar evaluación', '¿Cuánto cuesta la evaluación?']);
      }
    },
    {
      id: 'seguros', words: ['seguro', 'eps', 'aseguradora', 'reembolso'],
      handle: function () {
        return reply('En este prototipo no trabajamos con seguros directamente, pero te damos boleta o factura detallada para que pidas reembolso a tu aseguradora o EPS. 🧾',
          ['¿Qué medios de pago aceptan?', 'Ver planes']);
      }
    },
    {
      id: 'humano', words: ['humano', 'persona real', 'asesor', 'llamar', 'whatsapp', 'telefono', 'celular', 'contacto', 'correo', 'email'],
      handle: function () {
        return reply('¡Claro! Puedes contactar al equipo por estos canales (ficticios en esta demo) 📞\n• Teléfono: ' + D.business.phone + '\n• WhatsApp: ' + D.business.whatsapp + '\n• Correo: ' + D.business.email,
          ['¿Cuál es el horario?'], [{ label: 'Ver contacto', type: 'scroll', payload: { target: '#contacto' } }]);
      }
    },
    {
      id: 'experiencia', words: ['quienes son', 'experiencia', 'confiable', 'confianza', 'cuantos anos', 'sobre ustedes', 'historia'],
      handle: function () {
        return reply('DoctorQDent cuida sonrisas en Lima desde hace más de 20 años 🏆 Combinamos esa experiencia con tecnología digital y un trato cercano, pensado para jóvenes y universitarios.',
          ['¿Qué servicios ofrecen?', 'Conocer a los dentistas']);
      }
    },
    {
      id: 'ninos', words: ['nino', 'ninos', 'hijo', 'hija', 'bebe', 'pediatr'],
      handle: function () {
        return reply('En este momento nos enfocamos en jóvenes y adultos, así que no atendemos odontopediatría. 🙏 Para niños te recomiendo buscar un especialista en odontopediatría.',
          ['¿Qué servicios ofrecen?']);
      }
    }
  ];

  function detectIntent(text) {
    let best = null;
    let bestScore = 0;
    INTENTS.forEach(function (intent) {
      let score = 0;
      intent.words.forEach(function (w) { if (text.indexOf(w) !== -1) score += w.length; });
      if (score > bestScore) { bestScore = score; best = intent; }
    });
    return best;
  }

  /* ---------- información de un servicio ---------- */
  function serviceInfo(s, text) {
    const asksPrice = hasAny(text, ['precio', 'cuesta', 'costo', 'cuanto', 'cobran']);
    let content = (asksPrice ? '¡Te cuento el precio! ' : '') + '🦷 ' + s.name + '\n' + s.description +
      '\n• ' + s.features.join('\n• ') +
      '\nPrecio: ' + s.priceLabel + ' ' + s.unit + (s.student ? ' (con carné: ' + D.money(D.studentPrice(s)) + ')' : '') +
      '\nDuración: ' + s.duration + '.';
    if (s.id === 'urgencias') content += '\nSi el dolor es muy fuerte, hay fiebre o la cara está muy hinchada, acude a una emergencia médica de inmediato.';
    return reply(content, ['Agendar ' + s.short.toLowerCase(), '¿Tienen descuento para estudiantes?', 'Ver otros servicios']);
  }

  /* ---------- flujo de recomendación ---------- */
  const RECO_OPTIONS = ['Quiero dientes más blancos', 'Tengo los dientes chuecos', 'Me duele una muela', 'Solo quiero un chequeo', 'Tengo una caries'];

  function startRecommendation() {
    session.flow = 'recommend';
    session.step = 'need';
    return reply('¡Me encanta ayudar a elegir! 🤓 Cuéntame, ¿qué es lo que más te gustaría mejorar?', RECO_OPTIONS);
  }

  function recommendStep(text) {
    let serviceId = null;
    let extra = '';
    if (hasAny(text, ['blanc', 'mancha', 'amarill', 'oscur', 'color'])) {
      serviceId = 'blanqueamiento';
      extra = 'Antes te recomiendo una limpieza: el blanqueamiento queda mucho mejor sobre dientes limpios. 😉';
    } else if (hasAny(text, ['chuec', 'torcid', 'apinad', 'alinea', 'separad', 'mordida'])) {
      serviceId = 'alineadores';
      extra = 'Si prefieres algo más económico, los brackets empiezan en S/ 190 al mes. La Dra. Paredes te dirá cuál te conviene en la evaluación.';
    } else if (hasAny(text, ['duele', 'dolor', 'hinch', 'roto', 'rota', 'sangr'])) {
      serviceId = 'urgencias';
      extra = 'Si tienes fiebre o la cara muy hinchada, ve a una emergencia médica sin esperar.';
    } else if (hasAny(text, ['caries', 'hueco', 'picad', 'negro'])) {
      serviceId = 'resinas';
      extra = 'Tratarla pronto evita que llegue al nervio y termine en endodoncia.';
    } else if (hasAny(text, ['chequeo', 'revision', 'control', 'hace tiempo', 'limpieza', 'nada en especial', 'no se'])) {
      serviceId = 'evaluacion';
      extra = 'Combínala con una limpieza profunda y sales como nuevo. Con el plan Universitario Plus, las evaluaciones son ilimitadas.';
    }

    if (!serviceId) {
      return reply('Mmm, no te entendí del todo 🤔 ¿Cuál de estas se parece más a lo que buscas?', RECO_OPTIONS.concat(['Cancelar']));
    }
    resetSession();
    const s = D.getService(serviceId);
    return reply('¡Ya sé qué te va! ✨ Te recomiendo: ' + s.name + ' (' + s.priceLabel + ' ' + s.unit + ').\n' + s.description + '\n' + extra,
      ['Agendar ' + s.short.toLowerCase(), 'Cuéntame sobre ' + s.short.toLowerCase(), 'Ver planes']);
  }

  /* ---------- flujo de reserva ---------- */
  function startBooking(service, dentist) {
    resetSession();
    session.flow = 'booking';
    if (dentist && !service) service = D.getService(dentist.services[0]);
    if (service) session.data.serviceId = service.id;
    if (dentist && service && dentist.services.indexOf(service.id) !== -1) session.data.dentistId = dentist.id;

    if (!session.data.serviceId) return askService('¡Vamos a separar tu cita! 📅 (' + DEMO_NOTE.toLowerCase().replace('recuerda: ', '') + ')\n¿Qué tratamiento necesitas?');
    if (!session.data.dentistId) return askDentist('¡Genial, ' + service.name.toLowerCase() + ' será! 🙌');
    return askDay('¡Perfecto! ' + service.name + ' con ' + dentist.name + '. 🙌');
  }

  function askService(intro) {
    session.step = 'service';
    return reply(intro, ['Evaluación', 'Limpieza', 'Blanqueamiento', 'Brackets', 'Urgencia', 'Cancelar']);
  }

  function askDentist(intro) {
    session.step = 'dentist';
    const list = D.dentistsForService(session.data.serviceId);
    if (list.length === 1) {
      session.data.dentistId = list[0].id;
      return askDay(intro + ' Este tratamiento lo realiza ' + list[0].name + '.');
    }
    return reply(intro + '\n¿Con quién te gustaría atenderte?',
      list.map(function (d) { return d.name; }).concat(['El primero disponible']));
  }

  function askDay(intro) {
    session.step = 'day';
    const days = S.getAvailableDays(session.data.dentistId, 5);
    const dentist = D.getDentist(session.data.dentistId);
    if (!days.length) {
      session.data.dentistId = null;
      return askDentist('Uy, ' + dentist.name + ' no tiene horarios libres en las próximas semanas. 😕 Elijamos a otra persona.');
    }
    session.data.dayOptions = days;
    return reply(intro + '\n¿Qué día te acomoda? Estos tienen horarios libres con ' + dentist.name + ':',
      days.map(function (k) { return capitalize(S.formatDate(k)); }).concat(['Cancelar']));
  }

  function askTime(intro) {
    session.step = 'time';
    const free = S.getSlots(session.data.dentistId, session.data.date).filter(function (s) { return s.available; });
    if (!free.length) return askDay('Ese día ya se llenó. 😅');
    session.data.timeOptions = free.map(function (s) { return s.time; });
    return reply(intro + '\n¿A qué hora? ⏰', free.slice(0, 6).map(function (s) { return S.formatTime(s.time); }));
  }

  function askName() {
    session.step = 'name';
    return reply('¡Anotado! ✍️ ¿A nombre de quién reservo? (Solo nombre y apellido, nada de datos sensibles 😉)');
  }

  function askConfirm() {
    session.step = 'confirm';
    const s = D.getService(session.data.serviceId);
    const d = D.getDentist(session.data.dentistId);
    return reply('Revisemos 👀\n• Paciente: ' + session.data.name + '\n• Tratamiento: ' + s.name + ' (' + s.priceLabel + ')\n• Dentista: ' + d.name +
      '\n• Fecha: ' + S.formatDate(session.data.date, true) + '\n• Hora: ' + S.formatTime(session.data.time) + '\n¿Confirmo la reserva de demostración?',
      ['Sí, confirmar', 'Cambiar horario', 'Cancelar']);
  }

  function matchDay(text) {
    const options = session.data.dayOptions || [];
    const today = S.toKey(new Date());
    const tomorrowDate = new Date(); tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = S.toKey(tomorrowDate);
    if (/\bhoy\b/.test(text) && options.indexOf(today) !== -1) return today;
    if (/\bmanana\b/.test(text) && options.indexOf(tomorrow) !== -1) return tomorrow;
    const exact = options.find(function (k) { return normalize(S.formatDate(k)) === text; });
    if (exact) return exact;
    const numberMatch = text.match(/\b(\d{1,2})\b/);
    if (numberMatch) {
      const byNumber = options.find(function (k) { return Number(k.slice(8)) === Number(numberMatch[1]); });
      if (byNumber) return byNumber;
    }
    const weekdays = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    const named = weekdays.findIndex(function (w) { return text.indexOf(w) !== -1; });
    if (named !== -1) return options.find(function (k) { return new Date(k + 'T12:00:00').getDay() === named; }) || null;
    return null;
  }

  function matchTime(text) {
    const m = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a m|am|p m|pm)?/);
    if (!m) return null;
    let hour = Number(m[1]);
    const isPm = m[3] && m[3].indexOf('p') === 0;
    if (isPm && hour < 12) hour += 12;
    if (!m[3] && hour >= 1 && hour <= 7) hour += 12; // "a las 4" = 4 p. m.
    const key = String(hour).padStart(2, '0') + ':' + (m[2] || '00');
    return (session.data.timeOptions || []).indexOf(key) !== -1 ? key : null;
  }

  function bookingStep(original, text) {
    const step = session.step;

    if (step === 'service') {
      const s = findService(text);
      if (!s) return askService('No reconocí ese tratamiento 🤔 Elige uno de estos o escríbelo con otras palabras:');
      session.data.serviceId = s.id;
      return askDentist('¡' + s.name + ', buena elección! 👌');
    }

    if (step === 'dentist') {
      const list = D.dentistsForService(session.data.serviceId);
      let chosen = findDentist(text);
      if (chosen && list.indexOf(chosen) === -1) {
        return reply(chosen.name + ' no realiza este tratamiento 😅 Elige a alguien de la lista:',
          list.map(function (d) { return d.name; }).concat(['El primero disponible']));
      }
      if (!chosen && hasAny(text, ['primero', 'cualquiera', 'da igual', 'quien sea', 'disponible', 'el que sea'])) {
        const next = S.getNextAvailable(list.map(function (d) { return d.id; }));
        chosen = next ? D.getDentist(next.dentistId) : null;
      }
      if (!chosen) {
        return reply('No te entendí 🙈 ¿Con quién reservo?', list.map(function (d) { return d.name; }).concat(['El primero disponible']));
      }
      session.data.dentistId = chosen.id;
      return askDay('¡Listo, con ' + chosen.name + '! 👍');
    }

    if (step === 'day') {
      const day = matchDay(text);
      if (!day) {
        return reply('Ese día no lo tengo disponible 📅 Elige uno de estos:',
          (session.data.dayOptions || []).map(function (k) { return capitalize(S.formatDate(k)); }).concat(['Cancelar']));
      }
      session.data.date = day;
      return askTime('¡' + capitalize(S.formatDate(day, true)) + '! 🗓️');
    }

    if (step === 'time') {
      const time = matchTime(original.toLowerCase().replace(/\./g, ''));
      if (!time) {
        return reply('Esa hora no está libre 😬 Toca uno de estos horarios:',
          (session.data.timeOptions || []).slice(0, 6).map(function (t) { return S.formatTime(t); }));
      }
      session.data.time = time;
      return askName();
    }

    if (step === 'name') {
      const name = original.trim().replace(/\s+/g, ' ');
      if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü' ]{3,60}$/.test(name)) {
        return reply('Mmm, ese nombre no me cuadra 🤔 Escríbelo solo con letras, por ejemplo: Ana Torres.');
      }
      session.data.name = name.split(' ').map(capitalize).join(' ');
      return askConfirm();
    }

    if (step === 'confirm') {
      if (hasAny(text, ['cambiar', 'otro horario', 'otra hora', 'otro dia'])) return askDay('¡Sin problema! Cambiemos el horario. 🔄');
      if (hasAny(text, ['si', 'confirm', 'dale', 'ok', 'listo', 'de acuerdo', 'claro'])) {
        try {
          const booking = D.bookings.create({
            serviceId: session.data.serviceId, dentistId: session.data.dentistId,
            date: session.data.date, time: session.data.time, name: session.data.name, channel: 'chat'
          });
          resetSession();
          return reply('¡Listo! 🎉 Tu cita quedó registrada con el código ' + booking.code + '.\nGuárdalo para consultarla o cancelarla en «Mi cita».\n' + DEMO_NOTE,
            ['¿Cómo llego?', '¿Qué medios de pago aceptan?'],
            [{ label: 'Ver mi cita', type: 'open-mycita', payload: { code: booking.code } }]);
        } catch (err) {
          return askTime('Uy, ' + (err.message || 'ese horario se ocupó') + ' 😕');
        }
      }
      return reply('¿Confirmo la reserva? Responde «sí» o elige otra opción. 🙂', ['Sí, confirmar', 'Cambiar horario', 'Cancelar']);
    }

    resetSession();
    return fallback();
  }

  /* ---------- consulta por código ---------- */
  function lookupCode(code) {
    const booking = D.bookings.find(code);
    if (!booking) {
      return reply('No encontré la cita ' + code + ' en este navegador 🕵️ Las reservas de demostración solo se guardan en el dispositivo donde se hicieron.',
        ['Quiero agendar una cita']);
    }
    const s = D.getService(booking.serviceId);
    const d = D.getDentist(booking.dentistId);
    const status = booking.status === 'confirmada' ? 'confirmada ✅ (demo)' : 'cancelada ❌';
    return reply('Encontré tu cita ' + booking.code + ': está ' + status + '.\n• ' + (s ? s.name : '') + ' con ' + (d ? d.name : '') +
      '\n• ' + capitalize(S.formatDate(booking.date, true)) + ' a las ' + S.formatTime(booking.time),
      [], [{ label: 'Gestionar en «Mi cita»', type: 'open-mycita', payload: { code: booking.code } }]);
  }

  function fallback() {
    return reply(pick([
      'Uy, esa no me la sé 🙈 Soy un asistente de demostración con respuestas predefinidas. Puedo ayudarte con servicios, precios, planes, horarios y citas.',
      'Mmm, no te entendí bien 🤔 Prueba preguntándome por tratamientos, precios, planes o pídeme agendar una cita.'
    ]), STARTERS.slice());
  }

  /** Motor principal: decide qué responder a partir del mensaje. */
  function mockEngine(message, history) {
    const text = normalize(message);
    void history; // El mock no lo necesita; un LLM sí lo usará.

    // Salir de cualquier flujo activo
    if (session.flow && /^(cancelar|salir|olvidalo|ya no|detener|no gracias|mejor no)$/.test(text)) {
      resetSession();
      return reply('¡Sin problema! Lo dejamos ahí 👌 ¿Te ayudo con otra cosa?', STARTERS.slice());
    }

    if (session.flow === 'booking') return bookingStep(message, text);
    if (session.flow === 'recommend') return recommendStep(text);

    const code = message.toUpperCase().match(/DQD-[A-Z0-9]{4}/);
    if (code) return lookupCode(code[0]);

    if (/^(cancelar|no|no gracias)$/.test(text)) return reply('¡Ok! 👌 Aquí estoy si me necesitas.', STARTERS.slice(0, 3));
    if (hasAny(text, ['ver otros servicios'])) return INTENTS.find(function (i) { return i.id === 'servicios'; }).handle(text);
    if (hasAny(text, ['ver planes'])) return INTENTS.find(function (i) { return i.id === 'planes'; }).handle(text);
    if (hasAny(text, ['conocer a los dentistas'])) return INTENTS.find(function (i) { return i.id === 'dentistas'; }).handle(text);

    // Las emociones van primero: "me da miedo el dentista" no es una pregunta sobre el equipo
    const fear = INTENTS.find(function (i) { return i.id === 'miedo'; });
    if (hasAny(text, fear.words)) return fear.handle(text);
    if (hasAny(text, ['compar', 'diferencia entre'])) return INTENTS.find(function (i) { return i.id === 'comparar'; }).handle(text);
    if (D.plans.some(function (p) { return text.indexOf(normalize(p.name)) !== -1; })) {
      return INTENTS.find(function (i) { return i.id === 'planes'; }).handle(text);
    }

    let intent = detectIntent(text);
    const service = findService(text);
    // "¿Cuánto cuestan los planes?" debe hablar de planes, no de la lista de precios
    if (/\bplan/.test(text) && !service && !(intent && ['agendar', 'mi_cita', 'comparar'].indexOf(intent.id) !== -1)) {
      intent = INTENTS.find(function (i) { return i.id === 'planes'; });
    }

    // Prioridades: consultar cita > agendar > info de un servicio > resto
    if (intent && intent.id === 'mi_cita') return intent.handle(text);
    if (intent && intent.id === 'agendar') return intent.handle(text);
    if (service && (!intent || ['precios', 'servicios', 'promos', 'pagos'].indexOf(intent.id) !== -1 || hasAny(text, ['cuentame', 'sobre', 'que es', 'info']))) {
      return serviceInfo(service, text);
    }
    if (intent) return intent.handle(text);
    if (service) return serviceInfo(service, text);
    return fallback();
  }

  /* ================================================================== */
  /* API pública del servicio                                            */
  /* ================================================================== */
  window.AssistantService = Object.freeze({
    config: ASSISTANT_CONFIG,
    getAssistantResponse: getAssistantResponse,
    getWelcome: getWelcome,
    resetSession: resetSession
  });
})();
