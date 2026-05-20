const EMOTION_CONFIG = {
  joy:      { hue: 45,  label: "joy",      color: "#f5c842" },
  sadness:  { hue: 215, label: "sadness",      color: "#5b9bd5" },
  anger:    { hue: 355, label: "anger",       color: "#e05a5a" },
  fear:     { hue: 275, label: "fear",      color: "#a87fe8" },
  surprise: { hue: 165, label: "surprise", color: "#4ecba5" },
  disgust:  { hue: 110, label: "disgust",      color: "#7ec34d" },
  neutral:  { hue: 200, label: "neutral",   color: "#7a8a9a" },
};

// ── CANVAS ──────────────────────────────────────────────
const canvas = document.getElementById("canvas-bg");
const ctx = canvas.getContext("2d");
let animFrame;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function drawBlob(ctx, x, y, r, vertices, sharpness, rotation, hue, score) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  
  const points = [];
  for (let i = 0; i < vertices; i++) {
    const angle = (i / vertices) * Math.PI * 2;
    const radiusVariation = r * (0.7 + 0.3 * Math.sin(angle * sharpness + rotation * 3));
    points.push({
      x: Math.cos(angle) * radiusVariation,
      y: Math.sin(angle) * radiusVariation,
    });
  }
  
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];
    const cp1x = p1.x + (p2.x - p1.x) * 0.2;
    const cp1y = p1.y + (p2.y - p1.y) * 0.2;
    const cp2x = p2.x - (p2.x - p1.x) * 0.2;
    const cp2y = p2.y - (p2.y - p1.y) * 0.2;
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
  ctx.closePath();
  
  const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  grd.addColorStop(0, `hsla(${hue},80%,65%,${0.25 + score*0.15})`);
  grd.addColorStop(0.6, `hsla(${hue},70%,45%,${0.15 + score*0.1})`);
  grd.addColorStop(1, `hsla(${hue},60%,30%,0)`);
  ctx.fillStyle = grd;
  ctx.fill();
  ctx.restore();
}

function startAnimation(emotions) {
  if (animFrame) cancelAnimationFrame(animFrame);
  orbs = [];
  
  // Get all emotions sorted by score
  const sorted = [...emotions].sort((a,b) => b.score - a.score);
  const dominant = sorted[0];
  
  // Get emotions with significant scores (>10% or top 3)
  const significant = sorted.filter(e => e.score > 0.1).slice(0, 3);
  
  const cfg = EMOTION_CONFIG[dominant.label] || EMOTION_CONFIG.neutral;
  
  // Shape based on dominant emotion
  let sharpness = 3;
  if (dominant.label === "anger") sharpness = 8;
  else if (dominant.label === "joy" || dominant.label === "sadness") sharpness = 1;
  else if (dominant.label === "fear") sharpness = 5;
  else if (dominant.label === "surprise") sharpness = 4;
  
  const vertices = dominant.label === "anger" ? 8 : dominant.label === "joy" ? 24 : 16;
  const rotationSpeed = 0.002 + dominant.score * 0.008;
  
  canvas.classList.add("visible");
  let t = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const pulse = Math.sin(t * 0.03) * 40;
    const baseR = 120 + dominant.score * 180 + pulse;
    const rotation = t * rotationSpeed;
    const drift = Math.sin(t * 0.008) * 50;
    
    // Draw multiple blobs for mixed emotions
    significant.forEach((emotion, index) => {
      const emotionCfg = EMOTION_CONFIG[emotion.label] || EMOTION_CONFIG.neutral;
      const offsetX = significant.length > 1 ? Math.cos((index / significant.length) * Math.PI * 2) * 60 : 0;
      const offsetY = significant.length > 1 ? Math.sin((index / significant.length) * Math.PI * 2) * 60 : 0;
      
      drawBlob(
        ctx,
        canvas.width / 2 + drift + offsetX,
        canvas.height * 0.45 + offsetY,
        baseR * (emotion.score / dominant.score),
        vertices,
        sharpness,
        rotation + index * 0.5,
        emotionCfg.hue,
        emotion.score
      );
    });
    
    t++;
    animFrame = requestAnimationFrame(draw);
  }
  draw();
}

