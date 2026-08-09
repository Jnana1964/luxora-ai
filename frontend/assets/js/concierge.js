// Luxora AI Concierge - floating chat widget, included on every page
(function () {
  const history = [];

  function buildWidget() {
    const fab = document.createElement('button');
    fab.className = 'concierge-fab';
    fab.setAttribute('aria-label', 'Open Luxora AI Concierge');
    fab.innerHTML = '✦';

    const panel = document.createElement('div');
    panel.className = 'concierge-panel';
    panel.innerHTML = `
      <div class="concierge-head">
        <strong>Luxora AI Concierge</strong>
        <span style="cursor:pointer;color:var(--text-muted)" id="concierge-close">✕</span>
      </div>
      <div class="concierge-messages" id="concierge-messages">
        <div class="msg ai">Hello, I'm your Luxora AI concierge. Ask me to plan a trip, suggest a hotel, or build an itinerary.</div>
      </div>
      <div class="concierge-input">
        <input type="text" id="concierge-text" placeholder="Ask about your trip..." />
        <button id="concierge-send">Send</button>
      </div>
    `;

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    fab.addEventListener('click', () => panel.classList.toggle('open'));
    panel.querySelector('#concierge-close').addEventListener('click', () => panel.classList.remove('open'));

    const messagesEl = panel.querySelector('#concierge-messages');
    const input = panel.querySelector('#concierge-text');
    const sendBtn = panel.querySelector('#concierge-send');

    function addMessage(role, text) {
      const div = document.createElement('div');
      div.className = `msg ${role === 'user' ? 'user' : 'ai'}`;
      div.textContent = text;
      messagesEl.appendChild(div);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    async function send() {
      const text = input.value.trim();
      if (!text) return;
      addMessage('user', text);
      history.push({ role: 'user', content: text });
      input.value = '';
      sendBtn.disabled = true;
      addMessage('ai', '...');
      try {
        const context = window.LUXORA_PAGE_CONTEXT || {};
        const { reply } = await AIAPI.concierge(text, history, context);
        messagesEl.lastChild.textContent = reply;
        history.push({ role: 'assistant', content: reply });
      } catch (err) {
        messagesEl.lastChild.textContent = 'Something went wrong reaching the concierge. Please try again.';
      }
      sendBtn.disabled = false;
    }

    sendBtn.addEventListener('click', send);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildWidget);
  } else {
    buildWidget();
  }
})();
