// ---------- 1. Ссылки на элементы ----------
const cardsContainer = document.getElementById('cards');
const emptyMessage = document.getElementById('emptyMessage');
const searchInput = document.getElementById('search');
const groupSelect = document.getElementById('groupFilter');
const catalogControls = document.getElementById('catalogControls');

const modeCatalogBtn = document.getElementById('modeCatalog');
const modeStudyBtn = document.getElementById('modeStudy');
const modeQuizBtn = document.getElementById('modeQuiz');
const modeRxBtn = document.getElementById('modeRx');

const progressSummary = document.getElementById('progressSummary');
const resetProgressBtn = document.getElementById('resetProgressBtn');

const studySection = document.getElementById('study');
const studyCard = document.getElementById('studyCard');
const studyActions = document.getElementById('studyActions');
const studyProgress = document.getElementById('studyProgress');
const studyRemaining = document.getElementById('studyRemaining');

const quizSection = document.getElementById('quiz');
const quizContent = document.getElementById('quizContent');

const rxSection = document.getElementById('rxTrainer');
const rxContent = document.getElementById('rxContent');
const rxChoiceBtn = document.getElementById('rxChoiceBtn');
const rxTypingBtn = document.getElementById('rxTypingBtn');

// ---------- 2. Прогресс и localStorage ----------
const STORAGE_KEY = 'pharmaCardsProgress';

let progress = {
  mastered: [],
  quizBest: 0,
  rxBest: 0,
  rxTypingBest: 0
};

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.mastered)) progress.mastered = parsed.mastered;
    if (typeof parsed.quizBest === 'number') progress.quizBest = parsed.quizBest;
    if (typeof parsed.rxBest === 'number') progress.rxBest = parsed.rxBest;
    if (typeof parsed.rxTypingBest === 'number') progress.rxTypingBest = parsed.rxTypingBest;
  } catch (error) {
    console.warn('Не удалось прочитать сохранённый прогресс:', error);
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.warn('Не удалось сохранить прогресс:', error);
  }
}

function isMastered(drugId) {
  return progress.mastered.includes(drugId);
}

function markMastered(drugId) {
  if (!isMastered(drugId)) {
    progress.mastered.push(drugId);
    saveProgress();
    updateProgressSummary();
  }
}

function resetProgress() {
  progress.mastered = [];
  progress.quizBest = 0;
  progress.rxBest = 0;
  progress.rxTypingBest = 0;
  saveProgress();
  updateProgressSummary();
}

function updateProgressSummary() {
  const masteredCount = DRUGS.filter(drug => isMastered(drug.id)).length;
  progressSummary.textContent = `Выучено: ${masteredCount} из ${DRUGS.length}`;

  if (
    masteredCount > 0 ||
    progress.quizBest > 0 ||
    progress.rxBest > 0 ||
    progress.rxTypingBest > 0
  ) {
    resetProgressBtn.classList.remove('hidden');
  } else {
    resetProgressBtn.classList.add('hidden');
  }
}

// ---------- 3. Состояние повторения ----------
let studyQueue = [];
let studyTotal = 0;
let isAnswerShown = false;
let studyOnlyUnmastered = true;

// ---------- 4. Состояние теста ----------
let quizQuestions = [];
let quizIndex = 0;
let quizScore = 0;
let quizAnswered = false;
const QUIZ_LENGTH = 10;

// ---------- 5. Состояние тренажёра рецептов ----------
let rxSubMode = 'choice'; // 'choice' или 'typing'

let rxQuestions = [];
let rxIndex = 0;
let rxScore = 0;
let rxAnswered = false;
const RX_LENGTH = 10;

let rxTypeQuestions = [];
let rxTypeIndex = 0;
let rxTypeScore = 0;
let rxTypeAnswered = false;

// ---------- 6. Список групп ----------
function fillGroupFilter() {
  const groups = [...new Set(DRUGS.map(drug => drug.group))].sort();

  groups.forEach(group => {
    const option = document.createElement('option');
    option.value = group;
    option.textContent = group;
    groupSelect.appendChild(option);
  });
}

