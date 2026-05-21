const config = window.APP_CONFIG || {};
const locales = window.LOCALES || {};

const defaultLanguage = 'en';
const state = {
  language: 'en',
  mode: 'chat',
  conversations: loadConversations(),
  activeConversationId: null,
  apiKey: (config.openAiApiKey || '').trim(),
  attachedImage: null,
  typing: false,
  abortController: null,
  sidebarCollapsed: loadSidebarPreference(),
  assistantName: 'AI'
};

const featureModels = {
  chat: config.chatModel || 'gpt-4o-mini',
  image: config.imageModel || 'Pollinations AI',
  vision: config.visionModel || 'gpt-4o-mini',
  speech: config.ttsModel || 'gpt-4o-mini-tts'
};

const elements = {
  app: document.querySelector('#app'),
  brandTitle: document.querySelector('[data-brand-title]'),
  brandTagline: document.querySelector('[data-brand-tagline]'),
  headerTitle: document.querySelector('[data-header-title]'),
  headerBody: document.querySelector('[data-header-body]'),
  sidebarTitle: document.querySelector('[data-sidebar-title]'),
  recentEmpty: document.querySelector('[data-recent-empty]'),
  threadList: document.querySelector('[data-thread-list]'),
  newChatBtn: document.querySelector('[data-new-chat]'),
  newChatLabel: document.querySelector('[data-new-chat-label]'),
  modeRibbon: document.querySelector('[data-mode-ribbon]'),
  segmentRow: document.querySelector('[data-segment-row]'),
  messages: document.querySelector('[data-messages]'),
  hero: document.querySelector('[data-hero]'),
  heroHeading: document.querySelector('[data-hero-heading]'),
  heroBody: document.querySelector('[data-hero-body]'),
  featureGrid: document.querySelector('[data-feature-grid]'),
  composerInput: document.querySelector('[data-composer-input]'),
  composerHint: document.querySelector('[data-composer-hint]'),
  attachBtn: document.querySelector('[data-attach-btn]'),
  sendBtn: document.querySelector('[data-send-btn]'),
  attachStatus: document.querySelector('[data-attach-status]'),
  attachLabel: document.querySelector('[data-attach-label]'),
  attachRemove: document.querySelector('[data-attach-remove]'),
  hiddenFileInput: document.querySelector('#visionFileInput'),
  sidebarToggles: document.querySelectorAll('[data-sidebar-toggle]')
};

const modeOrder = ['chat', 'image', 'vision', 'speech'];
const modeClassMap = {
  chat: 'chat',
  image: 'image',
  vision: 'vision',
  speech: 'speech'
};

function t(path) {
  const keys = path.split('.');
  let value = locales[state.language];
  for (const key of keys) {
    value = value?.[key];
  }
  return value ?? path;
}

