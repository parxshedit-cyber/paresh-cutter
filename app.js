import { FFmpeg } from "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js";
import { fetchFile, toBlobURL } from "https://cdn.jsdelivr.net/npm/@ffmpeg/util@0.12.2/dist/esm/index.js";

const $ = (id) => document.getElementById(id);
const fileInput = $("videoFile");
const startBtn = $("startBtn");
const cancelBtn = $("cancelBtn");
const progress = $("progress");
const results = $("results");
let selectedSeconds = 120;
let ffmpeg;
let stopRequested = false;
let startedAt = 0;
let currentPart = 0;
let totalParts = 0;

document.querySelectorAll(".choice").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".choice").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedSeconds = Number(btn.dataset.seconds);
    $("customSeconds").value = "";
  });
});
$("customSeconds").addEventListener("input", e => {
  const n = Number(e.target.value);
  if (n > 0) {
    document.querySelectorAll(".choice").forEach(b => b.classList.remove("active"));
    selectedSeconds = Math.min(3600, Math.floor(n));
  }
});

fileInput.addEventListener("change", () => {
  const f = fileInput.files && fileInput.files[0];

  if (!f) {
    $("fileInfo").textContent = "कोई वीडियो नहीं चुनी गई।";
    startBtn.disabled = true;
    return;
  }

  $("fileInfo").textContent =
    `✅ ${f.name} · ${(f.size / 1024 / 1024).toFixed(1)} MB`;

  startBtn.disabled = false;
  $("status").textContent = "वीडियो सफलतापूर्वक चुनी गई है।";
});
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--";
  const m = Math.floor(seconds/60), s = Math.floor(seconds%60);
  return `${m}m ${s}s`;
}
function setProgress(p) {
  const value = Math.max(0, Math.min(100, p));
  progress.value = value;
  $("percent").textContent = `${Math.floor(value)}%`;
}
async function loadEngine() {
  if (ffmpeg?.loaded) return;
  $("status").textContent = "वीडियो इंजन डाउनलोड हो रहा है…";
  ffmpeg = new FFmpeg();
  ffmpeg.on("log", ({message}) => { $("status").textContent = message.slice(-100); });
  ffmpeg.on("progress", ({progress: p}) => {
    // FFmpeg progress can be approximate for stream-copy operations.
    const overall = totalParts ? ((currentPart - 1 + Math.max(0, Math.min(1,p))) / totalParts) * 100 : 0;
    setProgress(overall);
  });  
  

  const base = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd";

  await ffmpeg.load({
    coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm"),
    classWorkerURL: new URL("./ffmpeg/worker.js", window.location.href).href
  });
}
  coreURL: await toBlobURL(`${base}/ffmpeg-core.js`, "text/javascript"),
  wasmURL: await toBlobURL(`${base}/ffmpeg-core.wasm`, "application/wasm"),
  classWorkerURL: new URL("./ffmpeg/worker.js", window.location.href).href
}
startBtn.addEventListener("click", async () => {
  const file = fileInput.files[0];
  if (!file) return;
  if (!file.name.toLowerCase().endsWith(".mp4")) {
    alert("पहले MP4 वीडियो से टेस्ट करें।");
    return;
  }
  if (file.size > 700 * 1024 * 1024) {
    alert("इस शुरुआती ब्राउज़र बिल्ड में 700 MB से बड़ी फाइल सपोर्टेड नहीं मानी गई है। बड़ी फाइलों के लिए आगे अलग streaming/native तरीका बनाएँगे।");
    return;
  }
  stopRequested = false;
  results.innerHTML = "";
  startBtn.disabled = true;
  cancelBtn.disabled = false;
  startedAt = Date.now();
  try {
    await loadEngine();
    $("status").textContent = "वीडियो लोड हो रही है…";
    const inputName = "source.mp4";
    await ffmpeg.writeFile(inputName, await fetchFile(file));
    const duration = await new Promise((resolve, reject) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => resolve(video.duration);
      video.onerror = () => reject(new Error("वीडियो की अवधि पढ़ी नहीं जा सकी"));
      video.src = URL.createObjectURL(file);
    });
    totalParts = Math.ceil(duration / selectedSeconds);
    $("partInfo").textContent = `कुल लगभग ${totalParts} पार्ट`;
    for (let i=0; i<totalParts; i++) {
      if (stopRequested) break;
      currentPart = i + 1;
      const start = i * selectedSeconds;
      const output = `Paresh_Cutter_Part_${String(currentPart).padStart(2,"0")}.mp4`;
      $("status").textContent = `Part ${currentPart} / ${totalParts} बनाया जा रहा है`;
      $("partInfo").textContent = `Part ${currentPart} / ${totalParts}`;
      const seconds = Math.min(selectedSeconds, duration - start);
      // Stream copy = fast/no re-encode. Cut points may move to nearby keyframes.
      await ffmpeg.exec(["-ss", String(start), "-i", inputName, "-t", String(seconds), "-map", "0", "-c", "copy", "-avoid_negative_ts", "make_zero", output]);
      const data = await ffmpeg.readFile(output);
      const blob = new Blob([data.buffer], {type:"video/mp4"});
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = output;
      link.textContent = `⬇ Download Part ${currentPart}`;
      results.appendChild(link);
      await ffmpeg.deleteFile(output);
      setProgress((currentPart/totalParts)*100);
      const elapsed = (Date.now()-startedAt)/1000;
      const remaining = currentPart ? elapsed/currentPart*(totalParts-currentPart) : 0;
      $("timeInfo").textContent = `बचा अनुमान: ${formatTime(remaining)}`;
    }
    $("status").textContent = stopRequested ? "प्रोसेसिंग रोकी गई" : "कटिंग पूरी हुई — पार्ट डाउनलोड करें";
    if (!stopRequested) setProgress(100);
    await ffmpeg.deleteFile(inputName);
  } catch (err) {
    console.error(err);
    $("status").textContent = "Error: " + (err?.message || err);
    alert("प्रोसेसिंग में समस्या आई। छोटी MP4 फाइल से फिर टेस्ट करें।");
  } finally {
    startBtn.disabled = false;
    cancelBtn.disabled = true;
  }
});
cancelBtn.addEventListener("click", () => {
  stopRequested = true;
  $("status").textContent = "रोकने का अनुरोध… मौजूदा पार्ट पूरा हो सकता है।";
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(console.warn));
}
