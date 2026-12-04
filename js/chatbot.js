/**
 * chatbot.js
 * Interfaz del asistente virtual Denty.
 *
 * Responsabilidades separadas:
 *   - ConversationStore: historial en formato { role, content } (compatible con APIs de LLM).
 *   - ChatView: todo lo que toca el DOM (burbujas, sugerencias, indicador de escritura).
 *   - Controlador: captura de mensajes, estados de carga y errores.
 *
 * Las respuestas se piden SOLO a AssistantService.getAssistantResponse()
 * (assistant-service.js), así la interfaz no cambia cuando se conecte un LLM.
 */
(function () {
  'use strict';

  const Service = window.AssistantService;

  /* ================================================================== */
  /* Historial de conversación                                           */
  /* ================================================================== */
  const ConversationStore = (function () {
    let messages = [];
    return {
      /** Copia del historial: [{ role: 'user' | 'assistant', content: string }] */
      get: function () { return messages.map(function (m) { return { role: m.role, content: m.content }; }); },
      add: function (role, content) {
        if (role !== 'user' && role !== 'assistant') throw new Error('Rol no válido: ' + role);
        messages.push({ role: role, content: String(content) });
      },
      reset: function () { messages = []; },
      size: function () { return messages.length; }
    };
  })();

  /* ================================================================== */
  /* Vista (DOM)                                                         */
  /* ================================================================== */
  const ui = {
    root: document.getElementById('chatbot'),
    launcher: document.getElementById('chat-launcher'),
    tooltip: document.getElementById('chat-tooltip'),
    tooltipClose: document.getElementById('chat-tooltip-close'),
    badge: document.getElementById('chat-badge'),
    window: document.getElementById('chat-window'),
    messages: document.getElementById('chat-messages'),
    form: document.getElementById('chat-form'),
    input: document.getElementById('chat-text'),
    send: document.getElementById('chat-send'),
    btnNew: document.getElementById('chat-new'),
    btnMin: document.getElementById('chat-minimize'),
    btnClose: document.getElementById('chat-close'),
    statusText: document.getElementById('chat-status-text')
  };

  if (!ui.root || !ui.window) return;

  const AVATAR = './assets/icons/denty.svg';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text; // Siempre texto plano: nunca HTML del usuario
    return node;
  }

  function timeLabel() {
    return new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  }

  const ChatView = {
    scrollToBottom: function () {
      requestAnimationFrame(function () {
        ui.messages.scrollTo({ top: ui.messages.scrollHeight, behavior: 'smooth' });
      });
    },

    clear: function () { ui.messages.textContent = ''; },

    addMessage: function (role, content, variant) {
      const row = el('div', 'chat-row chat-row--' + role + (variant ? ' chat-row--' + variant : ''));
      if (role === 'assistant') {
        const img = el('img', 'chat-row-avatar');
        img.src = AVATAR;
        img.alt = '';
        img.width = 28;
        img.height = 28;
        row.appendChild(img);
      }
      const bubbleWrap = el('div', 'chat-bubble-wrap');
      const label = el('span', 'sr-only', role === 'user' ? 'Tú dijiste: ' : 'Denty dice: ');
      const bubble = el('div', 'chat-bubble', content);
      bubble.prepend(label);
      bubbleWrap.appendChild(bubble);
      bubbleWrap.appendChild(el('span', 'chat-time', timeLabel()));
      row.appendChild(bubbleWrap);
      ui.messages.appendChild(row);
      this.scrollToBottom();
      return bubbleWrap;
    },

    addSuggestions: function (list) {
      if (!list || !list.length) return;
      const group = el('div', 'chat-suggestions');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Respuestas sugeridas');
      list.slice(0, 6).forEach(function (text) {
        const btn = el('button', 'chat-chip', text);
        btn.type = 'button';
        btn.setAttribute('data-suggestion', text);
        group.appendChild(btn);
      });
      ui.messages.appendChild(group);
      this.scrollToBottom();
    },

    addActions: function (actions) {
      if (!actions || !actions.length) return;
      const group = el('div', 'chat-actions');
      actions.forEach(function (action, i) {
        const btn = el('button', 'chat-action-btn', action.label);
        btn.type = 'button';
        btn.setAttribute('data-action-index', String(i));
        btn._action = action;
        group.appendChild(btn);
      });
      ui.messages.appendChild(group);
      this.scrollToBottom();
    },

    removeSuggestions: function () {
      Array.prototype.slice.call(ui.messages.querySelectorAll('.chat-suggestions')).forEach(function (n) { n.remove(); });
    },

    showTyping: function () {
      if (ui.messages.querySelector('.chat-typing')) return;
      const row = el('div', 'chat-row chat-row--assistant chat-typing');
      row.setAttribute('aria-label', 'Denty está escribiendo');
      const img = el('img', 'chat-row-avatar');
      img.src = AVATAR; img.alt = ''; img.width = 28; img.height = 28;
      const bubble = el('div', 'chat-bubble chat-bubble--typing');
      bubble.appendChild(el('span', 'dot'));
      bubble.appendChild(el('span', 'dot'));
      bubble.appendChild(el('span', 'dot'));
      row.appendChild(img);
      row.appendChild(bubble);
      ui.messages.appendChild(row);
      ui.statusText.textContent = 'Escribiendo…';
      this.scrollToBottom();
    },

    hideTyping: function () {
      const typing = ui.messages.querySelector('.chat-typing');
      if (typing) typing.remove();
      ui.statusText.textContent = 'En línea · modo demo';
    },

    addError: function (message, retryText) {
      const wrap = this.addMessage('assistant', message, 'error');
      if (retryText) {
        const retry = el('button', 'chat-retry', 'Reintentar');
        retry.type = 'button';
        retry.setAttribute('data-retry', retryText);
        wrap.appendChild(retry);
      }
    },

    setBusy: function (busy) {
      ui.send.disabled = busy;
      ui.root.classList.toggle('is-busy', busy);
      ui.window.setAttribute('aria-busy', busy ? 'true' : 'false');
    },

    shakeInput: function () {
      ui.form.classList.remove('is-invalid');
      void ui.form.offsetWidth; // reinicia la animación
      ui.form.classList.add('is-invalid');
      ui.input.setAttribute('placeholder', 'Escribe algo primero 🙂');
      setTimeout(function () {
        ui.form.classList.remove('is-invalid');
        ui.input.setAttribute('placeholder', 'Escribe tu mensaje…');
      }, 2000);
    }
  };

  /* ================================================================== */
  /* Controlador                                                         */
  /* ================================================================== */
  const state = { open: false, minimized: false, started: false, processing: false, unread: 0 };

  function startConversation() {
    ChatView.clear();
    const welcome = Service ? Service.getWelcome() : { content: '¡Hola! Soy Denty.', suggestions: [] };
    // El saludo es solo visual: no entra al historial, para que el historial
    // que recibe un LLM empiece con un mensaje del usuario.
    ChatView.addMessage('assistant', welcome.content);
    ChatView.addSuggestions(welcome.suggestions);
    state.started = true;
  }

  function setLauncherState() {
    const visible = state.open;
    ui.launcher.setAttribute('aria-expanded', String(visible && !state.minimized));
    ui.launcher.setAttribute('aria-label', visible && !state.minimized ? 'Ocultar chat con Denty' : 'Abrir chat con Denty');
    ui.root.classList.toggle('is-open', visible);
    ui.root.classList.toggle('is-minimized', visible && state.minimized);
  }

  function updateBadge() {
    ui.badge.hidden = state.unread === 0;
    ui.badge.textContent = String(state.unread);
  }

  function hideTooltip(remember) {
    ui.tooltip.hidden = true;
    if (remember) {
      try { sessionStorage.setItem('denty_tooltip_dismissed', '1'); } catch (e) { /* sin almacenamiento */ }
    }
  }

  function open() {
    hideTooltip(true);
    state.open = true;
    state.minimized = false;
    state.unread = 0;
    updateBadge();
    ui.window.hidden = false;
    setLauncherState();
    if (!state.started) startConversation();
    ChatView.scrollToBottom();
    setTimeout(function () { ui.input.focus(); }, 60);
  }

  /** Minimizar: la ventana se reduce a su cabecera y se conserva todo. */
  function minimize() {
    if (!state.open) return;
    state.minimized = !state.minimized;
    setLauncherState();
    if (!state.minimized) { state.unread = 0; updateBadge(); ChatView.scrollToBottom(); ui.input.focus(); }
  }

  /** Cerrar: oculta la ventana. El historial también se conserva hasta «Nueva conversación». */
  function close() {
    state.open = false;
    state.minimized = false;
    ui.window.hidden = true;
    setLauncherState();
    ui.launcher.focus();
  }

  function toggleFromLauncher() {
    if (!state.open) open();
    else if (state.minimized) minimize();
    else close();
  }

  function newConversation() {
    if (state.processing) return;
    ConversationStore.reset();
    if (Service) Service.resetSession();
    startConversation();
    ui.input.value = '';
    ui.input.focus();
  }

  async function sendMessage(rawText) {
    const text = String(rawText || '').trim();
    if (!text) { ChatView.shakeInput(); return; }
    if (state.processing) return; // evita envíos duplicados
    if (!Service) { ChatView.addError('El asistente no está disponible ahora mismo. Intenta recargar la página.'); return; }

    state.processing = true;
    ChatView.setBusy(true);
    ChatView.removeSuggestions();
    ChatView.addMessage('user', text);
    ui.input.value = '';

    const history = ConversationStore.get(); // historial previo (sin el mensaje actual)
    ConversationStore.add('user', text);
    ChatView.showTyping();

    try {
      const response = await Service.getAssistantResponse(text, history);
      const content = response && typeof response.content === 'string' && response.content.trim()
        ? response.content
        : 'Mmm, me quedé en blanco 😅 ¿Me lo repites?';
      ChatView.hideTyping();
      ConversationStore.add('assistant', content);
      ChatView.addMessage('assistant', content);
      ChatView.addActions(response && response.actions);
      ChatView.addSuggestions(response && response.suggestions);
      if (state.minimized || !state.open) { state.unread += 1; updateBadge(); }
    } catch (err) {
      console.error('[Denty] Error al obtener respuesta:', err);
      ChatView.hideTyping();
      ChatView.addError('Uy, tuve un problema para responder 😓 (' + (err && err.message ? err.message : 'error desconocido') + ')', text);
    } finally {
      state.processing = false;
      ChatView.setBusy(false);
      if (state.open && !state.minimized && window.matchMedia('(pointer: fine)').matches) ui.input.focus();
    }
  }

  function runAction(action) {
    if (!action || !action.type) return;
    // En pantallas pequeñas minimizamos el chat para que se vea la página
    if (window.innerWidth < 640 && state.open && !state.minimized) minimize();
    document.dispatchEvent(new CustomEvent('dqd:action', { detail: { type: action.type, payload: action.payload || {} } }));
  }

  /* ---------- Eventos ---------- */
  ui.launcher.addEventListener('click', toggleFromLauncher);
  ui.btnMin.addEventListener('click', minimize);
  ui.btnClose.addEventListener('click', close);
  ui.btnNew.addEventListener('click', newConversation);
  ui.tooltipClose.addEventListener('click', function (e) { e.stopPropagation(); hideTooltip(true); });
  ui.tooltip.addEventListener('click', function (e) { if (!e.target.closest('.chat-tooltip-close')) open(); });

  // La cabecera minimizada vuelve a expandir el chat
  ui.window.querySelector('.chat-header').addEventListener('click', function (e) {
    if (state.minimized && !e.target.closest('button')) minimize();
  });

  ui.form.addEventListener('submit', function (e) {
    e.preventDefault();
    sendMessage(ui.input.value);
  });

  // Enter envía (el formulario ya lo hace); evitamos el envío mientras se procesa
  ui.input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && state.processing) e.preventDefault();
  });

  ui.messages.addEventListener('click', function (e) {
    const chip = e.target.closest('[data-suggestion]');
    if (chip) { sendMessage(chip.getAttribute('data-suggestion')); return; }
    const actionBtn = e.target.closest('.chat-action-btn');
    if (actionBtn) { runAction(actionBtn._action); return; }
    const retry = e.target.closest('[data-retry]');
    if (retry) {
      const text = retry.getAttribute('data-retry');
      retry.remove();
      // Quitamos del historial el intento fallido para no duplicarlo
      const history = ConversationStore.get();
      if (history.length && history[history.length - 1].role === 'user') {
        ConversationStore.reset();
        history.slice(0, -1).forEach(function (m) { ConversationStore.add(m.role, m.content); });
      }
      sendMessage(text);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.open && !state.minimized && ui.window.contains(document.activeElement)) {
      minimize();
      ui.launcher.focus();
    }
  });

  // Mensaje contextual "¿Necesitas ayuda?"
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('denty_tooltip_dismissed') === '1'; } catch (e) { dismissed = false; }
  if (!dismissed) {
    setTimeout(function () { if (!state.open) ui.tooltip.hidden = false; }, 2500);
  }

  /* ================================================================== */
  /* API pública para el resto de la página                              */
  /* ================================================================== */
  window.DentyChat = Object.freeze({
    open: open,
    close: close,
    minimize: minimize,
    newConversation: newConversation,
    /** Abre el chat y envía un mensaje como si lo escribiera el usuario. */
    openAndSend: function (text) {
      open();
      setTimeout(function () { sendMessage(text); }, 250);
    },
    getHistory: function () { return ConversationStore.get(); }
  });
})();