function loadConversations() {
  try {
    const parsed = JSON.parse(localStorage.getItem('chatbotlab.conversations') || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.map((conversation) => ({
      ...conversation,
      title: containsArabic(conversation.title) ? 'New conversation' : (conversation.title || 'New conversation'),
      preview: containsArabic(conversation.preview) ? '' : (conversation.preview || '')
    }));
  } catch {
    return [];
  }
}

function containsArabic(text) {
  return typeof text === 'string' && /[\u0600-\u06FF]/.test(text);
}

function saveConversations() {
  localStorage.setItem('chatbotlab.conversations', JSON.stringify(state.conversations));
}

function loadSidebarPreference() {
  return localStorage.getItem('chatbotlab.sidebarCollapsed') === 'true';
}

function saveSidebarPreference() {
  localStorage.setItem('chatbotlab.sidebarCollapsed', String(state.sidebarCollapsed));
}

function uid() {
  return `conv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function activeConversation() {
  if (!state.activeConversationId) {
    state.activeConversationId = state.conversations[0]?.id || null;
  }
  if (!state.activeConversationId) {
    const fresh = createConversation();
    state.conversations.unshift(fresh);
    state.activeConversationId = fresh.id;
    saveConversations();
  }
  return state.conversations.find((item) => item.id === state.activeConversationId) || state.conversations[0];
}

function createConversation() {
  return {
    id: uid(),
    title: 'New conversation',
    preview: '',
    mode: state.mode,
    updatedAt: Date.now(),
    messages: []
  };
}

function ensureConversation() {
  const existing = activeConversation();
  if (existing) return existing;
  const fresh = createConversation();
  state.conversations.unshift(fresh);
  state.activeConversationId = fresh.id;
  saveConversations();
  return fresh;
}

function setLanguage(language) {
  state.language = 'en';
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  localStorage.setItem('chatbotlab.language', 'en');
  renderAll();
}

function restoreLanguage() {
  state.language = 'en';
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  localStorage.setItem('chatbotlab.language', 'en');
}

function renderLocaleText() {
  document.title = t('appName');
  elements.brandTitle.textContent = t('appName');
  elements.brandTagline.textContent = t('appTagline');
  elements.headerTitle.textContent = t('appName');
  elements.headerBody.textContent = t('appTagline');
  elements.sidebarTitle.textContent = t('sidebar.recent');
  elements.newChatLabel.textContent = t('sidebar.newChat');
  elements.recentEmpty.textContent = t('sidebar.empty');
  elements.heroHeading.textContent = t('welcome.heading');
  elements.heroBody.textContent = t('welcome.body');
  elements.composerHint.textContent = state.mode === 'image' ? t('status.localImageDemo') : (state.apiKey ? '' : t('status.missingKey'));

  const navLabels = t('nav');
  document.querySelectorAll('[data-mode-pill]').forEach((button) => {
    const mode = button.dataset.modePill;
    button.textContent = navLabels[mode];
  });

  document.querySelectorAll('[data-mode-chip]').forEach((button) => {
    const mode = button.dataset.modeChip;
    button.textContent = navLabels[mode];
  });

  const featureCards = document.querySelectorAll('[data-feature-card]');
  featureCards.forEach((card) => {
    const mode = card.dataset.featureCard;
    card.querySelector('[data-feature-title]').textContent = t(`featureCards.${mode}.title`);
    card.querySelector('[data-feature-desc]').textContent = t(`featureCards.${mode}.description`);
    card.querySelector('[data-feature-model]').textContent = featureModels[mode];
  });

  const placeholders = t('composer');
  elements.composerInput.placeholder = placeholders[state.mode];
  resizeComposerInput();
  renderSidebarState();
}

function renderSidebarState() {
  elements.app.classList.toggle('sidebar-collapsed', state.sidebarCollapsed);
  document.querySelectorAll('[data-sidebar-toggle]').forEach((button) => {
    button.setAttribute('aria-expanded', String(!state.sidebarCollapsed));
  });
}

function renderModeState() {
  document.querySelectorAll('[data-mode-pill]').forEach((button) => {
    button.classList.toggle('active', button.dataset.modePill === state.mode);
  });
  document.querySelectorAll('[data-mode-chip]').forEach((button) => {
    button.classList.toggle('active', button.dataset.modeChip === state.mode);
  });
  elements.attachBtn.classList.toggle('hidden', state.mode !== 'vision');
  elements.composerInput.placeholder = t('composer')[state.mode];
  resizeComposerInput();
}

function renderThreads() {
  const list = state.conversations.slice().sort((a, b) => b.updatedAt - a.updatedAt);
  elements.threadList.innerHTML = '';

  if (!list.length) {
    elements.recentEmpty.classList.remove('hidden');
    return;
  }

  elements.recentEmpty.classList.add('hidden');

  for (const conversation of list) {
    const button = document.createElement('button');
    button.className = `thread-item${conversation.id === state.activeConversationId ? ' active' : ''}`;
    button.type = 'button';
    button.dataset.conversationId = conversation.id;

    const title = document.createElement('span');
    title.className = 'title';
    title.textContent = conversation.title || 'Conversation';

    const preview = document.createElement('span');
    preview.className = 'preview';
    preview.textContent = conversation.preview || 'Start a new message';

    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.innerHTML = `<span>${t(`nav.${modeClassMap[conversation.mode] || 'chat'}`)}</span><span>${new Date(conversation.updatedAt).toLocaleDateString(state.language, { month: 'short', day: 'numeric' })}</span>`;

    button.appendChild(title);
    button.appendChild(preview);
    button.appendChild(meta);
    button.addEventListener('click', () => openConversation(conversation.id));
    elements.threadList.appendChild(button);
  }
}

function renderMessages() {
  const conversation = ensureConversation();
  elements.messages.innerHTML = '';

  if (!conversation.messages.length) {
    elements.hero.classList.remove('hidden');
    elements.messages.appendChild(elements.hero);
    renderFeatures();
    return;
  }

  elements.hero.classList.add('hidden');
  for (const message of conversation.messages) {
    appendMessageElement(message.role, message.text, message.imageUrl, false, message.prompt || '');
  }
}

function renderFeatures() {
  elements.featureGrid.innerHTML = '';
  for (const mode of modeOrder) {
    const card = document.createElement('article');
    card.className = 'feature-card';
    card.dataset.featureCard = mode;

    const title = document.createElement('span');
    title.className = 'title';
    title.dataset.featureTitle = '';
    title.textContent = t(`featureCards.${mode}.title`);

    const desc = document.createElement('span');
    desc.className = 'desc';
    desc.dataset.featureDesc = '';
    desc.textContent = t(`featureCards.${mode}.description`);

    const model = document.createElement('span');
    model.className = 'model-tag';
    model.dataset.featureModel = '';
    model.textContent = featureModels[mode];

    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(model);
    elements.featureGrid.appendChild(card);
  }
}

function renderAll() {
  renderLocaleText();
  renderModeState();
  renderThreads();
  renderMessages();
}

function scrollMessagesToBottom() {
  elements.messages.scrollTop = elements.messages.scrollHeight;
}

function copyMessageText(text, button) {
  navigator.clipboard.writeText(text || '').then(() => {
    const label = button.querySelector('[data-copy-label]');
    if (!label) return;
    const previous = label.textContent;
    label.textContent = 'Copied';
    setTimeout(() => {
      label.textContent = previous;
    }, 1200);
  }).catch(() => {
    appendMessageElement('system', 'Copy failed');
  });
}

function appendMessageElement(role, text, imageUrl, persist = true, imagePrompt = '') {
  const row = document.createElement('div');
  row.className = `msg ${role}`;

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? 'You' : state.assistantName;

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;

  if (role !== 'system') {
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-btn';
    copyBtn.innerHTML = '<span data-copy-label>Copy</span>';
    copyBtn.addEventListener('click', () => copyMessageText(text, copyBtn));
    bubble.appendChild(copyBtn);
  }

  row.appendChild(avatar);
  row.appendChild(bubble);

  if (imageUrl) {
    const image = document.createElement('img');
    image.className = 'msg-image';
    image.src = imageUrl;
    image.alt = text;
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.onerror = () => {
      image.onerror = null;
      image.src = createLocalImagePreview(imagePrompt || text);
    };
    row.appendChild(image);
  }

  elements.messages.appendChild(row);
  scrollMessagesToBottom();

  if (persist) {
    const conversation = ensureConversation();
    conversation.messages.push({ role, text, imageUrl: imageUrl || '', prompt: imagePrompt || '' });
    conversation.preview = role === 'user' ? text.slice(0, 84) : conversation.preview;
    conversation.updatedAt = Date.now();
    if (role === 'user' && conversation.messages.length === 1) {
      conversation.title = text.slice(0, 32) || conversation.title;
    }
    saveConversations();
    renderThreads();
  }
}

function hashString(value) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function escapeXml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createLocalImagePreview(prompt) {
  const safePrompt = escapeXml(prompt || 'image preview');
  const seed = hashString(safePrompt);
  const hue = seed % 360;
  const hue2 = (hue + 42) % 360;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-label="${safePrompt}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="hsl(${hue}, 78%, 16%)" />
          <stop offset="100%" stop-color="hsl(${hue2}, 74%, 27%)" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="40%" r="70%">
          <stop offset="0%" stop-color="rgba(255,255,255,0.26)" />
          <stop offset="100%" stop-color="rgba(255,255,255,0)" />
        </radialGradient>
      </defs>
      <rect width="1024" height="1024" rx="56" fill="url(#bg)" />
      <circle cx="320" cy="280" r="210" fill="url(#glow)" />
      <circle cx="760" cy="740" r="290" fill="rgba(255,255,255,0.07)" />
      <text x="82" y="150" fill="rgba(255,255,255,0.78)" font-family="Arial, sans-serif" font-size="42" font-weight="700">ShahdGPT</text>
      <text x="82" y="310" fill="#ffffff" font-family="Arial, sans-serif" font-size="58" font-weight="700">Image Preview</text>
      <foreignObject x="82" y="370" width="860" height="420">
        <div xmlns="http://www.w3.org/1999/xhtml" style="color:rgba(255,255,255,0.9);font-family:Arial,sans-serif;font-size:40px;line-height:1.35;display:flex;align-items:flex-start;justify-content:flex-start;white-space:normal;overflow:hidden;word-break:break-word;">
          ${safePrompt}
        </div>
      </foreignObject>
    </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

async function createPollinationsImage(prompt) {
  const response = await fetch('/api/image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ prompt }),
    signal: state.abortController?.signal
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error?.error || error?.detail || `HTTP ${response.status}`);
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
}

function resizeComposerInput() {
  const input = elements.composerInput;
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 180)}px`;
}

function showTyping(show) {
  const existing = document.querySelector('[data-typing-row]');
  if (!show) {
    existing?.remove();
    state.typing = false;
    return;
  }

  if (existing) return;
  state.typing = true;

  const row = document.createElement('div');
  row.className = 'msg ai';
  row.dataset.typingRow = 'true';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.textContent = state.assistantName;

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';

  row.appendChild(avatar);
  row.appendChild(bubble);
  elements.messages.appendChild(row);
  scrollMessagesToBottom();
}

function setBusy(isBusy) {
  elements.sendBtn.disabled = isBusy;
  elements.attachBtn.disabled = isBusy;
  document.querySelectorAll('[data-mode-pill], [data-mode-chip], [data-sidebar-toggle]').forEach((button) => {
    button.disabled = isBusy;
  });
}

async function openAIRequest(endpoint, body, responseType = 'json') {
  const response = await fetch(`https://api.openai.com/v1/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${state.apiKey}`
    },
    body: JSON.stringify(body),
    signal: state.abortController?.signal
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error?.error?.message || `HTTP ${response.status}`);
  }

  if (responseType === 'blob') return response.blob();
  return response.json();
}

