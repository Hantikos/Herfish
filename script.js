import { pipeline } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';

const MODEL_ID = 'onnx-community/Qwen2.5-0.5B-Instruct';
const SYSTEM_PROMPT = 'Ты — Herfish, дружелюбный ИИ-ассистент, работающий локально в браузере пользователя. Отвечай по-русски, кратко и по существу (2–5 предложений), без лишних вступлений.';

const $ = (id) => document.getElementById(id);
const statusDot = $('statusDot');
const statusIdle = $('statusIdle');
const statusLoading = $('statusLoading');
const statusError = $('statusError');
const statusErrorText = $('statusErrorText');
const progressBar = $('progressBar');
const progressText = $('progressText');
const loadModelBtn = $('loadModelBtn');
const retryLoadBtn = $('retryLoadBtn');
const webgpuHint = $('webgpuHint');
const chatMessages = $('chatMessages');
const suggestions = $('suggestions');
const chatForm = $('chatForm');
const chatInput = $('chatInput');
const sendBtn = $('sendBtn');
const clearChatBtn = $('clearChat');

let generator = null;
let generating = false;
let history = [{ role: 'system', content: SYSTEM_PROMPT }];

function setStatusDot(state) {
  statusDot.className = 'status-dot' + (state ? ' ' + state : '');
}

function setInputEnabled(enabled) {
  chatInput.disabled = !enabled;
  sendBtn.disabled = !enabled;
  clearChatBtn.disabled = !enabled || history.length <= 1;
  chatInput.placeholder = enabled ? 'Напишите сообщение…' : (generator ? 'Herfish отвечает…' : 'Загрузите модель, чтобы начать…');
}

function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatText(text) {
  return escapeHtml(text)
    .replaceAll('**', '\u0001')
    .replace(/\u0001([^\u0001]+)\u0001/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replaceAll('\n', '<br>');
}

function renderMessage(role, text) {
  const div = document.createElement('div');
  div.className = 'msg ' + (role === 'user' ? 'msg-user' : 'msg-bot');
  div.innerHTML = formatText(text);
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

function renderError(text) {
  const div = document.createElement('div');
  div.className = 'msg msg-error';
  div.textContent = text;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTyping() {
  const div = document.createElement('div');
  div.className = 'msg msg-bot';
  div.id = 'typingIndicator';
  div.innerHTML = '<span class="typing"><span></span><span></span><span></span></span>';
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideTyping() {
  document.getElementById('typingIndicator')?.remove();
}

function showWelcome() {
  chatMessages.hidden = false;
  suggestions.hidden = false;
  chatMessages.innerHTML = '';
  renderMessage('bot', 'Привет! Я Herfish — нейросеть, запущенная прямо в вашем браузере. О чём поговорим?');
}

const loadedFiles = new Map();

function updateProgress() {
  let loaded = 0;
  let total = 0;
  for (const file of loadedFiles.values()) {
    loaded += file.loaded;
    total += file.total;
  }
  if (total > 0) {
    const pct = Math.min(99, Math.round((loaded / total) * 100));
    progressBar.style.width = pct + '%';
    progressText.textContent = `Загрузка модели… ${pct}% (${(loaded / 1048576).toFixed(0)} из ${(total / 1048576).toFixed(0)} МБ)`;
  }
}

async function loadModel() {
  statusIdle.hidden = true;
  statusError.hidden = true;
  statusLoading.hidden = false;
  setStatusDot('loading');
  loadModelBtn.disabled = true;
  loadedFiles.clear();
  progressBar.style.width = '0%';
  progressText.textContent = 'Загрузка модели… 0%';

  try {
    generator = await pipeline('text-generation', MODEL_ID, {
      device: 'webgpu',
      dtype: 'q4f16',
      progress_callback: (event) => {
        if (event.file && event.total > 0) {
          loadedFiles.set(event.file, { loaded: event.loaded ?? 0, total: event.total });
          updateProgress();
        }
      },
    });
    progressBar.style.width = '100%';
    progressText.textContent = 'Модель готова!';
    setStatusDot('ready');
    statusLoading.hidden = true;
    chatStatusHide();
    showWelcome();
    setInputEnabled(true);
    chatInput.focus();
  } catch (error) {
    console.error(error);
    setStatusDot('error');
    statusLoading.hidden = true;
    statusErrorText.textContent = 'Не удалось загрузить модель: ' + (error.message || error);
    statusError.hidden = false;
    loadModelBtn.disabled = false;
  }
}

function chatStatusHide() {
  $('chatStatus').hidden = true;
}

async function sendMessage(text) {
  if (!generator || generating) return;
  generating = true;
  setInputEnabled(false);
  suggestions.hidden = true;

  history.push({ role: 'user', content: text });
  renderMessage('user', text);
  chatInput.value = '';
  chatInput.style.height = 'auto';
  showTyping();

  const context = [history[0], ...history.slice(1).slice(-6)];

  try {
    const output = await generator(context, { max_new_tokens: 256, temperature: 0.7 });
    const reply = output[0].generated_text.at(-1).content;
    history.push({ role: 'assistant', content: reply });
    hideTyping();
    renderMessage('bot', reply);
  } catch (error) {
    console.error(error);
    history.pop();
    hideTyping();
    renderError('Не удалось получить ответ. Попробуйте отправить сообщение ещё раз.');
  }

  generating = false;
  setInputEnabled(true);
  chatInput.focus();
}

loadModelBtn.addEventListener('click', loadModel);
retryLoadBtn.addEventListener('click', loadModel);

chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (text) sendMessage(text);
});

chatInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});

chatInput.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 140) + 'px';
});

suggestions.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (chip && !chatInput.disabled) sendMessage(chip.dataset.prompt);
});

clearChatBtn.addEventListener('click', () => {
  if (generating) return;
  history = [{ role: 'system', content: SYSTEM_PROMPT }];
  showWelcome();
  setInputEnabled(true);
});

if (!navigator.gpu) {
  webgpuHint.hidden = false;
  loadModelBtn.disabled = true;
  retryLoadBtn.hidden = true;
  statusErrorText.textContent = 'Браузер не поддерживает WebGPU. Откройте сайт в Chrome или Edge версии 113+.';
  statusError.hidden = false;
  statusIdle.hidden = true;
  setStatusDot('error');
}