// ---------- 7. Каталог ----------
function renderCards(drugs) {
  cardsContainer.innerHTML = '';

  if (drugs.length === 0) {
    emptyMessage.classList.remove('hidden');
    return;
  }
  emptyMessage.classList.add('hidden');

  drugs.forEach(drug => {
    const card = document.createElement('article');
    card.className = 'card';
    if (isMastered(drug.id)) card.classList.add('mastered');

    card.innerHTML = `
      <div class="card-image">
        ${drug.image
          ? `<img src="${drug.image}" alt="${drug.name}">`
          : `<span class="no-image">💊</span>`}
      </div>
      <div class="card-body">
        <h2>${drug.name}</h2>
        <p class="group">${drug.group}</p>
        ${isMastered(drug.id) ? `<span class="mastered-badge">✓ Выучено</span>` : ''}
      </div>
    `;

    card.addEventListener('click', () => openCard(drug));
    cardsContainer.appendChild(card);
  });
}

function applyFilters() {
  const query = searchInput.value.toLowerCase().trim();
  const group = groupSelect.value;

  const filtered = DRUGS.filter(drug => {
    const matchesQuery = drug.name.toLowerCase().includes(query);
    const matchesGroup = !group || drug.group === group;
    return matchesQuery && matchesGroup;
  });

  renderCards(filtered);
}

function openCard(drug) {
  const modal = document.getElementById('modal');
  const body = document.getElementById('modalBody');

  body.innerHTML = `
    <h2>${drug.name}</h2>
    <p class="group">${drug.group}</p>

    ${drug.pharmacodynamics ? `
      <h3>Фармакодинамика</h3>
      <p>${drug.pharmacodynamics}</p>
    ` : ''}

    ${drug.pharmacokinetics ? `
      <h3>Фармакокинетика</h3>
      <p>${drug.pharmacokinetics}</p>
    ` : ''}

    <h3>Показания</h3>
    <ul>${drug.indications.map(i => `<li>${i}</li>`).join('')}</ul>

    <h3>Противопоказания</h3>
    <ul>${drug.contraindications.map(c => `<li>${c}</li>`).join('')}</ul>

    <h3>Рецепт</h3>
    <pre class="prescription">${drug.prescription}</pre>
  `;

  modal.classList.remove('hidden');
  document.body.classList.add('modal-open');
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  document.body.classList.remove('modal-open');
}

// ---------- 8. Утилиты ----------
function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRandomDistractors(allValues, correctValue, count = 3) {
  const candidates = [...new Set(allValues)].filter(v => v !== correctValue);
  return shuffle(candidates).slice(0, count);
}

// «Прощающая» нормализация рецепта
function normalizeRx(text) {
  return text
    .toLowerCase()
    .replace(/[–—−]/g, '-')     // все тире → обычный дефис
    .replace(/ё/g, 'е')
    .replace(/,/g, '.')         // запятая в числах = точка
    .replace(/№/g, 'n')         // № = N
    .replace(/[.:;,()]/g, '')   // убираем мелкую пунктуацию
    .replace(/\s+/g, '');       // убираем все пробелы и переносы
}

// ---------- 9. Повторение ----------
function startStudy(reviewAll = false) {
  studyOnlyUnmastered = !reviewAll;

  if (reviewAll) {
    studyQueue = shuffle(DRUGS);
  } else {
    studyQueue = shuffle(DRUGS.filter(drug => !isMastered(drug.id)));
  }

  studyTotal = studyQueue.length;
  isAnswerShown = false;
  renderStudy();
}