async function handleChat() {
  const text = elements.composerInput.value.trim();
  if (!text) return;
  if (!state.apiKey) {
    appendMessageElement('system', t('status.missingKey'));
    return;
  }

  appendMessageElement('user', text);
  elements.composerInput.value = '';
  showTyping(true);
  setBusy(true);

  const conversation = ensureConversation();
  state.abortController = new AbortController();

  try {
    const payload = conversation.messages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .map((message) => ({ role: message.role, content: message.text }));

    const data = await openAIRequest('chat/completions', {
      model: featureModels.chat,
      messages: payload,
      max_tokens: 1024
    });

    showTyping(false);
    const reply = data?.choices?.[0]?.message?.content || t('status.noResponse');
    appendMessageElement('ai', reply);
    conversation.messages.push({ role: 'assistant', text: reply, imageUrl: '' });
    conversation.preview = reply.slice(0, 84);
    conversation.updatedAt = Date.now();
    saveConversations();
    renderThreads();
  } catch (error) {
    if (error.name === 'AbortError') return;
    showTyping(false);
    appendMessageElement('ai', `${t('status.apiErrorPrefix')} ${error.message}`);
  } finally {
    state.abortController = null;
    setBusy(false);
  }
}

async function handleImage() {
  const text = elements.composerInput.value.trim();
  if (!text) return;

  appendMessageElement('user', text);
  elements.composerInput.value = '';
  resizeComposerInput();
  setBusy(true);

  try {
    const imageObjectUrl = await createPollinationsImage(text);
    appendMessageElement('ai', t('status.hereYouGo'), imageObjectUrl, true, text);
  } catch (error) {
    appendMessageElement('ai', t('status.hereYouGo'), createLocalImagePreview(text));
  } finally {
    setBusy(false);
  }
}

