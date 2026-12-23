(() => {
  const BACKEND_URL = 'https://dark-ai-backend-xhy5.onrender.com';

  const input = document.getElementById('promptInput');
  const form = document.getElementById('chatForm');
  const messages = document.getElementById('messages');
  const welcome = document.getElementById('welcome');
  const sendBtn = form.querySelector('.send-btn');
  const history = [];

  const examples = [
    { match: ['javascript', 'js'], reply: 'JavaScript is a programming language that makes websites interactive. HTML builds the structure, CSS styles it, and JavaScript adds behavior — like buttons, menus, and chat features.\n\nTry this first: console.log("Hello, world!");' },
    { match: ['website', 'web idea', 'website idea'], reply: 'Here are three ideas you can build: \n1. A personal portfolio with a dark theme.\n2. A mini study dashboard with notes and a timer.\n3. A fictional cyber archive with searchable articles.\n\nStart with HTML and CSS, then add JavaScript for interactions.' },
    { match: ['project', 'plan'], reply: 'A simple project plan:\n1. Decide the one main feature.\n2. Sketch the page layout.\n3. Build the HTML structure.\n4. Add CSS styling.\n5. Add JavaScript interactions.\n6. Test on your phone and fix layout issues.\n\nKeep the first version small.' },
    { match: ['hello', 'hi', 'hey'], reply: 'Hey! Welcome to DARK AI. This is a frontend demo, so I can show sample replies and interface behavior. What are you building today?' },
    { match: ['dark ai', 'who are you'], reply: 'I am the DARK AI demo interface. Right now, replies are generated from a small set of local examples — there is no live AI model or external API connected.' }
  ];

  function addMessage(role, text) {
    const item = document.createElement('article');
    item.className = `message ${role}`;
    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = role === 'user' ? 'YOU' : '◈';
    const body = document.createElement('div');
    body.className = 'message-body';
    const name = document.createElement('div');
    name.className = 'message-name';
    name.textContent = role === 'user' ? 'YOU' : 'DARK AI';
    const content = document.createElement('div');
    content.textContent = text;
    body.append(name, content);
    item.append(avatar, body);
    messages.append(item);
    item.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  function getReply(prompt) {
    const value = prompt.toLowerCase();
    const found = examples.find(entry => entry.match.some(word => value.includes(word)));
    return found ? found.reply : 'Thanks for your message. This demo currently uses preset replies, so it cannot understand every question. You can customize the examples in script.js or connect a real AI service through a secure backend later.';
  }

  async function askBackend(prompt) {
    const response = await fetch(`${BACKEND_URL.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: prompt, history: history.slice(-10) })
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || !data.reply) {
      throw new Error(data && data.error ? data.error : 'Backend error');
    }
    return data.reply;
  }

  async function send(prompt) {
    const clean = prompt.trim();
    if (!clean) return;
    welcome.hidden = true;
    addMessage('user', clean);
    input.value = '';
    input.style.height = 'auto';
    sendBtn.disabled = true;

    const typing = document.createElement('div');
    typing.className = 'typing';
    typing.textContent = 'DARK AI is thinking...';
    messages.append(typing);
    typing.scrollIntoView({ behavior: 'smooth', block: 'end' });

    let reply;
    try {
      reply = await askBackend(clean);
    } catch {
      reply = getReply(clean);
    }

    typing.remove();
    addMessage('assistant', reply);
    history.push({ role: 'user', text: clean }, { role: 'assistant', text: reply });
    sendBtn.disabled = false;
    input.focus();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    send(input.value);
  });

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  });

  document.querySelectorAll('.suggestion').forEach(button => {
    button.addEventListener('click', () => send(button.dataset.prompt || ''));
  });

  function clearChat() {
    messages.replaceChildren();
    welcome.hidden = false;
    input.value = '';
    history.length = 0;
    input.focus();
  }

  document.getElementById('newChatBtn').addEventListener('click', clearChat);
  document.getElementById('clearBtn').addEventListener('click', clearChat);

  document.getElementById('menuBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  document.addEventListener('click', event => {
    const sidebar = document.getElementById('sidebar');
    if (window.innerWidth <= 700 && sidebar.classList.contains('open') &&
        !sidebar.contains(event.target) && !event.target.closest('#menuBtn')) {
      sidebar.classList.remove('open');
    }
  });
})();