function renderStudy() {
  if (studyTotal === 0 && studyQueue.length === 0 && studyOnlyUnmastered) {
    studyProgress.textContent = '';
    studyRemaining.textContent = '';
    studyCard.className = 'study-card front';
    studyCard.innerHTML = `
      <h2>Все препараты уже выучены 🎉</h2>
      <p class="study-hint">Ты отметила все карточки как «Знаю». Можно повторить всё заново или сбросить прогресс.</p>
    `;
    studyActions.innerHTML = `
      <button class="btn btn-primary" id="reviewAllBtn">Повторить всё ещё раз</button>
      <button class="btn btn-secondary" id="resetAndStudyBtn">Сбросить прогресс</button>
    `;
    document.getElementById('reviewAllBtn').addEventListener('click', () => startStudy(true));
    document.getElementById('resetAndStudyBtn').addEventListener('click', () => {
      resetProgress();
      applyFilters();
      startStudy(false);
    });
    return;
  }

  if (studyQueue.length === 0) {
    studyProgress.textContent = `Повторено: ${studyTotal} / ${studyTotal}`;
    studyRemaining.textContent = '';
    studyCard.className = 'study-card front';
    studyCard.innerHTML = `
      <h2>🎉 Сессия завершена!</h2>
      <p class="study-hint">${studyOnlyUnmastered
        ? 'Ты отметила все карточки как «Знаю».'
        : 'Ты просмотрела все карточки ещё раз.'}</p>
    `;
    studyActions.innerHTML = `
      <button class="btn btn-primary" id="restartStudy">Повторить всё ещё раз</button>
      <button class="btn btn-secondary" id="backToCatalog">В каталог</button>
    `;
    document.getElementById('restartStudy').addEventListener('click', () => startStudy(true));
    document.getElementById('backToCatalog').addEventListener('click', () => setMode('catalog'));
    return;
  }

  const drug = studyQueue[0];
  const masteredInSession = studyTotal - studyQueue.length;

  studyProgress.textContent = `В сессии: ${masteredInSession} / ${studyTotal}`;
  studyRemaining.textContent = `Осталось: ${studyQueue.length}`;

  if (!isAnswerShown) {
    studyCard.className = 'study-card front';
    studyCard.innerHTML = `
      <p class="study-hint" style="margin-top:0">Препарат</p>
      <h2>${drug.name}</h2>
      <p class="study-hint">Вспомни группу, показания, противопоказания и рецепт</p>
    `;

    studyActions.innerHTML = `
      <button class="btn btn-primary" id="showAnswerBtn">Показать ответ</button>
    `;

    document.getElementById('showAnswerBtn').addEventListener('click', () => {
      isAnswerShown = true;
      renderStudy();
    });

    studyCard.addEventListener('click', () => {
      isAnswerShown = true;
      renderStudy();
    }, { once: true });

  } else {
    studyCard.className = 'study-card back';
    studyCard.innerHTML = `
      <h2>${drug.name}</h2>
      <p class="group">${drug.group}</p>

      ${drug.pharmacodynamics ? `
        <h3>Фармакодинамика</h3>
        <p>${drug.pharmacodynamics}</p>
      ` : ''}

      ${drug.pharmacokinetics ? `
        <h3>Фармакокинетика</h3>
        <p>${drug.pharmacokinetics}</p>
      ` : ''}

      <h3>Показания</h3>
      <ul>${drug.indications.map(i => `<li>${i}</li>`).join('')}</ul>

      <h3>Противопоказания</h3>
      <ul>${drug.contraindications.map(c => `<li>${c}</li>`).join('')}</ul>

      <h3>Рецепт</h3>
      <pre class="prescription">${drug.prescription}</pre>
    `;

    studyActions.innerHTML = `
      <button class="btn btn-unknown" id="dontKnowBtn">Не знаю</button>
      <button class="btn btn-primary" id="knowBtn">Знаю</button>
    `;

    document.getElementById('dontKnowBtn').addEventListener('click', () => {
      const moved = studyQueue.shift();
      studyQueue.push(moved);
      isAnswerShown = false;
      renderStudy();
    });

    document.getElementById('knowBtn').addEventListener('click', () => {
      markMastered(drug.id);
      studyQueue.shift();
      isAnswerShown = false;
      renderStudy();
    });
  }
}

// ---------- 10. Тест ----------
function generateQuizQuestions(count) {
  const pickedDrugs = shuffle(DRUGS).slice(0, Math.min(count, DRUGS.length));
  const allNames = DRUGS.map(d => d.name);
  const allGroups = DRUGS.map(d => d.group);

  return pickedDrugs.map(drug => {
    const type = Math.floor(Math.random() * 3);

    if (type === 0) {
      const distractors = getRandomDistractors(allGroups, drug.group);
      return {
        question: `К какой группе относится препарат «${drug.name}»?`,
        options: shuffle([drug.group, ...distractors]),
        correct: drug.group
      };
    }

    if (type === 1) {
      const distractors = getRandomDistractors(allNames, drug.name);
      return {
        question: `Какой препарат относится к группе «${drug.group}»?`,
        options: shuffle([drug.name, ...distractors]),
        correct: drug.name
      };
    }

    const distractors = getRandomDistractors(allNames, drug.name);
    return {
      question: `Определи препарат по рецепту:`,
      prescriptionText: drug.prescription,
      options: shuffle([drug.name, ...distractors]),
      correct: drug.name
    };
  });
}

function startQuiz() {
  quizQuestions = generateQuizQuestions(QUIZ_LENGTH);
  quizIndex = 0;
  quizScore = 0;
  quizAnswered = false;
  renderQuiz();
}