async function handleVision() {
  const text = elements.composerInput.value.trim();
  if (!text || !state.attachedImage) return;
  if (!state.apiKey) {
    appendMessageElement('system', t('status.missingKey'));
    return;
  }

  appendMessageElement('user', text, state.attachedImage);
  elements.composerInput.value = '';
  showTyping(true);
  setBusy(true);
  state.abortController = new AbortController();

  try {
    const data = await openAIRequest('chat/completions', {
      model: featureModels.vision,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text },
          { type: 'image_url', image_url: { url: state.attachedImage } }
        ]
      }],
      max_tokens: 1024
    });

    showTyping(false);
    appendMessageElement('ai', data?.choices?.[0]?.message?.content || t('status.noResponse'));
  } catch (error) {
    if (error.name === 'AbortError') return;
    showTyping(false);
    appendMessageElement('ai', `${t('status.apiErrorPrefix')} ${error.message}`);
  } finally {
    state.abortController = null;
    setBusy(false);
  }
}

async function handleSpeech() {
  const text = elements.composerInput.value.trim();
  if (!text) return;
  if (!state.apiKey) {
    appendMessageElement('system', t('status.missingKey'));
    return;
  }

  setBusy(true);
  try {
    const blob = await openAIRequest('audio/speech', {
      model: featureModels.speech,
      input: text,
      voice: 'alloy',
      speed: 1,
      response_format: 'mp3'
    }, 'blob');

    const audio = new Audio(URL.createObjectURL(blob));
    audio.play();
    appendMessageElement('user', text);
    appendMessageElement('ai', state.language === 'ar' ? 'تم تشغيل الصوت.' : 'Audio started playing.');
  } catch (error) {
    appendMessageElement('ai', `${t('status.apiErrorPrefix')} ${error.message}`);
  } finally {
    setBusy(false);
  }
}

