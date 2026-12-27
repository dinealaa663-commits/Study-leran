

/* =========================
   YOUTUBE STUDY LIBRARY
========================= */

const YOUTUBE_KEY = "study_dashboard_youtube_v1";
const youtubeTitleInput = document.getElementById("youtubeTitle");
const youtubeUrlInput = document.getElementById("youtubeUrl");
const addYoutubeBtn = document.getElementById("addYoutube");
const youtubeList = document.getElementById("youtubeList");

function loadLocalList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

let youtubeLessons = loadLocalList(YOUTUBE_KEY);

function getYoutubeId(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace("/", "").split("/")[0];
    }
    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname === "/watch") return parsed.searchParams.get("v");
      if (parsed.pathname.startsWith("/shorts/")) return parsed.pathname.split("/")[2];
      if (parsed.pathname.startsWith("/embed/")) return parsed.pathname.split("/")[2];
    }
  } catch {
    return null;
  }
  return null;
}

function renderYoutubeLessons() {
  clearElement(youtubeList);

  youtubeLessons.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "youtube-card";

    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube.com/embed/${encodeURIComponent(item.videoId)}`;
    frame.title = item.title;
    frame.loading = "lazy";
    frame.allowFullscreen = true;

    const body = document.createElement("div");
    body.className = "youtube-card-body";
    body.appendChild(createElement("h3", item.title));

    const actions = document.createElement("div");
    actions.className = "youtube-card-actions";

    const link = document.createElement("a");
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "فتح في YouTube";

    const deleteButton = createButton("حذف", "delete-btn");
    deleteButton.addEventListener("click", () => {
      youtubeLessons.splice(index, 1);
      localStorage.setItem(YOUTUBE_KEY, JSON.stringify(youtubeLessons));
      renderYoutubeLessons();
    });

    actions.append(link, deleteButton);
    body.appendChild(actions);
    card.append(frame, body);
    youtubeList.appendChild(card);
  });
}

addYoutubeBtn.addEventListener("click", () => {
  const title = cleanText(youtubeTitleInput.value, 100);
  const url = cleanText(youtubeUrlInput.value, 500);
  const videoId = getYoutubeId(url);

  if (!title || !videoId) {
    alert("دخلي عنوان ورابط YouTube صحيح.");
    return;
  }

  youtubeLessons.unshift({ title, url, videoId });
  localStorage.setItem(YOUTUBE_KEY, JSON.stringify(youtubeLessons));
  youtubeTitleInput.value = "";
  youtubeUrlInput.value = "";
  renderYoutubeLessons();
});

renderYoutubeLessons();


/* =========================
   GRADE CALCULATOR
========================= */

const GRADES_KEY = "study_dashboard_grades_v1";
const gradeSubjectInput = document.getElementById("gradeSubject");
const gradeValueInput = document.getElementById("gradeValue");
const gradeCoefficientInput = document.getElementById("gradeCoefficient");
const addGradeBtn = document.getElementById("addGrade");
const gradesList = document.getElementById("gradesList");
const gradeAverage = document.getElementById("gradeAverage");
let grades = loadLocalList(GRADES_KEY);

function renderGrades() {
  clearElement(gradesList);
  let weightedTotal = 0;
  let coefficientTotal = 0;

  grades.forEach((grade, index) => {
    weightedTotal += grade.value * grade.coefficient;
    coefficientTotal += grade.coefficient;

    const row = document.createElement("div");
    row.className = "grade-row";
    row.appendChild(createElement("strong", grade.subject));
    row.appendChild(createElement("span", `${grade.value.toFixed(2)} / 20`));
    row.appendChild(createElement("small", `المعامل: ${grade.coefficient}`));

    const deleteButton = createButton("حذف", "delete-btn");
    deleteButton.addEventListener("click", () => {
      grades.splice(index, 1);
      localStorage.setItem(GRADES_KEY, JSON.stringify(grades));
      renderGrades();
    });
    row.appendChild(deleteButton);
    gradesList.appendChild(row);
  });

  const average = coefficientTotal ? weightedTotal / coefficientTotal : 0;
  gradeAverage.textContent = `${average.toFixed(2)} / 20`;
}

addGradeBtn.addEventListener("click", () => {
  const subject = cleanText(gradeSubjectInput.value, 60);
  const value = Number(gradeValueInput.value);
  const coefficient = Number(gradeCoefficientInput.value);

  if (!subject || !Number.isFinite(value) || value < 0 || value > 20 || !Number.isInteger(coefficient) || coefficient < 1 || coefficient > 20) {
    alert("دخلي المادة، نقطة بين 0 و20، ومعامل صحيح.");
    return;
  }

  grades.push({ subject, value, coefficient });
  localStorage.setItem(GRADES_KEY, JSON.stringify(grades));
  gradeSubjectInput.value = "";
  gradeValueInput.value = "";
  gradeCoefficientInput.value = "1";
  renderGrades();
});

renderGrades();


/* =========================
   LOCAL NOTEBOOK
========================= */

const notebookSource = document.getElementById("notebookSource");
const notebookFile = document.getElementById("notebookFile");
const notebookSummarize = document.getElementById("notebookSummarize");
const notebookQuiz = document.getElementById("notebookQuiz");
const notebookStatus = document.getElementById("notebookStatus");

notebookFile.addEventListener("change", () => {
  const file = notebookFile.files && notebookFile.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    notebookSource.value = String(reader.result || "").slice(0, 12000);
    notebookStatus.textContent = `تم تحميل ${file.name}. دابا اختاري تلخيص أو اختبار.`;
  };
  reader.onerror = () => {
    notebookStatus.textContent = "ما قدرناش نقراو الملف.";
  };
  reader.readAsText(file);
});

function sendNotebookToAI(task) {
  const source = notebookSource.value.trim();
  if (!source) {
    notebookStatus.textContent = "لصقي نص الدرس أو حمّلي ملف نصي الأول.";
    return;
  }

  const prompt = task === "quiz"
    ? `اعتمد غير على الدرس التالي وصايب ليا اختبار من 5 أسئلة متنوعة، ثم ضع الأجوبة في قسم مخفي بعنوان الأجوبة.\n\nالدرس:\n${source}`
    : `اعتمد غير على الدرس التالي ولخصو ليا في نقاط واضحة، ثم أعطني 5 كلمات مفتاحية و3 أسئلة للمراجعة.\n\nالدرس:\n${source}`;

  notebookStatus.textContent = "تم إرسال الدرس للمساعد. شغّلي المساعد إذا ما كانش خدام.";
  window.dispatchEvent(new CustomEvent("learnspace-ai-prompt", { detail: { prompt } }));
  document.getElementById("aiAssistant").scrollIntoView({ behavior: "smooth", block: "start" });
}

notebookSummarize.addEventListener("click", () => sendNotebookToAI("summary"));
notebookQuiz.addEventListener("click", () => sendNotebookToAI("quiz"));
