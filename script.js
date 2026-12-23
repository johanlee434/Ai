(() => {
  // ====== IMPORTANT: replace this with your deployed backend URL ======
  // Example: 'https://dark-ai-backend.up.railway.app'
  // Leave as-is and the site keeps working with preset demo replies.
  const BACKEND_URL = 'https://dark-ai-backend-xhy5.onrender.com';
  // ===================================================================

  const input = document.getElementById('promptInput');
  const form = document.getElementById('chatForm');
  const messages = document.getElementById('messages');
  const welcome = document.getElementById('welcome');
  const sendBtn = form.querySelector('.send-btn');
  const history = [];

  // Styles for generated images and code blocks (injected, no CSS file change).
  const style = document.createElement('style');
  style.textContent = [
    '.message-body img.generated{max-width:100%;border-radius:12px;display:block;margin-top:8px}',
    '.code-wrap{position:relative;margin:8px 0}',
    '.code-wrap pre{background:#0a0a12;border:1px solid #333;border-radius:10px;padding:12px;overflow-x:auto}',
    '.code-wrap code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;color:#e8e8ff;white-space:pre}',
    '.copy-btn{position:absolute;top:6px;right:6px;background:#222;color:#fff;border:1px solid #444;border-radius:8px;padding:4px 10px;font-size:12px;cursor:pointer}'
  ].join('\n');
  document.head.append(style);

  const examples = [
    { match: ['javascript', 'js'], reply: 'JavaScript is a programming language that makes websites interactive. HTML builds the structure, CSS styles it, and JavaScript adds behavior — like buttons, menus, and chat features.\n\nTry this first: console.log("Hello, world!");' },
    { match: ['website', 'web idea', 'website idea'], reply: 'Here are three ideas you can build: \n1. A personal portfolio with a dark theme.\n2. A mini study dashboard with notes and a timer.\n3. A fictional cyber archive with searchable articles.\n\nStart with HTML and CSS, then add JavaScript for interactions.' },
    { match: ['project', 'plan'], reply: 'A simple project plan:\n1. Decide the one main feature.\n2. Sketch the page layout.\n3. Build the HTML structure.\n4. Add CSS styling.\n5. Add JavaScript interactions.\n6. Test on your phone and fix layout issues.\n\nKeep the first version small.' },
    { match: ['hello', 'hi', 'hey'], reply: 'Hey! Welcome to DARK AI. This is a frontend demo, so I can show sample replies and interface behavior. What are you building today?' },
    { match: ['dark ai', 'who are you'], reply: 'I am the DARK AI demo interface. Right now, replies are generated from a small set of local examples — there is no live AI model or external API connected.' }
  ];

  // Render assistant text: ```lang code fences become <pre><code> + Copy
  // button; plain parts keep line breaks. DOM nodes + textContent only,
  // never innerHTML with model output.
  function renderRichText(container, text) {
    const parts = String(text).split(/```(\w*)\n?([\s\S]*?)```/g);
    // split with capture groups: [text, lang, code, text, lang, code, ...]
    for (let i = 0; i < parts.length; i += 3) {
      const plain = parts[i];
      if (plain) {
        const div = document.createElement('div');
        div.style.whiteSpace = 'pre-wrap';
        div.textContent = plain.replace(/^\n+|\n+$/g, '');
        if (div.textContent) container.append(div);
      }
      const code = parts[i + 2];
      if (code !== undefined) {
        const wrap = document.createElement('div');
        wrap.className = 'code-wrap';
        const pre = document.createElement('pre');
        const codeEl = document.createElement('code');
        codeEl.textContent = code.replace(/\n$/, '');
        pre.append(codeEl);
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'copy-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(codeEl.textContent).then(() => {
            copyBtn.textContent = 'Copied';
            setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
          }).catch(() => { copyBtn.textContent = 'Failed'; });
        });
        wrap.append(pre, copyBtn);
        container.append(wrap);
      }
    }
  }

  function addMessage(role, text, imageSrc) {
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
    if (role === 'assistant') {
      renderRichText(content, text);
    } else {
      content.style.whiteSpace = 'pre-wrap';
      content.textContent = text;
    }
    body.append(name, content);
    if (imageSrc) {
      const img = document.createElement('img');
      img.className = 'generated';
      img.alt = 'Generated by DARK AI';
      img.src = imageSrc;
      body.append(img);
    }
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

  function imagePromptFrom(text) {
    const t = text.trim();
    const lower = t.toLowerCase();
    if (lower.startsWith('/image')) return t.slice(6).trim();
    const intent = /(image|chobi|pic|picture|photo|drawing)\s*(banai|banao|baniye|dao|de|generate|make|create)?|draw\s|banai\s*(dao|de).*(image|chobi|pic)/i;
    if (!intent.test(lower)) return null;
    // Strip common command words, keep the subject as the prompt.
    const subject = t
      .replace(/\b(image|chobi|pic|picture|photo|drawing)\b/gi, ' ')
      .replace(/\b(banai|banao|baniye|dao|de|generate|make|create|draw|ekta|akta|please|plz)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return subject || t;
  }

  async function askImageBackend(prompt) {
    try {
      const response = await fetch(`${BACKEND_URL.replace(/\/$/, '')}/api/image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data || !data.image) {
        throw new Error(data && data.error ? data.error : 'Image backend error');
      }
      return data.image;
    } catch {
      // Free fallback loaded directly by the visitor's browser.
      return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true&seed=${Date.now() % 100000}`;
    }
  }

  function videoIdeaFrom(text) {
    const t = text.trim();
    const lower = t.toLowerCase();
    if (lower.startsWith('/video')) return t.slice(6).trim();
    if (/(video|vdo|reel|shorts?)\s*(banai|banao|baniye|dao|de|make|create)|banai\s*(dao|de).*(video|vdo)/i.test(lower)) {
      return t
        .replace(/\b(video|vdo|reel|shorts?|banai|banao|baniye|dao|de|make|create|ekta|akta|please|plz)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim() || t;
    }
    return null;
  }

  async function send(prompt) {
    const clean = prompt.trim();
    if (!clean) return;
    welcome.hidden = true;
    addMessage('user', clean);
    input.value = '';
    input.style.height = 'auto';
    sendBtn.disabled = true;

    const videoIdea = videoIdeaFrom(clean);
    const imgPrompt = videoIdea !== null ? null : imagePromptFrom(clean);
    const typing = document.createElement('div');
    typing.className = 'typing';
    typing.textContent = imgPrompt !== null ? 'DARK AI is drawing...' : 'DARK AI is thinking...';
    messages.append(typing);
    typing.scrollIntoView({ behavior: 'smooth', block: 'end' });

    if (imgPrompt !== null) {
      const banglish = /\b(banai|banao|dao|chobi|ekta|akta)\b/i.test(clean);
      let caption;
      let imageSrc = null;
      if (!imgPrompt) {
        caption = banglish
          ? 'Ki image banabo bolo vai — jemon: /image ekta dark anime boy'
          : 'Tell me what to draw — e.g. /image a dark anime boy';
      } else {
        try {
          imageSrc = await askImageBackend(imgPrompt);
          caption = banglish ? 'Ei nao, ondhokar theke banano 🖤' : 'Here it is, drawn from the dark 🖤';
        } catch {
          caption = banglish
            ? 'Dukkho vai, image ta banano gelo na. Ektu pore abar try koro.'
            : 'Sorry, the image could not be generated. Please try again later.';
        }
      }
      typing.remove();
      addMessage('assistant', caption, imageSrc);
      history.push({ role: 'user', text: clean }, { role: 'assistant', text: caption });
      sendBtn.disabled = false;
      input.focus();
      return;
    }

    let reply;
    // Video mode: real video generation is not included (paid service), so
    // DARK AI returns a ready-to-use video prompt + scene script + caption,
    // clearly labelled as a prompt/script, not a generated video.
    const backendMessage = videoIdea !== null
      ? `Make a detailed AI video prompt for this idea: "${videoIdea || clean}". Give: 1) one copy-ready video generation prompt in a code block, 2) scene-by-scene script with timing, camera movement and dialogue/caption lines, 3) a short social media caption with hashtags. Reply in my language.`
      : clean;
    if (BACKEND_URL && !BACKEND_URL.includes('REPLACE_WITH')) {
      try {
        reply = await askBackend(backendMessage);
      } catch {
        // Backend unreachable / error: fall back to the preset demo reply.
        reply = getReply(clean);
      }
    } else {
      await new Promise(resolve => window.setTimeout(resolve, 450));
      reply = getReply(clean);
    }
    if (videoIdea !== null) {
      const banglish = /\b(banai|banao|dao|ekta|akta)\b/i.test(clean);
      const label = banglish
        ? '🎬 Video Prompt + Script (eta real video na, video bananor prompt/script):\n\n'
        : '🎬 Video Prompt + Script (this is a prompt/script, not a generated video):\n\n';
      reply = label + reply;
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