function renderQuiz() {
  if (quizIndex >= quizQuestions.length) {
    renderQuizResult();
    return;
  }

  const q = quizQuestions[quizIndex];

  quizContent.innerHTML = `
    <div class="quiz-top">
      <span>Вопрос ${quizIndex + 1} из ${quizQuestions.length}</span>
      <span>Правильно: ${quizScore}</span>
      <span>Лучший результат: ${progress.quizBest}</span>
    </div>
    <div class="quiz-card">
      <div class="quiz-question">
        ${q.question}
        ${q.prescriptionText ? `<span class="quiz-prescription">${q.prescriptionText}</span>` : ''}
      </div>
      <div class="quiz-options" id="quizOptions"></div>
      <div id="quizFeedback"></div>
      <div class="quiz-next-wrap" id="quizNextWrap"></div>
    </div>
  `;

  const optionsWrap = document.getElementById('quizOptions');

  q.options.forEach(option => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option';
    btn.type = 'button';
    btn.textContent = option;
    btn.addEventListener('click', () => handleQuizAnswer(btn, option, q));
    optionsWrap.appendChild(btn);
  });
}

function handleQuizAnswer(clickedBtn, chosenValue, question) {
  if (quizAnswered) return;
  quizAnswered = true;

  const isCorrect = chosenValue === question.correct;
  const allButtons = document.querySelectorAll('.quiz-option');

  allButtons.forEach(btn => {
    btn.disabled = true;
    if (btn.textContent === question.correct) btn.classList.add('correct');
  });

  if (isCorrect) {
    quizScore++;
    clickedBtn.classList.add('correct');
  } else {
    clickedBtn.classList.add('wrong');
  }

  const feedback = document.getElementById('quizFeedback');
  feedback.className = `quiz-feedback ${isCorrect ? 'success' : 'error'}`;
  feedback.textContent = isCorrect
    ? 'Верно!'
    : `Неверно. Правильный ответ: ${question.correct}`;

  const nextWrap = document.getElementById('quizNextWrap');
  const nextBtn = document.createElement('button');
  nextBtn.className = 'btn btn-primary';
  nextBtn.textContent =
    quizIndex === quizQuestions.length - 1 ? 'Показать результат' : 'Следующий вопрос';

  nextBtn.addEventListener('click', () => {
    quizIndex++;
    quizAnswered = false;
    renderQuiz();
  });

  nextWrap.appendChild(nextBtn);
}