// ── HUGGINGFACE ──────────────────────────────────────────
async function fetchEmotions(text) {
  const hfToken = document.getElementById("hf-token-input").value.trim();
  if (!hfToken) throw new Error("HuggingFace token is required. Please enter it in the field above.");
  const res = await fetch("/api/emotions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, token: hfToken }),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data[0];
}

// ── GEMINI API (streaming) ───────────────────────────────
async function fetchAdviceStream(emotions, apiKey, userText) {
  const dominant = [...emotions].sort((a,b) => b.score - a.score)[0];
  const summary = emotions
    .map(e => `${EMOTION_CONFIG[e.label]?.label || e.label}: ${Math.round(e.score * 100)}%`)
    .join(", ");

  const prompt = `The user wrote: "${userText}"

Emotion analysis shows: ${summary}.
Dominant emotion: ${EMOTION_CONFIG[dominant.label]?.label || dominant.label} (${Math.round(dominant.score * 100)}%).

Write a short, warm tip in English (2-3 sentences). Suggest a concrete exercise tailored to this emotion — e.g., breathing technique, movement, activity. Speak directly to the person, in second person. Be empathetic and calm.`;

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?alt=sse`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 500,
      },
    }),
  });

  if (!res.ok) throw new Error(`Gemini error: ${res.status}`);
  return res.body.getReader();
}

// ── FALLBACK (without API key) ────────────────────────────────
function getFallbackAdvice(emotions) {
  const dom = [...emotions].sort((a,b) => b.score - a.score)[0];
  const s = dom.score;
  const advices = {
    anger: s > 0.5
      ? "You feel a lot of tension — that's normal. Try to slowly exhale through your mouth, counting to 6. Repeat 3 times and feel your body start to relax."
      : "You have some frustration in you. Stand up, stretch, and take a few deep breaths in through your nose, out through your mouth.",
    sadness: s > 0.5
      ? "Allow yourself to feel what you're feeling — sadness is important. Put your hand on your heart, take a slow breath, and remind yourself of one small thing you're grateful for."
      : "A bit of sadness today. Make yourself some tea, sit comfortably, and just be for a while.",
    fear: s > 0.4
      ? "Fear is a signal that something matters to you. Try the 4-7-8 technique: breathe in 4 seconds, hold 7, exhale 8. Repeat twice."
      : "You feel a bit anxious. Focus on 5 things you can see right now — it will bring you back to the present moment.",
    joy: "Today is a good day! Take a moment and feel it fully. You could write down what made you feel this way — it's worth remembering.",
    surprise: "Something surprised you! Give yourself a moment to process. Take a deep breath and ask yourself: what am I really feeling?",
    disgust: "Something bothered you today. Mentally distance yourself from the situation — take a short walk or change your surroundings.",
    neutral: "You're in balance. This is a good moment to plan something pleasant for the rest of your day.",
  };
  return advices[dom.label] || advices.neutral;
}

// ── UI ───────────────────────────────────────────────────
function setStatus(msg, isErr = false) {
  const el = document.getElementById("status");
  el.textContent = msg;
  el.className = isErr ? "err" : "";
}

function renderBars(emotions) {
  const container = document.getElementById("bars-container");
  container.innerHTML = "";
  emotions.forEach(e => {
    const cfg = EMOTION_CONFIG[e.label] || EMOTION_CONFIG.neutral;
    const pct = Math.round(e.score * 100);
    const row = document.createElement("div");
    row.className = "emotion-row";
    row.innerHTML = `
      <span class="emotion-name">${cfg.label}</span>
      <div class="bar-track">
        <div class="bar-fill" style="background:${cfg.color}" data-width="${pct}"></div>
      </div>
      <span class="emotion-score">${pct}%</span>
    `;
    container.appendChild(row);
  });
  requestAnimationFrame(() => {
    document.querySelectorAll(".bar-fill").forEach(b => {
      b.style.width = b.dataset.width + "%";
    });
  });
  const dom = [...emotions].sort((a,b) => b.score - a.score)[0];
  const cfg = EMOTION_CONFIG[dom.label] || EMOTION_CONFIG.neutral;
  const tag = document.getElementById("dominant-tag");
  tag.textContent = cfg.label.toUpperCase();
  tag.style.color = cfg.color;
  tag.style.borderColor = cfg.color + "55";
  document.getElementById("emotions-panel").classList.add("visible");
}

async function renderAdviceStream(reader) {
  const adviceEl = document.getElementById("advice-text");
  adviceEl.innerHTML = '<span class="loading-dots"><span>·</span><span>·</span><span>·</span></span>';
  document.getElementById("advice-panel").classList.add("visible");

  let text = "";
  const decoder = new TextDecoder();
  adviceEl.innerHTML = "";
  const cursor = document.createElement("span");
  cursor.className = "typing-cursor";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value);
    console.log("Raw chunk:", chunk);
    const lines = chunk.split("\n");
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6).trim();
      if (!data) continue;
      try {
        const json = JSON.parse(data);
        console.log("Parsed JSON:", json);
        // Gemini streaming format
        const delta = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
        console.log("Delta text:", delta);
        if (delta) {
          text += delta;
          adviceEl.textContent = text;
          adviceEl.appendChild(cursor);
        }
      } catch (e) {
        console.log("Parse error:", e);
      }
    }
  }
  console.log("Final complete message:", text);
  cursor.remove();
}

function renderAdviceFallback(text) {
  const adviceEl = document.getElementById("advice-text");
  document.getElementById("advice-panel").classList.add("visible");
  adviceEl.innerHTML = "";
  let i = 0;
  const cursor = document.createElement("span");
  cursor.className = "typing-cursor";
  adviceEl.appendChild(cursor);
  const interval = setInterval(() => {
    if (i >= text.length) { clearInterval(interval); cursor.remove(); return; }
    adviceEl.insertBefore(document.createTextNode(text[i]), cursor);
    i++;
  }, 18);
}

// ── MAIN ─────────────────────────────────────────────────
document.getElementById("analyze-btn").addEventListener("click", async () => {
  const text = document.getElementById("text-input").value.trim();
  if (!text) { setStatus("Please enter some text first.", true); return; }

  const btn = document.getElementById("analyze-btn");
  btn.disabled = true;
  btn.textContent = "Analyzing...";
  setStatus("Detecting emotions…");

  try {
    const emotions = await fetchEmotions(text);
    renderBars(emotions);
    startAnimation(emotions);
    setStatus("Emotions detected.");

    const apiKey = document.getElementById("api-key-input").value.trim();
    if (apiKey) {
      setStatus("Generating AI tip…");
      try {
        const reader = await fetchAdviceStream(emotions, apiKey, text);
        await renderAdviceStream(reader);
        setStatus("");
      } catch (e) {
        renderAdviceFallback(getFallbackAdvice(emotions));
        setStatus("(Gemini error — check your API key)");
      }
    } else {
      renderAdviceFallback(getFallbackAdvice(emotions));
      setStatus("Offline mode — add Gemini key for better tips");
    }
  } catch (e) {
    setStatus("Błąd: " + e.message, true);
    console.error(e);
  } finally {
    btn.disabled = false;
    btn.textContent = "Analizuj →";
  }
});

document.getElementById("clear-btn").addEventListener("click", () => {
  document.getElementById("text-input").value = "";
  document.getElementById("emotions-panel").classList.remove("visible");
  document.getElementById("advice-panel").classList.remove("visible");
  canvas.classList.remove("visible");
  if (animFrame) cancelAnimationFrame(animFrame);
  orbs = [];
  setStatus("");
});

document.getElementById("text-input").addEventListener("keydown", e => {
  if (e.key === "Enter" && e.ctrlKey) document.getElementById("analyze-btn").click();
});

document.getElementById("toggle-panels").addEventListener("click", () => {
  const btn = document.getElementById("toggle-panels");
  const main = document.querySelector("main");
  const footer = document.querySelector("footer");
  const isHidden = main.classList.toggle("panels-hidden");
  footer.classList.toggle("panels-hidden");
  btn.classList.toggle("hidden");
  btn.textContent = isHidden ? "Show panels" : "Hide panels";
});
