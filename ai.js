import { CreateMLCEngine } from "https://esm.run/@mlc-ai/web-llm";

const MODEL_ID = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
const STORAGE_KEY = "study_dashboard_mona_v1";

const startButton = document.getElementById("aiStart");
const clearButton = document.getElementById("aiClear");
const sendButton = document.getElementById("aiSend");
const form = document.getElementById("aiForm");
const input = document.getElementById("aiInput");
const chat = document.getElementById("aiChat");
const status = document.getElementById("aiStatus");
const progress = document.getElementById("aiProgress");
const progressBar = document.getElementById("aiProgressBar");
const progressText = document.getElementById("aiProgressText");

let engine = null;
let loadingPromise = null;
let messages = [];

function setStatus(text, type = "") {
  status.textContent = text;
  status.className = `ai-status ${type}`.trim();
}

function addMessage(text, role = "assistant") {
  const message = document.createElement("div");
  message.className = `ai-message ${role === "user" ? "user-message" : "assistant-message"}`;
  message.textContent = text;
  chat.appendChild(message);
  chat.scrollTop = chat.scrollHeight;
  return message;
}

function clearChat() {
  messages = [];
  chat.replaceChildren();
  addMessage("سلام! أنا مساعدك الدراسي. سوليّني على أي درس، أو طلبي مني تلخيص، اختبار، أو خطة مراجعة.");
}

function getStudyContext() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      lessons: Array.isArray(saved.lessons) ? saved.lessons.slice(0, 20) : [],
      goals: Array.isArray(saved.goals) ? saved.goals.slice(0, 20) : [],
      errors: Array.isArray(saved.errors) ? saved.errors.slice(0, 10) : [],
      notes: typeof saved.notes === "string" ? saved.notes.slice(0, 3000) : ""
    };
  } catch {
    return { lessons: [], goals: [], errors: [], notes: "" };
  }
}

function createSystemPrompt() {
  const context = getStudyContext();
  return `أنت مساعد دراسة ذكي داخل تطبيق LearnSpace. جاوب بالعربية أو الدارجة المغربية حسب لغة المستخدم، وبطريقة واضحة ومشجعة ومختصرة. لا تدعي أنك طبيب أو أستاذ رسمي. إذا كان السؤال دراسيا، شرح الفكرة خطوة بخطوة مع مثال. إذا طلب المستخدم اختبارا، أعط أسئلة متنوعة ولا تكشف الأجوبة إلا في قسم منفصل. استعمل معلومات الطالب الموجودة هنا عندما تكون مفيدة:

الدروس: ${JSON.stringify(context.lessons)}
الأهداف: ${JSON.stringify(context.goals)}
الأخطاء: ${JSON.stringify(context.errors)}
الملاحظات: ${context.notes}

مهم: لا تخترع بيانات غير موجودة، وإذا لم تكن متأكدا قل ذلك بصراحة.`;
}

function setBusy(busy) {
  input.disabled = busy || !engine;
  sendButton.disabled = busy || !engine;
  startButton.disabled = busy;
}

async function startAI() {
  if (engine) {
    input.focus();
    return;
  }
  if (loadingPromise) return loadingPromise;

  if (!("gpu" in navigator)) {
    setStatus("WebGPU ما متاحش", "error");
    addMessage("المتصفح أو الهاتف ديالك ما كيدعمش WebGPU حالياً. جربي Chrome محدّث أو Edge، ومن الأفضل تفتحي الموقع عبر HTTPS.");
    return;
  }

  progress.hidden = false;
  setStatus("كيحمّل...", "loading");
  setBusy(true);

  loadingPromise = CreateMLCEngine(MODEL_ID, {
    initProgressCallback: (info) => {
      const percent = Math.max(0, Math.min(100, Math.round((info.progress || 0) * 100)));
      progressBar.style.width = `${percent}%`;
      progressText.textContent = info.text || `كنحمّل الموديل... ${percent}%`;
    }
  });

  try {
    engine = await loadingPromise;
    messages = [{ role: "system", content: createSystemPrompt() }];
    setStatus("جاهز", "ready");
    progressText.textContent = "المساعد واجد — تقدري تبداي السؤال.";
    input.disabled = false;
    sendButton.disabled = false;
    startButton.textContent = "✅ المساعد خدام";
    input.focus();
  } catch (error) {
    console.error("WebLLM initialization failed:", error);
    setStatus("وقع مشكل", "error");
    addMessage("ما قدرش المساعد يتشغل. تأكدي من الإنترنت، مساحة التخزين، ودعم WebGPU، ومن بعد عاودي المحاولة.");
    setBusy(false);
  } finally {
    loadingPromise = null;
  }
}

async function sendMessage(event) {
  event.preventDefault();
  const text = input.value.trim();
  if (!text || !engine) return;

  input.value = "";
  addMessage(text, "user");
  messages.push({ role: "user", content: text });
  setBusy(true);
  setStatus("كيفكر...", "loading");

  const answerMessage = addMessage("...", "assistant");

  try {
    const reply = await engine.chat.completions.create({
      messages: [
        { role: "system", content: createSystemPrompt() },
        ...messages.slice(-8)
      ],
      temperature: 0.55,
      max_tokens: 600
    });

    const answer = reply.choices?.[0]?.message?.content?.trim() || "ما لقيتش جواب مناسب، عاودي صيغيه بطريقة أخرى.";
    answerMessage.textContent = answer;
    messages.push({ role: "assistant", content: answer });
    setStatus("جاهز", "ready");
  } catch (error) {
    console.error("WebLLM completion failed:", error);
    answerMessage.textContent = "وقع مشكل صغير وأنا كنحاول نجاوب. عاودي السؤال من فضلك.";
    setStatus("جاهز", "ready");
  } finally {
    setBusy(false);
    input.focus();
  }
}

startButton.addEventListener("click", startAI);
clearButton.addEventListener("click", clearChat);
form.addEventListener("submit", sendMessage);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

window.addEventListener("learnspace-ai-prompt", async (event) => {
  const prompt = event.detail?.prompt;
  if (!prompt) return;

  if (!engine) {
    await startAI();
  }

  if (engine) {
    input.value = prompt;
    form.requestSubmit();
  }
});
