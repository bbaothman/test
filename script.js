const courseName = document.querySelector("#courseName");
const language = document.querySelector("#language");
const questionCount = document.querySelector("#questionCount");
const cloInput = document.querySelector("#cloInput");
const generateBtn = document.querySelector("#generateBtn");
const gradeBtn = document.querySelector("#gradeBtn");
const quizList = document.querySelector("#quizList");
const quizTitle = document.querySelector("#quizTitle");
const scoreText = document.querySelector("#scoreText");
const cloResults = document.querySelector("#cloResults");
const feedbackBox = document.querySelector("#feedbackBox");
const resultsPanel = document.querySelector("#resultsPanel");
const questionCountPreview = document.querySelector("#questionCountPreview");

let currentQuestions = [];

const arabicTemplates = [
  {
    level: "فهم",
    prompt: "أي عبارة تصف بصورة صحيحة: {clo}؟",
    options: [
      "تطبيق المفهوم في موقف تعليمي واقعي",
      "حفظ المصطلح دون ربطه بسياق",
      "تجاهل البيانات عند اتخاذ القرار",
      "استخدام رأي شخصي فقط"
    ],
    answer: 0
  },
  {
    level: "تطبيق",
    prompt: "إذا أراد الطالب إثبات تحقق هذا المخرج: {clo}، فما أفضل نشاط تقويمي؟",
    options: [
      "مهمة قصيرة تطلب تفسيرا أو حلا مرتبطا بالمخرج",
      "سؤال حضور لا يقيس معرفة المقرر",
      "واجب عام دون معيار تصحيح",
      "نشاط ترفيهي لا يرتبط بالمحتوى"
    ],
    answer: 0
  },
  {
    level: "تحليل",
    prompt: "ما المؤشر الأقوى على وجود ضعف في المخرج التالي: {clo}؟",
    options: [
      "انخفاض أداء الطلاب في الأسئلة المرتبطة بنفس المخرج",
      "ارتفاع عدد صفحات المحاضرة",
      "تغيير موعد الاختبار",
      "استخدام خط مختلف في الشرائح"
    ],
    answer: 0
  },
  {
    level: "تغذية راجعة",
    prompt: "ما التغذية الراجعة الأنسب لطالب لم يتقن: {clo}؟",
    options: [
      "مراجعة المفهوم ثم حل تمرين تطبيقي قصير",
      "إعادة قراءة اسم المقرر فقط",
      "تجاوز المخرج لأنه صعب",
      "الاعتماد على الحفظ دون تدريب"
    ],
    answer: 0
  }
];

const englishTemplates = [
  {
    level: "Understanding",
    prompt: "Which statement best supports this outcome: {clo}?",
    options: [
      "Applying the concept in a realistic learning scenario",
      "Memorizing the term without context",
      "Ignoring data during decisions",
      "Using personal opinion only"
    ],
    answer: 0
  },
  {
    level: "Application",
    prompt: "What is the best assessment task for this outcome: {clo}?",
    options: [
      "A short task requiring an explanation or solution tied to the outcome",
      "An attendance question unrelated to the course",
      "A generic assignment without criteria",
      "An activity unrelated to the content"
    ],
    answer: 0
  }
];

function parseClos(rawText) {
  return rawText
    .split(/\n+/)
    .map((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) return null;
      const parts = trimmed.split(":");
      const code = parts.length > 1 ? parts.shift().trim() : `CLO${index + 1}`;
      return {
        code,
        text: parts.join(":").trim() || trimmed
      };
    })
    .filter(Boolean);
}

function buildQuestions() {
  const clos = parseClos(cloInput.value);
  const templates = language.value === "ar" ? arabicTemplates : englishTemplates;
  const count = Math.max(3, Math.min(Number(questionCount.value) || 6, 12));

  if (!clos.length) {
    quizList.innerHTML = `<p class="feedback-box">أضف مخرج تعلم واحدا على الأقل لإنشاء الاختبار.</p>`;
    return [];
  }

  return Array.from({ length: count }, (_, index) => {
    const clo = clos[index % clos.length];
    const template = templates[index % templates.length];
    const options = rotateOptions(template.options, index);
    const correctText = template.options[template.answer];

    return {
      id: `q-${index + 1}`,
      number: index + 1,
      clo,
      level: template.level,
      prompt: template.prompt.replace("{clo}", clo.text),
      options,
      answer: options.indexOf(correctText)
    };
  });
}