function renderQuizResult() {
  const total = quizQuestions.length;
  const percent = Math.round((quizScore / total) * 100);

  if (quizScore > progress.quizBest) {
    progress.quizBest = quizScore;
    saveProgress();
    updateProgressSummary();
  }

  let message = 'Стоит повторить тему ещё раз.';
  if (percent === 100) message = 'Идеально! Все ответы верные.';
  else if (percent >= 80) message = 'Отличный результат!';
  else if (percent >= 60) message = 'Неплохо, но есть что подтянуть.';

  quizContent.innerHTML = `
    <div class="quiz-card">
      <div class="quiz-result">
        <h2>Тест завершён</h2>
        <div class="score">${quizScore} / ${total}</div>
        <p>${message} (${percent}%)</p>
        <p>Лучший результат: ${progress.quizBest} из ${QUIZ_LENGTH}</p>
        <div class="quiz-result-actions">
          <button class="btn btn-primary" id="restartQuiz">Пройти ещё раз</button>
          <button class="btn btn-secondary" id="quizToCatalog">В каталог</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('restartQuiz').addEventListener('click', startQuiz);
  document.getElementById('quizToCatalog').addEventListener('click', () => setMode('catalog'));
}

// ---------- 11. Тренажёр: выбор варианта ----------
function generateRxQuestions(count) {
  const pickedDrugs = shuffle(DRUGS).slice(0, Math.min(count, DRUGS.length));

  return pickedDrugs.map(drug => {
    const direction = Math.random() < 0.5 ? 'toRx' : 'toName';
    const otherDrugs = shuffle(DRUGS.filter(d => d.id !== drug.id)).slice(0, 3);

    if (direction === 'toRx') {
      const options = shuffle([
        { value: drug.id, text: drug.prescription },
        ...otherDrugs.map(d => ({ value: d.id, text: d.prescription }))
      ]);

      return {
        direction,
        question: `Выбери правильный рецепт для препарата «${drug.name}»`,
        group: drug.group,
        options,
        correctValue: drug.id,
        correctText: drug.prescription
      };
    }

    const options = shuffle([
      { value: drug.id, text: drug.name },
      ...otherDrugs.map(d => ({ value: d.id, text: d.name }))
    ]);

    return {
      direction,
      question: 'Определи препарат по рецепту:',
      prescriptionText: drug.prescription,
      options,
      correctValue: drug.id,
      correctText: drug.name
    };
  });
}

function startRxChoice() {
  rxQuestions = generateRxQuestions(RX_LENGTH);
  rxIndex = 0;
  rxScore = 0;
  rxAnswered = false;
  renderRxChoice();
}

function renderRxChoice() {
  if (rxIndex >= rxQuestions.length) {
    renderRxChoiceResult();
    return;
  }

  const q = rxQuestions[rxIndex];
  const isToRx = q.direction === 'toRx';

  rxContent.innerHTML = `
    <div class="quiz-top">
      <span>Вопрос ${rxIndex + 1} из ${rxQuestions.length}</span>
      <span>Правильно: ${rxScore}</span>
      <span>Лучший результат: ${progress.rxBest}</span>
    </div>
    <div class="quiz-card">
      <span class="rx-badge">${isToRx ? 'Название → рецепт' : 'Рецепт → название'}</span>
      <div class="quiz-question">
        ${q.question}
        ${!isToRx && q.prescriptionText
          ? `<span class="quiz-prescription">${q.prescriptionText}</span>`
          : ''}
        ${isToRx
          ? `<span style="display:block;font-weight:400;font-size:15px;color:#4b5563;margin-top:6px;">Группа: ${q.group}</span>`
          : ''}
      </div>
      <div class="quiz-options" id="rxOptions"></div>
      <div id="rxFeedback"></div>
      <div class="quiz-next-wrap" id="rxNextWrap"></div>
    </div>
  `;

  const optionsWrap = document.getElementById('rxOptions');

  q.options.forEach(option => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option' + (isToRx ? ' is-prescription' : '');
    btn.type = 'button';
    btn.textContent = option.text;
    btn.dataset.value = option.value;
    btn.addEventListener('click', () => handleRxChoice(btn, option.value, q));
    optionsWrap.appendChild(btn);
  });
}

function handleRxChoice(clickedBtn, chosenValue, question) {
  if (rxAnswered) return;
  rxAnswered = true;

  const isCorrect = chosenValue === question.correctValue;
  const allButtons = rxContent.querySelectorAll('.quiz-option');

  allButtons.forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.value === question.correctValue) btn.classList.add('correct');
  });

  if (isCorrect) {
    rxScore++;
    clickedBtn.classList.add('correct');
  } else {
    clickedBtn.classList.add('wrong');
  }

  const feedback = document.getElementById('rxFeedback');
  feedback.className = `quiz-feedback ${isCorrect ? 'success' : 'error'}`;
  feedback.textContent = isCorrect
    ? 'Верно!'
    : `Неверно. Правильный ответ: ${question.correctText}`;

  const nextWrap = document.getElementById('rxNextWrap');
  const nextBtn = document.createElement('button');
  nextBtn.className = 'btn btn-primary';
  nextBtn.textContent =
    rxIndex === rxQuestions.length - 1 ? 'Показать результат' : 'Следующий вопрос';

  nextBtn.addEventListener('click', () => {
    rxIndex++;
    rxAnswered = false;
    renderRxChoice();
  });

  nextWrap.appendChild(nextBtn);
}

function renderRxChoiceResult() {
  const total = rxQuestions.length;
  const percent = Math.round((rxScore / total) * 100);

  if (rxScore > progress.rxBest) {
    progress.rxBest = rxScore;
    saveProgress();
    updateProgressSummary();
  }

  let message = 'Рецепты стоит повторить ещё раз.';
  if (percent === 100) message = 'Идеально! Все рецепты верные.';
  else if (percent >= 80) message = 'Отличный результат!';
  else if (percent >= 60) message = 'Неплохо, но есть что подтянуть.';

  rxContent.innerHTML = `
    <div class="quiz-card">
      <div class="quiz-result">
        <h2>Тренажёр (выбор варианта) завершён</h2>
        <div class="score">${rxScore} / ${total}</div>
        <p>${message} (${percent}%)</p>
        <p>Лучший результат: ${progress.rxBest} из ${RX_LENGTH}</p>
        <div class="quiz-result-actions">
          <button class="btn btn-primary" id="restartRxChoice">Пройти ещё раз</button>
          <button class="btn btn-secondary" id="rxChoiceToCatalog">В каталог</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('restartRxChoice').addEventListener('click', startRxChoice);
  document.getElementById('rxChoiceToCatalog').addEventListener('click', () => setMode('catalog'));
}

