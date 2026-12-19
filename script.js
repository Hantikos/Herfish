document.getElementById('year').textContent = new Date().getFullYear();

const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 24);
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

const defaultAnswers = [
  'Это демо-ответ Herfish ✨ В полной версии я обработал бы ваш запрос с помощью ИИ, а пока наслаждайтесь переливающимся дизайном.',
  'Herfish уже готов к вашим вопросам! Это локальное демо, поэтому ответы подобраны заранее — но интерфейс работает по-настоящему.',
  'Отличный вопрос! Пока я демонстрирую возможности сайта: попробуйте спросить «кто ты?» или «привет».',
];

function pickAnswer(question) {
  const q = question.toLowerCase();
  if (/(привет|здравств|добрый|hey|hello)/.test(q)) {
    return 'Привет! Я Herfish ✨ Это демо-версия моего сайта — задайте ещё какой-нибудь вопрос, чтобы посмотреть, как я отвечаю.';
  }
  if (/(кто ты|что ты|твоё имя|твое имя|как тебя)/.test(q)) {
    return 'Я Herfish — демонстрационный ИИ-ассистент. Я живу внутри этой веб-страницы и работаю полностью в вашем браузере: никакие данные никуда не отправляются.';
  }
  if (/(как ты работаешь|как работаешь|как устроен|как устроена)/.test(q)) {
    return 'Я работаю на чистых HTML, CSS и JavaScript без единой зависимости: градиенты — это CSS-анимации, а ответы подбираются локальным скриптом.';
  }
  return defaultAnswers[Math.floor(Math.random() * defaultAnswers.length)];
}

const form = document.getElementById('demo-form');
const input = document.getElementById('demo-input');
const responseBox = document.getElementById('demo-response');
const thinking = document.getElementById('demo-thinking');
const answer = document.getElementById('demo-answer');

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question) return;

  responseBox.hidden = false;
  thinking.hidden = false;
  answer.hidden = true;
  input.value = '';

  setTimeout(() => {
    answer.textContent = pickAnswer(question);
    thinking.hidden = true;
    answer.hidden = false;
  }, 1100);
});
