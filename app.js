const number = new Intl.NumberFormat("ar-EG");
const lessons = [...document.querySelectorAll("[data-lesson]")];
const lessonIds = new Set(lessons.map((lesson) => lesson.dataset.lesson));
const storageKey = "sahwa.completed-lessons";
const progress = document.querySelector("#lesson-progress");
const progressLabel = document.querySelector("#progress-label");
const progressNote = document.querySelector("#progress-note");

function readCompletedLessons() {
  try {
    const savedValue = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(savedValue)) {
      return new Set(savedValue.filter((id) => lessonIds.has(id)));
    }
  } catch {
    // The lesson tracker also works when storage is unavailable.
  }
  return new Set();
}

const completed = readCompletedLessons();
const lessonButtons = new Map();

function updateProgress() {
  progress.value = completed.size;
  progressLabel.textContent = `${number.format(completed.size)} من ${number.format(lessons.length)} دروس مكتملة`;
  for (const [id, button] of lessonButtons) {
    const isComplete = completed.has(id);
    button.setAttribute("aria-pressed", String(isComplete));
    button.textContent = isComplete ? "مكتمل ✓" : "سجّل كمكتمل";
  }
}

progress.max = lessons.length;
for (const lesson of lessons) {
  const id = lesson.dataset.lesson;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "complete";
  lesson.querySelector(".lesson-content").append(button);
  lessonButtons.set(id, button);
  button.addEventListener("click", () => {
    if (completed.has(id)) {
      completed.delete(id);
    } else {
      completed.add(id);
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify([...completed]));
    } catch {
      progressNote.textContent = "تقدّمك متاح ما دامت الصفحة مفتوحة.";
    }
    updateProgress();
  });
}
updateProgress();

const menuButton = document.querySelector(".menu-button");
const navigation = document.querySelector("#navigation");
const mobileHeader = matchMedia("(max-width: 760px)");

function closeMenu() {
  navigation.hidden = mobileHeader.matches;
  menuButton.hidden = !mobileHeader.matches;
  menuButton.setAttribute("aria-expanded", "false");
}

menuButton.addEventListener("click", () => {
  navigation.hidden = !navigation.hidden;
  menuButton.setAttribute("aria-expanded", String(!navigation.hidden));
});
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});
document.querySelector(".site-header").addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuButton.focus();
  }
});
mobileHeader.addEventListener("change", closeMenu);
closeMenu();

const questions = [
  {
    text: "ما الذي تراقبه لفهم شعور الحصان؟",
    choices: ["لون شعره", "لغة جسمه والسياق", "طول ذيله"],
    answer: 1,
    explanation: "راقب الأذنين والرأس وتوتّر الجسم معًا."
  },
  {
    text: "كيف تقدّم مهارة جديدة للحصان؟",
    choices: ["في خطوات بسيطة", "بعدة إشارات في اللحظة نفسها", "بإطالة كل جلسة"],
    answer: 0,
    explanation: "قسّم المهارة إلى خطوات، وعزّز الاستجابة الصحيحة في وقتها."
  },
  {
    text: "ماذا تفعل قبل الصعود في أول حصة؟",
    choices: ["أفحص الحذاء فقط", "أصعد وأطلب المساعدة بعد ذلك", "أرتدي خوذة وأطلب من المدرب فحص المعدات"],
    answer: 2,
    explanation: "اضبط خوذتك ودع المدرب يفحص المعدات ويساعدك في الصعود."
  }
];

const quiz = document.querySelector("#quiz-content");
let questionIndex = 0;
let score = 0;

function renderQuestion(focusQuestion = false) {
  const question = questions[questionIndex];
  const form = document.createElement("form");
  const counter = document.createElement("p");
  counter.className = "quiz-count";
  counter.textContent = `سؤال ${number.format(questionIndex + 1)} من ${number.format(questions.length)}`;
  const fieldset = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = question.text;
  legend.tabIndex = -1;
  fieldset.append(legend);
  question.choices.forEach((choice, index) => {
    const label = document.createElement("label");
    label.className = "quiz-choice";
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "answer";
    input.value = String(index);
    label.append(input, document.createTextNode(choice));
    fieldset.append(label);
  });

  const feedback = document.createElement("p");
  feedback.className = "quiz-feedback";
  feedback.setAttribute("role", "status");
  const button = document.createElement("button");
  button.type = "submit";
  button.className = "button quiz-button";
  button.textContent = "تحقّق من الإجابة";
  button.disabled = true;
  let answered = false;
  form.addEventListener("change", () => { button.disabled = false; });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (answered) {
      questionIndex += 1;
      if (questionIndex < questions.length) {
        renderQuestion(true);
      } else {
        renderScore();
      }
      return;
    }
    const selected = new FormData(form).get("answer");
    if (selected === null) return;
    const correct = Number(selected) === question.answer;
    if (correct) score += 1;
    feedback.textContent = `${correct ? "إجابة صحيحة." : "الإجابة الصحيحة هي «" + question.choices[question.answer] + "»."} ${question.explanation}`;
    fieldset.disabled = true;
    answered = true;
    button.textContent = questionIndex + 1 === questions.length ? "اعرض النتيجة" : "السؤال التالي";
  });
  form.append(counter, fieldset, feedback, button);
  quiz.replaceChildren(form);
  if (focusQuestion) legend.focus();
}

function renderScore() {
  const result = document.createElement("p");
  result.className = "quiz-feedback";
  result.tabIndex = -1;
  result.textContent = `أجبت إجابة صحيحة عن ${number.format(score)} من ${number.format(questions.length)} أسئلة.`;
  const restart = document.createElement("button");
  restart.type = "button";
  restart.className = "button quiz-button";
  restart.textContent = "أعد الاختبار";
  restart.addEventListener("click", () => {
    questionIndex = 0;
    score = 0;
    renderQuestion(true);
  });
  quiz.replaceChildren(result, restart);
  result.focus();
}

renderQuestion();