// ---------- 12. Тренажёр: ввод рецепта ----------
function generateRxTypingQuestions(count) {
  return shuffle(DRUGS)
    .slice(0, Math.min(count, DRUGS.length))
    .map(drug => ({
      drug,
      correctText: drug.prescription,
      normalized: normalizeRx(drug.prescription),
      hintLine: drug.prescription.split('\n')[0]
    }));
}

function startRxTyping() {
  rxTypeQuestions = generateRxTypingQuestions(RX_LENGTH);
  rxTypeIndex = 0;
  rxTypeScore = 0;
  rxTypeAnswered = false;
  renderRxTyping();
}

function renderRxTyping() {
  if (rxTypeIndex >= rxTypeQuestions.length) {
    renderRxTypingResult();
    return;
  }

  const q = rxTypeQuestions[rxTypeIndex];

  rxContent.innerHTML = `
    <div class="quiz-top">
      <span>Вопрос ${rxTypeIndex + 1} из ${rxTypeQuestions.length}</span>
      <span>Правильно: ${rxTypeScore}</span>
      <span>Лучший результат: ${progress.rxTypingBest}</span>
    </div>
    <div class="quiz-card">
      <span class="rx-badge">Ввод рецепта</span>
      <div class="quiz-question">
        Напиши рецепт для препарата «${q.drug.name}»
        <span style="display:block;font-weight:400;font-size:15px;color:#4b5563;margin-top:6px;">
          Группа: ${q.drug.group}
        </span>
      </div>

      <button type="button" class="rx-hint-btn" id="rxHintBtn">Показать подсказку (первая строка)</button>
      <div id="rxHintBox"></div>

      <textarea
        id="rxInput"
        class="rx-textarea"
        placeholder="Rp.: ...&#10;D.S.: ..."
        spellcheck="false"
      ></textarea>

      <div class="quiz-next-wrap" id="rxCheckWrap" style="justify-content:flex-start;">
        <button class="btn btn-primary" id="rxCheckBtn">Проверить</button>
      </div>

      <div id="rxFeedback"></div>
      <div id="rxCorrectBlock"></div>
      <div class="quiz-next-wrap" id="rxTypingNextWrap"></div>
    </div>
  `;

  const hintBtn = document.getElementById('rxHintBtn');
  const hintBox = document.getElementById('rxHintBox');

  hintBtn.addEventListener('click', () => {
    hintBox.innerHTML = `
      <div class="rx-hint">
        Первая строка рецепта:
        <pre>${q.hintLine}</pre>
      </div>
    `;
    hintBtn.disabled = true;
    hintBtn.style.opacity = '0.5';
  });

  const checkBtn = document.getElementById('rxCheckBtn');
  const input = document.getElementById('rxInput');

  checkBtn.addEventListener('click', () => {
    if (rxTypeAnswered) return;

    const userText = input.value.trim();
    if (!userText) {
      input.focus();
      return;
    }

    rxTypeAnswered = true;
    input.disabled = true;
    checkBtn.disabled = true;
    hintBtn.disabled = true;

    const isCorrect = normalizeRx(userText) === q.normalized;

    if (isCorrect) {
      rxTypeScore++;
    }

    const feedback = document.getElementById('rxFeedback');
    feedback.className = `quiz-feedback ${isCorrect ? 'success' : 'error'}`;
    feedback.textContent = isCorrect
      ? 'Верно! Рецепт совпал с эталоном (с учётом нормализации).'
      : 'Неверно. Посмотри правильный вариант ниже.';

    const correctBlock = document.getElementById('rxCorrectBlock');
    correctBlock.innerHTML = `
      <div class="rx-correct-block">
        <div class="rx-correct-label">Правильный рецепт:</div>
        <pre class="prescription">${q.correctText}</pre>
      </div>
    `;

    const nextWrap = document.getElementById('rxTypingNextWrap');
    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn btn-primary';
    nextBtn.textContent =
      rxTypeIndex === rxTypeQuestions.length - 1 ? 'Показать результат' : 'Следующий вопрос';

    nextBtn.addEventListener('click', () => {
      rxTypeIndex++;
      rxTypeAnswered = false;
      renderRxTyping();
    });

    nextWrap.appendChild(nextBtn);
  });
}