function rotateOptions(options, amount) {
  const shift = amount % options.length;
  return [...options.slice(shift), ...options.slice(0, shift)];
}

function renderQuiz() {
  quizTitle.textContent = courseName.value.trim() || "اختبار مخرجات التعلم";
  questionCountPreview.textContent = questionCount.value || "6";
  currentQuestions = buildQuestions();
  resultsPanel.hidden = true;

  quizList.innerHTML = currentQuestions
    .map((question) => {
      const options = question.options
        .map(
          (option, optionIndex) => `
            <label class="option">
              <input type="radio" name="${question.id}" value="${optionIndex}" />
              <span>${option}</span>
            </label>
          `
        )
        .join("");

      return `
        <article class="question-card" data-question-id="${question.id}">
          <div class="question-meta">
            <span class="tag">سؤال ${question.number}</span>
            <span class="tag clo">${question.clo.code}</span>
            <span class="tag">${question.level}</span>
          </div>
          <p class="question-text">${question.prompt}</p>
          ${options}
          <p class="answer-state" id="${question.id}-state"></p>
        </article>
      `;
    })
    .join("");
}

function gradeQuiz() {
  if (!currentQuestions.length) return;

  let correct = 0;
  const cloMap = new Map();

  currentQuestions.forEach((question) => {
    const selected = document.querySelector(`input[name="${question.id}"]:checked`);
    const selectedValue = selected ? Number(selected.value) : -1;
    const isCorrect = selectedValue === question.answer;
    const state = document.querySelector(`#${question.id}-state`);

    if (!cloMap.has(question.clo.code)) {
      cloMap.set(question.clo.code, { clo: question.clo, correct: 0, total: 0 });
    }

    const cloStat = cloMap.get(question.clo.code);
    cloStat.total += 1;

    if (isCorrect) {
      correct += 1;
      cloStat.correct += 1;
      state.textContent = "إجابة صحيحة";
      state.className = "answer-state correct";
    } else {
      state.textContent = `الإجابة الصحيحة: ${question.options[question.answer]}`;
      state.className = "answer-state incorrect";
    }
  });

  const score = Math.round((correct / currentQuestions.length) * 100);
  scoreText.textContent = `${score}%`;
  renderCloResults([...cloMap.values()]);
  renderFeedback(score, [...cloMap.values()]);
  resultsPanel.hidden = false;
}

function renderCloResults(stats) {
  cloResults.innerHTML = stats
    .map((item) => {
      const percent = Math.round((item.correct / item.total) * 100);
      return `
        <div class="clo-row">
          <strong>${item.clo.code}</strong>
          <div class="meter" aria-label="نسبة إتقان ${item.clo.code}">
            <span style="width: ${percent}%"></span>
          </div>
          <span>${percent}%</span>
        </div>
      `;
    })
    .join("");
}

function renderFeedback(score, stats) {
  const weakClos = stats.filter((item) => item.correct / item.total < 0.7);
  const base =
    score >= 80
      ? "الأداء العام جيد جدا. يمكن الانتقال إلى أسئلة أعلى في مستوى التحليل والتقويم."
      : score >= 60
        ? "الأداء مقبول، لكن يحتاج الطالب إلى تدريب إضافي على المخرجات الأقل إتقانا."
        : "يوصى بإعادة شرح المفاهيم الأساسية وتقديم أنشطة قصيرة قبل إعادة الاختبار.";

  const cloAdvice = weakClos.length
    ? ` ركز المراجعة القادمة على: ${weakClos.map((item) => item.clo.code).join("، ")}.`
    : " جميع المخرجات في مستوى مقبول لهذا الاختبار القصير.";

  feedbackBox.textContent = base + cloAdvice;
}

generateBtn.addEventListener("click", renderQuiz);
gradeBtn.addEventListener("click", gradeQuiz);
questionCount.addEventListener("input", () => {
  questionCountPreview.textContent = questionCount.value || "6";
});

renderQuiz();