function handleSend() {
  if (state.mode === 'chat') return handleChat();
  if (state.mode === 'image') return handleImage();
  if (state.mode === 'vision') return handleVision();
  if (state.mode === 'speech') return handleSpeech();
}

function setMode(mode) {
  if (!modeClassMap[mode]) return;
  state.mode = mode;
  const conversation = ensureConversation();
  conversation.mode = mode;
  conversation.updatedAt = Date.now();
  saveConversations();
  renderModeState();
  renderThreads();
  elements.composerInput.placeholder = t('composer')[mode];
  if (mode !== 'vision') {
    clearAttachment();
  }
}

function openConversation(conversationId) {
  state.activeConversationId = conversationId;
  const conversation = ensureConversation();
  state.mode = conversation.mode || 'chat';
  clearTyping();
  renderAll();
}

function clearTyping() {
  document.querySelector('[data-typing-row]')?.remove();
}

function startNewChat() {
  const conversation = createConversation();
  state.conversations.unshift(conversation);
  state.activeConversationId = conversation.id;
  state.mode = 'chat';
  clearAttachment();
  saveConversations();
  renderAll();
  elements.composerInput.focus();
}

function clearAttachment() {
  state.attachedImage = null;
  elements.hiddenFileInput.value = '';
  elements.attachStatus.classList.add('hidden');
  elements.attachLabel.textContent = '';
}

function attachImage(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    appendMessageElement('system', t('status.imageInvalid'));
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    appendMessageElement('system', t('status.imageTooLarge'));
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    state.attachedImage = event.target.result;
    elements.attachStatus.classList.remove('hidden');
    elements.attachLabel.textContent = t('status.attached');
    elements.composerInput.focus();
  };
  reader.readAsDataURL(file);
}

function bindEvents() {
  elements.modeRibbon.addEventListener('click', (event) => {
    const button = event.target.closest('[data-mode-pill]');
    if (!button) return;
    setMode(button.dataset.modePill);
  });

  elements.segmentRow.addEventListener('click', (event) => {
    const button = event.target.closest('[data-mode-chip]');
    if (!button) return;
    setMode(button.dataset.modeChip);
  });

  elements.newChatBtn.addEventListener('click', startNewChat);
  elements.sendBtn.addEventListener('click', handleSend);
  elements.attachBtn.addEventListener('click', () => elements.hiddenFileInput.click());
  elements.attachRemove.addEventListener('click', clearAttachment);
  elements.hiddenFileInput.addEventListener('change', () => attachImage(elements.hiddenFileInput.files?.[0]));
  elements.composerInput.addEventListener('input', resizeComposerInput);
  elements.sidebarToggles.forEach((button) => {
    button.addEventListener('click', toggleSidebar);
  });

  elements.composerInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      clearTyping();
    }
  });
}

function toggleSidebar() {
  state.sidebarCollapsed = !state.sidebarCollapsed;
  saveSidebarPreference();
  renderSidebarState();
}

function seedConversationIfNeeded() {
  if (state.conversations.length) {
    state.activeConversationId = state.conversations[0].id;
    return;
  }
  const conversation = createConversation();
  state.conversations.unshift(conversation);
  state.activeConversationId = conversation.id;
  saveConversations();
}

function init() {
  restoreLanguage();
  seedConversationIfNeeded();
  bindEvents();
  renderFeatures();
  renderSidebarState();
  renderAll();
  elements.composerInput.focus();
}

init();