function renderRxTypingResult() {
  const total = rxTypeQuestions.length;
  const percent = Math.round((rxTypeScore / total) * 100);

  if (rxTypeScore > progress.rxTypingBest) {
    progress.rxTypingBest = rxTypeScore;
    saveProgress();
    updateProgressSummary();
  }

  let message = 'Рецепты стоит повторить ещё раз.';
  if (percent === 100) message = 'Идеально! Все рецепты написаны верно.';
  else if (percent >= 80) message = 'Отличный результат!';
  else if (percent >= 60) message = 'Неплохо, но есть что подтянуть.';

  rxContent.innerHTML = `
    <div class="quiz-card">
      <div class="quiz-result">
        <h2>Тренажёр (ввод рецепта) завершён</h2>
        <div class="score">${rxTypeScore} / ${total}</div>
        <p>${message} (${percent}%)</p>
        <p>Лучший результат: ${progress.rxTypingBest} из ${RX_LENGTH}</p>
        <div class="quiz-result-actions">
          <button class="btn btn-primary" id="restartRxTyping">Пройти ещё раз</button>
          <button class="btn btn-secondary" id="rxTypingToCatalog">В каталог</button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('restartRxTyping').addEventListener('click', startRxTyping);
  document.getElementById('rxTypingToCatalog').addEventListener('click', () => setMode('catalog'));
}

// ---------- 13. Переключение подрежимов рецептов ----------
function setRxSubMode(subMode) {
  rxSubMode = subMode;

  if (subMode === 'choice') {
    rxChoiceBtn.classList.add('active');
    rxTypingBtn.classList.remove('active');
    startRxChoice();
  } else {
    rxTypingBtn.classList.add('active');
    rxChoiceBtn.classList.remove('active');
    startRxTyping();
  }
}

// ---------- 14. Переключение основных режимов ----------
function setMode(mode) {
  modeCatalogBtn.classList.remove('active');
  modeStudyBtn.classList.remove('active');
  modeQuizBtn.classList.remove('active');
  modeRxBtn.classList.remove('active');

  catalogControls.classList.add('hidden');
  cardsContainer.classList.add('hidden');
  emptyMessage.classList.add('hidden');
  studySection.classList.add('hidden');
  quizSection.classList.add('hidden');
  rxSection.classList.add('hidden');

  if (mode === 'catalog') {
    modeCatalogBtn.classList.add('active');
    catalogControls.classList.remove('hidden');
    cardsContainer.classList.remove('hidden');
    applyFilters();
  } else if (mode === 'study') {
    modeStudyBtn.classList.add('active');
    studySection.classList.remove('hidden');
    startStudy(false);
  } else if (mode === 'quiz') {
    modeQuizBtn.classList.add('active');
    quizSection.classList.remove('hidden');
    startQuiz();
  } else if (mode === 'rx') {
    modeRxBtn.classList.add('active');
    rxSection.classList.remove('hidden');
    setRxSubMode(rxSubMode);
  }
}

// ---------- 15. Слушатели ----------
searchInput.addEventListener('input', applyFilters);
groupSelect.addEventListener('change', applyFilters);

modeCatalogBtn.addEventListener('click', () => setMode('catalog'));
modeStudyBtn.addEventListener('click', () => setMode('study'));
modeQuizBtn.addEventListener('click', () => setMode('quiz'));
modeRxBtn.addEventListener('click', () => setMode('rx'));

rxChoiceBtn.addEventListener('click', () => setRxSubMode('choice'));
rxTypingBtn.addEventListener('click', () => setRxSubMode('typing'));

resetProgressBtn.addEventListener('click', () => {
  const confirmed = confirm('Сбросить весь сохранённый прогресс?');
  if (!confirmed) return;

  resetProgress();
  applyFilters();
});

document.getElementById('modalClose').addEventListener('click', closeModal);

document.getElementById('modal').addEventListener('click', (event) => {
  if (event.target.id === 'modal') closeModal();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

// ---------- 16. Запуск ----------
loadProgress();
fillGroupFilter();
updateProgressSummary();
renderCards(DRUGS);