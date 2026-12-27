/* ==========================================================================
   J.A.R.V.I.S — Interactive Holographic Interface Logic (Vanilla JS)
   ========================================================================== */

(() => {
  "use strict";

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const shell = document.getElementById("hud-shell");
  const statusText = document.getElementById("system-status-text");
  const clockTimeEl = document.getElementById("clock-time");
  const clockPeriodEl = document.getElementById("clock-period");
  const clockDateEl = document.getElementById("clock-date");
  const formatToggleBtn = document.getElementById("format-toggle");
  const formatToggleLabel = document.getElementById("format-toggle-label");
  const voiceToggleBtn = document.getElementById("voice-toggle");
  const voiceToggleLabel = document.getElementById("voice-toggle-label");
  const langEnBtn = document.getElementById("lang-en-btn");
  const langHiBtn = document.getElementById("lang-hi-btn");
  const langIndicatorEl = document.getElementById("lang-indicator");
  const readoutLangBadgeEl = document.getElementById("readout-lang-badge");
  const greetingTextEl = document.getElementById("greeting-text");
  const transcriptLabelEl = document.getElementById("transcript-label");

  const micBtn = document.getElementById("mic-btn");
  const micCaption = document.getElementById("mic-caption");
  const responseTag = document.getElementById("response-tag");
  const responseState = document.getElementById("response-state");
  const responseText = document.getElementById("response-text");
  const actionBarEl = document.getElementById("action-bar");
  const transcriptTextEl = document.getElementById("transcript-text");
  const statePills = document.querySelectorAll(".state-pill");
  const coreAmbientGlow = document.querySelector(".core-ambient-glow");

  const commandForm = document.getElementById("command-form");
  const commandInput = document.getElementById("command-input");
  const logFeed = document.getElementById("log-feed");
  const clearLogBtn = document.getElementById("clear-log-btn");
  const chipButtons = document.querySelectorAll(".chip-btn");

  // Telemetry Elements
  const powerRing = document.getElementById("power-ring");
  const powerPctEl = document.getElementById("power-pct");
  const reactorOutputEl = document.getElementById("reactor-output");
  const reactorTempEl = document.getElementById("reactor-temp");
  const reactorStabilityEl = document.getElementById("reactor-stability");

  const audioModeCode = document.getElementById("audio-mode-code");
  const waveFreqEl = document.getElementById("wave-freq");
  const waveGainEl = document.getElementById("wave-gain");

  const subNeuralEl = document.getElementById("sub-neural");
  const subVoiceEl = document.getElementById("sub-voice");
  const subDefenseEl = document.getElementById("sub-defense");
  const subUplinkEl = document.getElementById("sub-uplink");

  const hudAzimuthEl = document.getElementById("hud-azimuth");
  const hudLatencyEl = document.getElementById("hud-latency");
  const hudProtocolEl = document.getElementById("hud-protocol");
  const hudShieldEl = document.getElementById("hud-shield");

  const cpuValEl = document.getElementById("cpu-val");
  const cpuBarEl = document.getElementById("cpu-bar");
  const memValEl = document.getElementById("mem-val");
  const memBarEl = document.getElementById("mem-bar");
  const syncValEl = document.getElementById("sync-val");
  const syncBarEl = document.getElementById("sync-bar");
  const netValEl = document.getElementById("net-val");
  const netBarEl = document.getElementById("net-bar");

  // Canvases
  const bgCanvas = document.getElementById("bg-canvas");
  const bgCtx = bgCanvas.getContext("2d");
  const waveCanvas = document.getElementById("wave-canvas");
  const waveCtx = waveCanvas.getContext("2d");

  // --------------------------------------------------------------------------
  // App State
  // --------------------------------------------------------------------------
  const state = {
    mode: "standby", // standby | listening | processing | speaking | error
    protocol: "standard", // standard | overdrive
    lang: "en-IN", // en-IN | hi-IN
    use24Hour: false,
    voiceEnabled: true,
    typeTimer: null,
    resetTimer: null,
    navTimer: null,
    speakFallbackTimer: null,
    audioEnergy: 0.18,
    azimuth: 214.8,
  };

  // Localized UI copy & quick commands for English (en-IN) and Hindi (hi-IN)
  const LOCALES = {
    "en-IN": {
      indicator: "LANG: EN-IN",
      badge: "EN-IN",
      greeting: "GOOD MORNING, SIR",
      heardLabel: "HEARD",
      placeholder: "Enter directive or command, Sir... (Press / to focus, M for mic)",
      defaultTranscript: 'Click the center mic and say "Hello Jarvis"',
      welcomeText: "All systems are nominal, Sir. Click the central core to speak or enter a command below.",
      switchConfirm: "English mode activated, Sir. Ready for your commands.",
      micStopped: "Microphone deactivated, Sir. Returning to standby.",
      listeningTranscript: "Listening for your voice...",
      listeningHint: 'Listening carefully, Sir. Try saying "Hello Jarvis".',
      noSpeechTranscript: "No speech detected",
      noSpeechMsg: "No speech was detected (code: no-speech). Click the center microphone to try again.",
      noCapturedTranscript: "No speech captured",
      noCapturedMsg: "No speech was captured, Sir. Click the center microphone to speak again.",
      initializingMsg: "Initializing voice recognition (en-IN), Sir...",
      checkingPermTranscript: "Checking microphone permission...",
      logCleared: "Activity log cleared.",
      voiceOnlineSpeak: "Voice synthesis online, Sir.",
      chips: {
        hello: { label: "Hello Jarvis", cmd: "Hello Jarvis" },
        youtube: { label: "Open YouTube", cmd: "Open YouTube" },
        google: { label: "Open Google", cmd: "Open Google" },
        chrome: { label: "Open Chrome", cmd: "Open Chrome" },
        time: { label: "Time", cmd: "Tell me the current time" },
        date: { label: "Date", cmd: "Tell me today's date" },
        overdrive: { label: "Overdrive", cmd: "Activate overdrive protocol" },
        standard: { label: "Standard", cmd: "Standard protocol" },
        help: { label: "Help", cmd: "Help" },
      },
      states: {
        standby: { state: "AWAITING INPUT", mic: "SPEAK" },
        listening: { state: "CAPTURING VOICE", mic: "LISTEN" },
        processing: { state: "ANALYZING DIRECTIVE", mic: "THINK" },
        speaking: { state: "TRANSMITTING VOICE", mic: "VOICE" },
        error: { state: "ACTION REQUIRED", mic: "RETRY" },
      },
    },
    "hi-IN": {
      indicator: "LANG: HI-IN // हिंदी",
      badge: "HI-IN",
      greeting: "सुप्रभात, सर",
      heardLabel: "सुना गया",
      placeholder: "हिंदी या अंग्रेज़ी में आदेश लिखें... (माइक के लिए M दबाएं)",
      defaultTranscript: 'माइक बटन दबाएं और कहें "नमस्ते जार्विस"',
      welcomeText: "सभी सिस्टम सामान्य हैं, सर। बोलने के लिए बीच वाले माइक पर क्लिक करें या नीचे आदेश लिखें।",
      switchConfirm: "हिंदी भाषा सक्रिय है, सर। बताइए, मैं आपकी क्या मदद कर सकता हूँ?",
      micStopped: "माइक्रोफ़ोन बंद कर दिया गया है, सर। स्टैंडबाय मोड में लौट रहा हूँ।",
      listeningTranscript: "आपकी आवाज़ सुन रहा हूँ...",
      listeningHint: 'मैं ध्यान से सुन रहा हूँ, सर। कहिए "नमस्ते जार्विस"।',
      noSpeechTranscript: "कोई आवाज़ नहीं सुनी",
      noSpeechMsg: "कोई आवाज़ नहीं मिली (code: no-speech)। कृपया फिर से माइक बटन दबाएं।",
      noCapturedTranscript: "कोई वाक्य रिकॉर्ड नहीं हुआ",
      noCapturedMsg: "कोई निर्देश नहीं मिला, सर। कृपया फिर से बोलने के लिए माइक दबाएं।",
      initializingMsg: "हिंदी वॉइस रिकग्निशन (hi-IN) शुरू किया जा रहा है, सर...",
      checkingPermTranscript: "माइक्रोफ़ोन अनुमति जांची जा रही है...",
      logCleared: "एक्टिविटी लॉग साफ़ कर दिया गया है।",
      voiceOnlineSpeak: "वॉइस सिंथेसिस सक्रिय है, सर।",
      chips: {
        hello: { label: "नमस्ते जार्विस", cmd: "नमस्ते जार्विस" },
        youtube: { label: "यूट्यूब खोलो", cmd: "यूट्यूब खोलो" },
        google: { label: "गूगल खोलो", cmd: "गूगल खोलो" },
        chrome: { label: "क्रोम खोलो", cmd: "क्रोम खोलो" },
        time: { label: "समय", cmd: "अभी समय क्या हुआ है?" },
        date: { label: "तारीख", cmd: "आज की तारीख बताओ" },
        overdrive: { label: "ओवरड्राइव", cmd: "ओवरड्राइव प्रोटोकॉल" },
        standard: { label: "सामान्य", cmd: "सामान्य प्रोटोकॉल" },
        help: { label: "मदद", cmd: "मदद" },
      },
      states: {
        standby: { state: "निर्देश की प्रतीक्षा", mic: "बोलें" },
        listening: { state: "आवाज़ सुन रहा हूँ", mic: "सुन रहा" },
        processing: { state: "विश्लेषण जारी", mic: "सोच रहा" },
        speaking: { state: "बोल रहा हूँ", mic: "आवाज़" },
        error: { state: "ध्यान आवश्यक", mic: "पुनः प्रयास" },
      },
    },
  };

  function getLocale() {
    return LOCALES[state.lang] || LOCALES["en-IN"];
  }

  function applyLanguageUI(announce = false) {
    const loc = getLocale();
    const isHindi = state.lang === "hi-IN";

    shell.setAttribute("data-lang", state.lang);
    document.documentElement.lang = state.lang;

    if (langEnBtn) {
      langEnBtn.classList.toggle("is-active", !isHindi);
      langEnBtn.setAttribute("aria-pressed", String(!isHindi));
    }
    if (langHiBtn) {
      langHiBtn.classList.toggle("is-active", isHindi);
      langHiBtn.setAttribute("aria-pressed", String(isHindi));
    }

    if (langIndicatorEl) langIndicatorEl.textContent = loc.indicator;
    if (readoutLangBadgeEl) readoutLangBadgeEl.textContent = loc.badge;
    if (greetingTextEl) greetingTextEl.textContent = loc.greeting;
    if (transcriptLabelEl) transcriptLabelEl.textContent = loc.heardLabel;
    if (commandInput) commandInput.placeholder = loc.placeholder;

    chipButtons.forEach((btn) => {
      const key = btn.getAttribute("data-key");
      const entry = key && loc.chips[key];
      if (entry) {
        btn.textContent = entry.label;
        btn.setAttribute("data-cmd", entry.cmd);
      }
    });

    setMode(state.mode);

    if (announce) {
      stopListening();
      cancelSpeech();
      clearInterval(state.typeTimer);
      clearTimeout(state.resetTimer);
      setTranscript(loc.defaultTranscript, "idle");
      addLog("sys", `Language switched to ${state.lang}`);
      setMode("speaking");
      const willSpeak = speak(loc.switchConfirm);
      typeResponse(loc.switchConfirm, willSpeak);
    }
  }

  function setLanguage(nextLang, announce = true) {
    if (!LOCALES[nextLang]) return;
    if (state.lang === nextLang && !announce) {
      applyLanguageUI(false);
      return;
    }
    state.lang = nextLang;
    console.info(`[J.A.R.V.I.S Speech] Language set to ${state.lang}`);
    applyLanguageUI(announce);
  }

  let recognition = null;
  let audioCtx = null;
  let analyser = null;
  let micStream = null;
  let freqData = null;

  const RING_CIRCUMFERENCE = 2 * Math.PI * 40; // matches mini-ring r=40

  // --------------------------------------------------------------------------
  // Build Precision SVG Geometry (ticks, degree labels, turbine blades)
  // --------------------------------------------------------------------------
  function buildHologramDetails() {
    const svgNS = "http://www.w3.org/2000/svg";
    const outerTicks = document.getElementById("svg-outer-ticks");
    const degreeLabels = document.getElementById("svg-degree-labels");
    const midTicks = document.getElementById("svg-mid-ticks");
    const turbineBlades = document.getElementById("svg-turbine-blades");

    const createEl = (tag, attrs) => {
      const el = document.createElementNS(svgNS, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      return el;
    };

    const cx = 300;
    const cy = 300;

    // 72 outer radial ticks
    for (let i = 0; i < 72; i++) {
      const angle = (i * 5 * Math.PI) / 180;
      const isMajor = i % 6 === 0;
      const r1 = isMajor ? 270 : 275;
      const r2 = isMajor ? 286 : 283;
      outerTicks.appendChild(
        createEl("line", {
          x1: (cx + Math.cos(angle) * r1).toFixed(2),
          y1: (cy + Math.sin(angle) * r1).toFixed(2),
          x2: (cx + Math.cos(angle) * r2).toFixed(2),
          y2: (cy + Math.sin(angle) * r2).toFixed(2),
          class: isMajor ? "svg-tick svg-tick--major" : "svg-tick",
        })
      );
    }

    // Degree markings around counter-rotating ring
    for (let deg = 0; deg < 360; deg += 45) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const r = 215;
      const label = createEl("text", {
        x: (cx + Math.cos(rad) * r).toFixed(2),
        y: (cy + Math.sin(rad) * r).toFixed(2),
        class: "svg-degree-label",
      });
      label.textContent = String(deg).padStart(3, "0");
      degreeLabels.appendChild(label);
    }

    // 48 inner-mid precision ticks
    for (let i = 0; i < 48; i++) {
      const angle = (i * 7.5 * Math.PI) / 180;
      const isMajor = i % 4 === 0;
      const r1 = isMajor ? 174 : 178;
      const r2 = 186;
      midTicks.appendChild(
        createEl("line", {
          x1: (cx + Math.cos(angle) * r1).toFixed(2),
          y1: (cy + Math.sin(angle) * r1).toFixed(2),
          x2: (cx + Math.cos(angle) * r2).toFixed(2),
          y2: (cy + Math.sin(angle) * r2).toFixed(2),
          class: isMajor ? "svg-tick svg-tick--major" : "svg-tick",
        })
      );
    }

    // 10 Arc-Reactor Turbine Wedges
    const wedgeCount = 10;
    const step = (Math.PI * 2) / wedgeCount;
    for (let i = 0; i < wedgeCount; i++) {
      const a1 = i * step - 0.14;
      const a2 = i * step + 0.14;
      const rInner = 143;
      const rOuter = 162;

      const x1 = cx + Math.cos(a1) * rInner;
      const y1 = cy + Math.sin(a1) * rInner;
      const x2 = cx + Math.cos(a1) * rOuter;
      const y2 = cy + Math.sin(a1) * rOuter;
      const x3 = cx + Math.cos(a2) * rOuter;
      const y3 = cy + Math.sin(a2) * rOuter;
      const x4 = cx + Math.cos(a2) * rInner;
      const y4 = cy + Math.sin(a2) * rInner;

      const d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)} A ${rOuter} ${rOuter} 0 0 1 ${x3.toFixed(2)} ${y3.toFixed(2)} L ${x4.toFixed(2)} ${y4.toFixed(2)} A ${rInner} ${rInner} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
      turbineBlades.appendChild(createEl("path", { d, class: "r-turbine-blade" }));
    }
  }

  // --------------------------------------------------------------------------
  // Live Digital Clock
  // --------------------------------------------------------------------------
  function updateClock() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");

    if (state.use24Hour) {
      clockTimeEl.textContent = `${String(hours).padStart(2, "0")}:${minutes}:${seconds}`;
      clockPeriodEl.textContent = "24H";
    } else {
      const period = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
      clockTimeEl.textContent = `${String(hours).padStart(2, "0")}:${minutes}:${seconds}`;
      clockPeriodEl.textContent = period;
    }

    const weekday = now.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase();
    const day = String(now.getDate()).padStart(2, "0");
    const month = now.toLocaleDateString(undefined, { month: "short" }).toUpperCase();
    const year = now.getFullYear();
    clockDateEl.textContent = `${weekday} // ${day} ${month} ${year}`;
  }

  function formatShortTime() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }

  // --------------------------------------------------------------------------
  // UI State & Typewriter Output
  // --------------------------------------------------------------------------
  function setTranscript(text, status = "idle") {
    if (!transcriptTextEl) return;
    transcriptTextEl.textContent = text;
    transcriptTextEl.classList.toggle("is-interim", status === "interim");
    transcriptTextEl.classList.toggle("is-final", status === "final");
  }

  function setMode(mode) {
    state.mode = mode;
    shell.setAttribute("data-state", mode);

    // Clear inline glow scale when not actively modulating from audio/speech
    if (coreAmbientGlow && mode !== "listening" && mode !== "speaking") {
      coreAmbientGlow.style.scale = "";
    }

    const labels = {
      standby: {
        badge: state.protocol === "overdrive" ? "ONLINE // OVERDRIVE" : "ONLINE // STANDBY",
        state: "AWAITING INPUT",
        tag: "J.A.R.V.I.S // READY",
        mic: "SPEAK",
        audio: "PASSIVE",
        neural: "READY",
      },
      listening: {
        badge: "AUDIO // LISTENING",
        state: "CAPTURING VOICE",
        tag: "J.A.R.V.I.S // LISTENING",
        mic: "LISTEN",
        audio: "LIVE IN",
        neural: "TRACKING",
      },
      processing: {
        badge: "CORE // PROCESSING",
        state: "ANALYZING DIRECTIVE",
        tag: "J.A.R.V.I.S // COMPUTING",
        mic: "THINK",
        audio: "SYNTH",
        neural: "COMPUTE",
      },
      speaking: {
        badge: "VOICE // SPEAKING",
        state: "TRANSMITTING VOICE",
        tag: "J.A.R.V.I.S // SPEAKING",
        mic: "VOICE",
        audio: "TX OUT",
        neural: "VOCAL",
      },
      error: {
        badge: "ALERT // MIC ERROR",
        state: "ACTION REQUIRED",
        tag: "J.A.R.V.I.S // WARNING",
        mic: "RETRY",
        audio: "OFFLINE",
        neural: "HOLD",
      },
    };

    const loc = getLocale();
    const meta = labels[mode] || labels.standby;
    const locState = loc.states[mode] || loc.states.standby;
    statusText.textContent = meta.badge;
    responseState.textContent = locState.state;
    responseTag.textContent = meta.tag;
    micCaption.textContent = locState.mic;
    audioModeCode.textContent = meta.audio;
    subNeuralEl.textContent = meta.neural;
    micBtn.setAttribute("aria-pressed", String(mode === "listening"));

    statePills.forEach((pill) => {
      const target = pill.getAttribute("data-pill");
      pill.classList.toggle("is-active", target === mode);
    });
  }

  function addLog(sender, message) {
    const li = document.createElement("li");
    li.className = `log-item log-item--${sender}`;
    const timeSpan = document.createElement("span");
    timeSpan.className = "log-time";
    timeSpan.textContent = formatShortTime();

    const msgSpan = document.createElement("span");
    msgSpan.className = "log-msg";
    msgSpan.textContent = message;

    li.append(timeSpan, msgSpan);
    logFeed.appendChild(li);

    // Keep log tidy
    while (logFeed.children.length > 24) {
      logFeed.removeChild(logFeed.firstElementChild);
    }
    logFeed.scrollTop = logFeed.scrollHeight;
  }

  function typeResponse(text, waitForSpeech = false) {
    clearInterval(state.typeTimer);
    clearTimeout(state.resetTimer);
    responseText.textContent = "";
    let idx = 0;

    state.typeTimer = setInterval(() => {
      idx += 1;
      responseText.textContent = text.slice(0, idx);
      if (idx >= text.length) {
        clearInterval(state.typeTimer);
        if (!waitForSpeech) {
          state.resetTimer = setTimeout(() => {
            if (state.mode === "speaking") setMode("standby");
          }, 2400);
        }
      }
    }, 18);
  }

  // Optional Subtle Web Audio Activation Chime (only after user interaction)
  function playUiChime(freqStart = 520, freqEnd = 880) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqStart, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freqEnd, audioCtx.currentTime + 0.14);

      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, audioCtx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.19);
    } catch {
      // Ignore audio errors silently
    }
  }

  // Speech Synthesis Output (enabled by default; synced with speaking visual state)
  function cancelSpeech() {
    clearTimeout(state.speakFallbackTimer);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function selectVoiceForLang(lang) {
    if (!("speechSynthesis" in window)) return { voice: null, exact: false };
    const voices = window.speechSynthesis.getVoices();
    if (!voices || !voices.length) return { voice: null, exact: false };

    if (lang === "hi-IN") {
      const exactHi =
        voices.find((v) => /^hi-IN$/i.test(v.lang) && /madhur|hemant|google|microsoft|swara|lekha/i.test(v.name)) ||
        voices.find((v) => /^hi-IN$/i.test(v.lang)) ||
        voices.find((v) => /^hi\b/i.test(v.lang) || /hindi|हिन्दी|हिंदी/i.test(v.name));
      return { voice: exactHi || null, exact: Boolean(exactHi) };
    }

    // en-IN: prefer Indian English voice first, then British JARVIS voice, then any English
    const enVoice =
      voices.find((v) => /^en-IN$/i.test(v.lang) && /prabhat|rishi|ravi|google|microsoft|neerja|veena|heera/i.test(v.name)) ||
      voices.find((v) => /^en-IN$/i.test(v.lang)) ||
      voices.find((v) => /^en-GB$/i.test(v.lang) && /male|daniel|george|oliver|arthur/i.test(v.name)) ||
      voices.find((v) => /^en-GB$/i.test(v.lang)) ||
      voices.find((v) => /^en-US$/i.test(v.lang)) ||
      voices.find((v) => /^en\b/i.test(v.lang));
    return { voice: enVoice || null, exact: Boolean(enVoice) };
  }

  function speak(text, options = {}) {
    clearTimeout(state.speakFallbackTimer);
    if (!state.voiceEnabled || !("speechSynthesis" in window)) return false;

    const targetLang = options.lang || state.lang;
    const preserveMode = Boolean(options.preserveMode);

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLang;
      utterance.rate = targetLang === "hi-IN" ? 0.96 : 1.0;
      utterance.pitch = targetLang === "hi-IN" ? 0.98 : 0.94;
      utterance.volume = 1.0;

      const { voice } = selectVoiceForLang(targetLang);
      if (voice) {
        utterance.voice = voice;
        console.info(`[J.A.R.V.I.S TTS] Speaking (${targetLang}) with voice: ${voice.name} [${voice.lang}]`);
      } else {
        console.warn(`[J.A.R.V.I.S TTS] No native voice installed for ${targetLang}; using browser default.`);
        if (targetLang === "hi-IN") {
          addLog("sys", "Note: No hi-IN TTS voice found on this device; displaying Hindi text.");
        }
      }

      const finishSpeaking = () => {
        clearTimeout(state.speakFallbackTimer);
        if (preserveMode) return;
        clearTimeout(state.resetTimer);
        state.resetTimer = setTimeout(() => {
          if (state.mode === "speaking") setMode("standby");
        }, 650);
      };

      utterance.onstart = () => {
        if (!preserveMode && state.mode !== "listening") setMode("speaking");
      };
      utterance.onend = finishSpeaking;
      utterance.onerror = (err) => {
        console.warn("[J.A.R.V.I.S TTS] SpeechSynthesis error:", err?.error || err);
        finishSpeaking();
      };

      window.speechSynthesis.speak(utterance);

      // Safety fallback in case a browser never fires onend
      const estMs = Math.min(16000, Math.max(3000, text.length * 95));
      state.speakFallbackTimer = setTimeout(finishSpeaking, estMs);
      return true;
    } catch (err) {
      console.warn("[J.A.R.V.I.S TTS] Exception:", err?.message || err);
      return false;
    }
  }

  // --------------------------------------------------------------------------
  // Python FastAPI Desktop Control Bridge (allowlist-based app launching)
  // --------------------------------------------------------------------------
  // Run locally with:
  //   python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
  const JARVIS_BACKEND_CONFIG = {
    enabled: true,
    endpoint: "http://127.0.0.1:8000/api/command",
    healthEndpoint: "http://127.0.0.1:8000/api/health",
    timeoutMs: 14000,
    online: false,
  };

  async function checkBackendHealth() {
    if (!JARVIS_BACKEND_CONFIG.enabled) return false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch(JARVIS_BACKEND_CONFIG.healthEndpoint, {
        method: "GET",
        signal: controller.signal,
      });
      clearTimeout(timer);
      const data = await response.json().catch(() => ({}));
      JARVIS_BACKEND_CONFIG.online = Boolean(response.ok && data.ok);
      console.info("[J.A.R.V.I.S Backend] Health check:", {
        online: JARVIS_BACKEND_CONFIG.online,
        platform: data.platform,
        apps: data.allowlisted_apps,
      });
      return JARVIS_BACKEND_CONFIG.online;
    } catch {
      clearTimeout(timer);
      JARVIS_BACKEND_CONFIG.online = false;
      console.warn(
        `[J.A.R.V.I.S Backend] Not reachable at ${JARVIS_BACKEND_CONFIG.healthEndpoint}. Start FastAPI to enable desktop app launching.`
      );
      return false;
    }
  }

  async function sendToDesktopBackend(intent, command, args = {}) {
    if (!JARVIS_BACKEND_CONFIG.enabled) {
      return { connected: false, ok: false };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), JARVIS_BACKEND_CONFIG.timeoutMs);
    try {
      const response = await fetch(JARVIS_BACKEND_CONFIG.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent, command, args, lang: state.lang }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const data = await response.json().catch(() => ({}));
      JARVIS_BACKEND_CONFIG.online = true;
      console.info("[J.A.R.V.I.S Backend] Response:", { status: response.status, data });

      if (!response.ok) {
        return {
          connected: true,
          ok: false,
          launch_mode: data.launch_mode || "failed",
          installed: Boolean(data.installed),
          fallback_url: data.fallback_url || null,
          message: data.message || `Backend returned HTTP ${response.status}`,
        };
      }
      return {
        connected: true,
        ok: Boolean(data.ok),
        launch_mode: data.launch_mode || (data.ok ? "desktop" : "failed"),
        installed: Boolean(data.installed),
        source: data.source || null,
        fallback_url: data.fallback_url || null,
        message: data.message || "",
      };
    } catch (err) {
      clearTimeout(timer);
      JARVIS_BACKEND_CONFIG.online = false;
      console.error("[J.A.R.V.I.S Backend] Request failed:", err);
      return { connected: false, ok: false, error: err?.message || String(err) };
    }
  }

  // Expose helper so developers can inspect/test the Python backend bridge from DevTools
  window.JARVIS_BACKEND_CONFIG = JARVIS_BACKEND_CONFIG;

  // --------------------------------------------------------------------------
  // Intent Detection & Real Action Execution Engine (en-IN & hi-IN)
  // --------------------------------------------------------------------------
  const KNOWN_WEBSITES = [
    { key: "google", name: "Google", nameHi: "गूगल", url: "https://www.google.com", re: /\bgoogle\b|गूगल/i },
    { key: "gmail", name: "Gmail", nameHi: "जीमेल", url: "https://mail.google.com", re: /\bgmail\b|जीमेल/i },
    { key: "github", name: "GitHub", nameHi: "गिटहब", url: "https://github.com", re: /\bgithub\b|गिटहब/i },
    { key: "wikipedia", name: "Wikipedia", nameHi: "विकिपीडिया", url: "https://www.wikipedia.org", re: /\bwikipedia\b|विकिपीडिया/i },
    { key: "maps", name: "Google Maps", nameHi: "गूगल मैप्स", url: "https://maps.google.com", re: /\b(google maps|maps)\b|मैप्स/i },
  ];

  // Desktop-first apps checked against the Windows FastAPI allowlist before browser fallback
  const DESKTOP_APPS = [
    { app: "chrome", name: "Google Chrome", nameHi: "गूगल क्रोम", fallbackUrl: "https://www.google.com", re: /\b(google\s+chrome|chrome)\b|क्रोम/i },
    { app: "youtube", name: "YouTube", nameHi: "यूट्यूब", fallbackUrl: "https://www.youtube.com", re: /\b(youtube|you\s*tube)\b|यूट्यूब/i },
    { app: "spotify", name: "Spotify", nameHi: "स्पॉटिफाई", fallbackUrl: "https://open.spotify.com", re: /\bspotify\b|स्पॉटिफाई|स्पोटिफाई/i },
    { app: "whatsapp", name: "WhatsApp", nameHi: "व्हाट्सएप", fallbackUrl: "https://web.whatsapp.com", re: /\b(whatsapp|whats\s*app)\b|व्हाट्सएप|व्हाट्सऐप/i },
    { app: "vscode", name: "VS Code", nameHi: "वीएस कोड", fallbackUrl: "https://vscode.dev", re: /\b(vs\s*code|visual\s*studio\s*code)\b|वीएस\s*कोड/i },
    { app: "notepad", name: "Notepad", nameHi: "नोटपैड", fallbackUrl: null, re: /\bnotepad\b|नोटपैड/i },
    { app: "calculator", name: "Calculator", nameHi: "कैलकुलेटर", fallbackUrl: null, re: /\b(calculator|calc)\b|कैलकुलेटर/i },
    { app: "explorer", name: "File Explorer", nameHi: "फ़ाइल एक्सप्लोरर", fallbackUrl: null, re: /\b(file\s*explorer|explorer)\b|फ़ाइल\s*एक्सप्लोरर|फाइल\s*एक्सप्लोरर/i },
    { app: "terminal", name: "Terminal", nameHi: "टर्मिनल", fallbackUrl: null, re: /\b(terminal|command\s*prompt|cmd|powershell)\b|टर्मिनल/i },
  ];

  function clearActionBar() {
    clearTimeout(state.navTimer);
    if (!actionBarEl) return;
    actionBarEl.innerHTML = "";
    actionBarEl.hidden = true;
  }

  function showSiteActionButtons({ url, primaryLabel, stayLabel, hereLabel, autoNavigate, siteLabel }) {
    clearActionBar();
    if (!actionBarEl) return;

    const isHindi = state.lang === "hi-IN";

    // Primary clickable anchor link — opens cleanly in a new tab on real user click (never popup-blocked!)
    const openLink = document.createElement("a");
    openLink.href = url;
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    openLink.className = "action-btn";
    openLink.textContent = primaryLabel;
    openLink.addEventListener("click", () => {
      clearTimeout(state.navTimer);
      clearInterval(state.typeTimer);
      const msg = isHindi
        ? `${siteLabel} नए टैब में खोला जा रहा है, सर।`
        : `Opening ${siteLabel} in a new tab, Sir.`;
      responseText.textContent = msg;
      addLog("jarvis", msg);
      setMode("standby");
      cancelBtn.hidden = true;
    });
    actionBarEl.appendChild(openLink);

    // Optional button to navigate the current tab directly via window.location.href
    if (!autoNavigate && hereLabel) {
      const hereBtn = document.createElement("button");
      hereBtn.type = "button";
      hereBtn.className = "action-btn action-btn--secondary";
      hereBtn.textContent = hereLabel;
      hereBtn.addEventListener("click", () => {
        clearActionBar();
        navigateCurrentTab(url, siteLabel);
      });
      actionBarEl.appendChild(hereBtn);
    }

    // Cancel button when auto-navigating current tab
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "action-btn action-btn--secondary";
    cancelBtn.textContent = stayLabel || (isHindi ? "रद्द करें" : "Cancel");
    cancelBtn.hidden = !autoNavigate;
    cancelBtn.addEventListener("click", () => {
      clearTimeout(state.navTimer);
      cancelBtn.hidden = true;
      const msg = isHindi
        ? `नेविगेशन रद्द किया गया। ${siteLabel} को नए टैब में खोलने के लिए ऊपर दिए बटन पर क्लिक करें।`
        : `Auto-navigation cancelled. Click "${primaryLabel}" anytime to open ${siteLabel} in a new tab.`;
      responseText.textContent = msg;
      addLog("sys", msg);
      setMode("standby");
    });
    actionBarEl.appendChild(cancelBtn);

    actionBarEl.hidden = false;
  }

  function navigateCurrentTab(url, siteLabel) {
    const isHindi = state.lang === "hi-IN";
    try {
      // Confirm initiation only after assigning window.location.href succeeds without throwing
      const msg = isHindi
        ? `${siteLabel} पर जा रहा हूँ, सर।`
        : `Navigating to ${siteLabel} now, Sir.`;
      responseText.textContent = msg;
      addLog("jarvis", msg);
      console.info(`[J.A.R.V.I.S Navigation] Navigating current tab via window.location.href -> ${url}`);
      window.location.href = url;
      return { initiated: true };
    } catch (err) {
      console.error("[J.A.R.V.I.S Navigation] window.location.href failed:", err);
      const errMsg = isHindi
        ? `${siteLabel} पर नेविगेट नहीं किया जा सका। कृपया बटन पर क्लिक करें।`
        : `Could not navigate automatically to ${siteLabel}. Please click the button above to open it.`;
      setMode("error");
      responseText.textContent = errMsg;
      addLog("sys", errMsg);
      return { initiated: false, error: err?.message || String(err) };
    }
  }

  function stripWakeWords(rawInput) {
    let text = rawInput.trim();
    const leadingPatterns = [
      /^(?:good\s+(?:morning|afternoon|evening)|hello|hi|hey|ok(?:ay)?|yo|greetings)\s*,?\s*(?:jarvis|j\.a\.r\.v\.i\.s\.?)\b[\s,.:;!?-]*/i,
      /^(?:jarvis|j\.a\.r\.v\.i\.s\.?)\b[\s,.:;!?-]*/i,
      /^(?:नमस्ते|सुप्रभात|प्रणाम|हैलो|हेलो|हाय|सुनो|ओके)\s*,?\s*(?:जार्विस|जर्विस)[\s,.:;!।?-]*/,
      /^(?:जार्विस|जर्विस)[\s,.:;!।?-]*/,
      /^(?:namaste|suno)\s*,?\s*jarvis\b[\s,.:;!?-]*/i,
      /^(?:please|kindly|can\s+you|could\s+you|कृपया)[\s,]+/i,
    ];
    const trailingPatterns = [
      /[\s,]+(?:jarvis|j\.a\.r\.v\.i\.s\.?|please)([.!?]*)$/i,
      /[\s,]+(?:जार्विस|जर्विस|कृपया)([।.!?]*)$/,
    ];

    // Strip repeatedly in case user said e.g. "Hello Jarvis, please open YouTube"
    let changed = true;
    while (changed && text.length > 0) {
      changed = false;
      for (const re of leadingPatterns) {
        const next = text.replace(re, "");
        if (next !== text) {
          text = next.trim();
          changed = true;
        }
      }
      for (const re of trailingPatterns) {
        const next = text.replace(re, "$1");
        if (next !== text) {
          text = next.trim();
          changed = true;
        }
      }
    }
    return text;
  }

  function isUniversalSearchQuery(text) {
    const trimmed = text.trim();
    if (!trimmed) return false;
    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length >= 2) return true;
    if (/[?؟]$/.test(trimmed)) return true;
    if (/\b(who|what|when|where|why|how|which|explain|define|meaning|news|price|best|latest|kya|kaun|kaise|kab|kaha|kyu|kyun)\b/i.test(trimmed)) {
      return true;
    }
    if (/(क्या|कौन|कैसे|कब|कहाँ|क्यों|समाचार|बताओ|अर्थ)/.test(trimmed)) {
      return true;
    }
    return false;
  }

  function buildSearchResponse(query, openedNewTab, isHindi, isBlocked = false) {
    const q = query.toLowerCase();
    if (isBlocked) {
      return isHindi
        ? `ब्राउज़र ने "${query}" के लिए नया टैब ब्लॉक कर दिया, सर। कृपया नीचे दिए गए "Google पर खोजें" बटन पर क्लिक करें।`
        : `Your browser blocked the automatic tab for "${query}", Sir. Please click the "Search Google" button below to open your results.`;
    }

    if (!openedNewTab) {
      return isHindi
        ? `"${query}" की Google खोज तैयार है, सर। परिणाम देखने के लिए नीचे "Google पर खोजें" बटन पर क्लिक करें।`
        : `Ready to search Google for "${query}", Sir. Click the "Search Google" button below to open it in a new tab.`;
    }

    if (isHindi) {
      if (/(कौन|kaun|who\b)/.test(q)) {
        return `आपके लिए "${query}" के बारे में Google पर खोज रहा हूँ, सर।`;
      }
      if (/(क्या है|kya hai|what is|explain|define|समझाओ)/.test(q)) {
        return `वेब पर "${query}" की जानकारी निकाल रहा हूँ, सर।`;
      }
      if (/(समाचार|news|खबर)/.test(q)) {
        return `नए टैब में आज की ताज़ा खबरें ("${query}") खोज रहा हूँ, सर।`;
      }
      return `आपके लिए वेब पर "${query}" खोज रहा हूँ, सर।`;
    }

    if (/^who\b/i.test(q)) {
      return `Searching the web to find out about "${query}", Sir.`;
    }
    if (/^(what|explain|define|describe)\b/i.test(q)) {
      return `Looking up "${query}" on Google in a new tab for you, Sir.`;
    }
    if (/\b(news|headlines|latest)\b/i.test(q)) {
      return `Pulling up the latest Google results for "${query}" in a new tab, Sir.`;
    }
    if (/\b(best|top|under|price|buy|compare|review)\b/i.test(q)) {
      return `Searching Google for "${query}" so you can compare options, Sir.`;
    }
    return `Searching the web for you, Sir: "${query}".`;
  }

  function extractGoogleQuery(raw) {
    const text = raw.trim();
    const patterns = [
      /(?:search|look\s*up|find)\s+(?:for\s+)?(.+?)\s+on\s+google[.!?]*$/i,
      /search\s+(?:on\s+)?google\s+(?:for\s+)?(.+?)[.!?]*$/i,
      /^google\s+(?:for\s+)?(.+?)[.!?]*$/i,
      /^search\s+(?:for\s+)?(.+?)[.!?]*$/i,
      /गूगल\s+पर\s+(.+?)\s+(?:खोजो|खोजें|सर्च\s*करो|सर्च\s*करें|ढूंढो|ढूँढो)[।.!?]*$/i,
      /(.+?)\s+गूगल\s+पर\s+(?:खोजो|खोजें|सर्च\s*करो|सर्च\s*करें)[।.!?]*$/i,
      /(.+?)\s+(?:सर्च\s*करो|सर्च\s*करें|खोजो|खोजें)[।.!?]*$/i,
      /google\s+(?:par|pe)\s+(.+?)\s+(?:search\s+karo|khojo|dhundo)[.!?]*$/i,
    ];
    for (const re of patterns) {
      const m = text.match(re);
      if (m && m[1] && m[1].trim()) return m[1].trim();
    }
    return "";
  }

  function extractYouTubeQuery(raw) {
    const text = raw.trim();
    const patterns = [
      /(?:search|play|find)\s+(?:for\s+)?(.+?)\s+on\s+you\s*tube[.!?]*$/i,
      /(?:search|open)\s+you\s*tube\s+(?:for\s+)?(.+?)[.!?]*$/i,
      /यूट्यूब\s+पर\s+(.+?)\s+(?:खोजो|खोजें|सर्च\s*करो|चलाओ|प्ले\s*करो)[।.!?]*$/i,
      /you\s*tube\s+(?:par|pe)\s+(.+?)\s+(?:search\s+karo|chalao|play\s+karo)[.!?]*$/i,
    ];
    for (const re of patterns) {
      const m = text.match(re);
      if (m && m[1] && m[1].trim()) return m[1].trim();
    }
    return "";
  }

  function detectIntent(rawInput) {
    const clean = rawInput.trim();
    // 0. Strip wake words like "Hello Jarvis," BEFORE classifying the real command
    const stripped = stripWakeWords(clean);

    // If the user ONLY said a wake word (e.g. "Hello Jarvis" / "नमस्ते जार्विस")
    if (!stripped) {
      return { intent: "hello_jarvis", raw: clean, commandText: "" };
    }

    const q = stripped.toLowerCase().replace(/\s+/g, " ");
    console.info("[J.A.R.V.I.S Command] Normalized:", { raw: clean, commandText: stripped });

    // 1. Language switches
    if (/(switch to hindi|speak in hindi|hindi mode|change language to hindi|हिंदी में|हिन्दी में|हिंदी चालू|हिंदी भाषा|hindi mein)/.test(q)) {
      return { intent: "switch_language_hi", raw: clean, commandText: stripped };
    }
    if (/(switch to english|speak in english|english mode|change language to english|अंग्रेजी में|अंग्रेज़ी में|इंग्लिश में|अंग्रेजी भाषा|english mein)/.test(q)) {
      return { intent: "switch_language_en", raw: clean, commandText: stripped };
    }

    // 2. Utility / voice controls
    if (/(clear\s+(?:the\s+)?(?:activity\s+)?log|reset\s+log|wipe\s+log|साफ़ करो|साफ करो|लॉग मिटाओ|लॉग हटाओ)/.test(q)) {
      return { intent: "clear_log", raw: clean, commandText: stripped };
    }
    if (/(voice\s+on|unmute|turn\s+on\s+voice|enable\s+voice|आवाज़ चालू|आवाज चालू)/.test(q)) {
      return { intent: "voice_on", raw: clean, commandText: stripped };
    }
    if (/(voice\s+off|mute|turn\s+off\s+voice|disable\s+voice|silence|आवाज़ बंद|आवाज बंद|म्यूट)/.test(q)) {
      return { intent: "voice_off", raw: clean, commandText: stripped };
    }

    // 3. Search intents (before generic "open" checks so queries are captured properly)
    const ytQuery = extractYouTubeQuery(stripped);
    if (ytQuery) {
      return { intent: "search_youtube", raw: clean, commandText: stripped, query: ytQuery };
    }
    const googleQuery = extractGoogleQuery(stripped);
    if (googleQuery && !/^(kholo|open|chalu\s+karo|chrome)$/i.test(googleQuery)) {
      return { intent: "search_google", raw: clean, commandText: stripped, query: googleQuery };
    }

    // 4. Open / launch intents — supports English ("open youtube"), Hindi ("यूट्यूब खोलो"),
    //    and Romanized Hinglish ("youtube kholo", "google kholo", "chrome kholo")!
    const wantsOpen =
      /\b(open|launch|start|run|kholo|khol|kholiye|kholen|chalu\s+karo|chalao|start\s+karo)\b/i.test(stripped) ||
      /(खोलो|खोलें|खोलिये|चालू करो|स्टार्ट करो)/.test(stripped);
    if (wantsOpen) {
      // Desktop apps FIRST so "open google chrome" -> open_chrome
      for (const appInfo of DESKTOP_APPS) {
        if (appInfo.re.test(stripped)) {
          return {
            intent: appInfo.app === "chrome" ? "open_chrome" : "open_desktop_app",
            raw: clean,
            commandText: stripped,
            app: appInfo,
          };
        }
      }
      // Known websites
      for (const site of KNOWN_WEBSITES) {
        if (site.re.test(stripped)) {
          return { intent: `open_${site.key}`, raw: clean, commandText: stripped, site };
        }
      }
    }

    // 5. Explicit time vs date detection (only when asking directly about clock time/date, not e.g. "Today's news")
    const asksTime = /\b(current time|what time|tell me the time|clock|samay|waqt)\b|अभी.*समय|समय क्या|वक्त|टाइम बताओ/.test(q);
    const asksDate = /\b(today'?s date|todays date|what is the date|what date|tell me.*date|what day is it|tarikh|tareekh)\b|आज की तारीख|तारीख बताओ|दिनांक|आज कौन सा दिन/.test(q);
    if (asksTime && asksDate) {
      return { intent: "get_time_and_date", raw: clean, commandText: stripped };
    }
    if (asksTime) {
      return { intent: "get_time", raw: clean, commandText: stripped };
    }
    if (asksDate) {
      return { intent: "get_date", raw: clean, commandText: stripped };
    }

    // 6. HUD protocol & telemetry commands
    if (/(overdrive|combat\s+mode|max\s+power|engage\s+boost|ओवरड्राइव|बूस्ट|अधिकतम पावर)/.test(q)) {
      return { intent: "protocol_overdrive", raw: clean, commandText: stripped };
    }
    if (/(standard\s+protocol|normal\s+mode|stand\s+down|disengage|सामान्य प्रोटोकॉल|नॉर्मल मोड|स्टैंडर्ड)/.test(q)) {
      return { intent: "protocol_standard", raw: clean, commandText: stripped };
    }
    if (/^(system\s+status|hud\s+status|status|स्थिति|सिस्टम स्थिति)[.!?]*$/.test(q)) {
      return { intent: "system_status", raw: clean, commandText: stripped };
    }
    if (/^(run\s+diagnostics|diagnostics|run\s+scan|scan|जांच|स्कैन|डायग्नोस्टिक्स)[.!?]*$/.test(q)) {
      return { intent: "diagnostics", raw: clean, commandText: stripped };
    }
    if (/^(arc\s+reactor(?:\s+power)?|reactor\s+power|power|पावर|ऊर्जा|रिएक्टर)[.!?]*$/.test(q)) {
      return { intent: "reactor_power", raw: clean, commandText: stripped };
    }

    // 7. Standalone Greetings, Identity, Help
    if (/^(hello|hi|hey|good\s+morning|good\s+afternoon|good\s+evening|namaste|नमस्ते|सुप्रभात|प्रणाम|हैलो|हेलो)[.!?\s]*$/.test(q)) {
      return { intent: "greeting", raw: clean, commandText: stripped };
    }
    if (/^(who are you|what are you|introduce yourself|तुम कौन हो|आप कौन हैं|तुम कौन|आप कौन|परिचय)[.!?\s]*$/.test(q)) {
      return { intent: "identity", raw: clean, commandText: stripped };
    }
    if (/^(help|commands|what can you do|मदद|सहायता|क्या कर सकते हो|madad)[.!?\s]*$/.test(q)) {
      return { intent: "help", raw: clean, commandText: stripped };
    }

    // 8. Universal Voice Search: any general question/query in English, Hindi, or Hinglish
    //    automatically searches Google in a NEW tab (preserving the full question!).
    if (isUniversalSearchQuery(stripped)) {
      return { intent: "universal_search", raw: clean, commandText: stripped, query: stripped };
    }

    // 9. Honest fallback only for unrecognized single-token/non-question input
    return { intent: "unsupported", raw: clean, commandText: stripped };
  }

  async function processCommandIntent(parsed) {
    const isHindi = state.lang === "hi-IN";
    console.info(`[J.A.R.V.I.S Command] Detected intent: ${parsed.intent}`, parsed);

    switch (parsed.intent) {
      case "switch_language_hi":
        state.lang = "hi-IN";
        applyLanguageUI(false);
        addLog("sys", "Language switched to hi-IN");
        return {
          ok: true,
          status: "success",
          message: "हिंदी भाषा सक्रिय है, सर। बताइए, मैं आपकी क्या मदद कर सकता हूँ?",
        };

      case "switch_language_en":
        state.lang = "en-IN";
        applyLanguageUI(false);
        addLog("sys", "Language switched to en-IN");
        return {
          ok: true,
          status: "success",
          message: "English mode activated, Sir. Ready for your commands.",
        };

      case "clear_log":
        logFeed.innerHTML = "";
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? "एक्टिविटी लॉग साफ़ कर दिया गया है, सर।"
            : "Activity log has been cleared, Sir.",
        };

      case "voice_on":
        setVoiceEnabled(true);
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? "वॉइस आउटपुट चालू कर दिया गया है, सर।"
            : "Text-to-speech voice output is now enabled, Sir.",
        };

      case "voice_off":
        setVoiceEnabled(false);
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? "वॉइस आउटपुट बंद कर दिया गया है, सर।"
            : "Text-to-speech voice output is now muted, Sir.",
        };

      case "universal_search":
      case "search_google": {
        const query = (parsed.query || parsed.commandText || parsed.raw).trim();
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        const label = isHindi ? `Google: "${query}"` : `Google: "${query}"`;

        // Always render a crisp clickable button so the user can open/re-open the search anytime
        showSiteActionButtons({
          url: searchUrl,
          siteLabel: label,
          primaryLabel: isHindi ? "Google पर खोजें ↗" : "Search Google ↗",
          hereLabel: isHindi ? "इसी टैब में खोलें" : "Open Here",
          autoNavigate: false,
        });

        // Priority 1: Use local Python FastAPI backend to open a NEW browser tab cleanly
        // (100% immune to browser popup blockers even for asynchronous voice recognition!)
        const backendRes = await sendToDesktopBackend("search_google", parsed.raw, { query });
        if (backendRes.connected && backendRes.ok) {
          return {
            ok: true,
            status: "success",
            message: buildSearchResponse(query, true, isHindi, false),
          };
        }

        // Priority 2: If backend is offline and this came from a direct user gesture (typed/click),
        // safely check pre-opened popup result from executeCommand (never call window.open async on voice!)
        if (parsed._preOpenedWindow) {
          return {
            ok: true,
            status: "success",
            message: buildSearchResponse(query, true, isHindi, false),
          };
        }

        if (parsed._popupBlocked) {
          return {
            ok: false,
            status: "blocked",
            message: buildSearchResponse(query, false, isHindi, true),
          };
        }

        // Honest message when backend is offline and voice callback cannot bypass popup blocker
        return {
          ok: true,
          status: "action_ready",
          message: buildSearchResponse(query, false, isHindi, false),
        };
      }

      case "search_youtube": {
        const query = (parsed.query || parsed.commandText || parsed.raw).trim();
        const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
        const label = isHindi ? `YouTube पर "${query}"` : `YouTube: "${query}"`;

        showSiteActionButtons({
          url: ytUrl,
          siteLabel: label,
          primaryLabel: isHindi ? "YouTube पर खोजें ↗" : "Search YouTube ↗",
          hereLabel: isHindi ? "इसी टैब में खोलें" : "Open Here",
          autoNavigate: false,
        });

        const backendRes = await sendToDesktopBackend("search_youtube", parsed.raw, { query });
        if (backendRes.connected && backendRes.ok) {
          return {
            ok: true,
            status: "success",
            message: isHindi
              ? `YouTube पर "${query}" नए टैब में खोज रहा हूँ, सर।`
              : `Searching YouTube for "${query}" in a new tab, Sir.`,
          };
        }

        if (parsed._preOpenedWindow) {
          return {
            ok: true,
            status: "success",
            message: isHindi
              ? `YouTube पर "${query}" नए टैब में खोज रहा हूँ, सर।`
              : `Searching YouTube for "${query}" in a new tab, Sir.`,
          };
        }

        return {
          ok: !parsed._popupBlocked,
          status: parsed._popupBlocked ? "blocked" : "action_ready",
          message: parsed._popupBlocked
            ? isHindi
              ? `ब्राउज़र ने YouTube सर्च टैब ब्लॉक कर दिया ("${query}")। नीचे बटन पर क्लिक करें।`
              : `Your browser blocked the automatic YouTube tab for "${query}", Sir. Please click "Search YouTube" below.`
            : isHindi
              ? `"${query}" की YouTube खोज तैयार है, सर। खोलने के लिए नीचे दिए बटन पर क्लिक करें।`
              : `YouTube search for "${query}" is ready, Sir. Click "Search YouTube" to open it in a new tab.`,
        };
      }

      case "open_chrome":
      case "open_desktop_app": {
        const appLabel = isHindi ? parsed.app.nameHi : parsed.app.name;
        const backendIntent = `open_${parsed.app.app}`;
        const backendResult = await sendToDesktopBackend(backendIntent, parsed.raw, {
          app: parsed.app.app,
        });

        if (backendResult.connected) {
          // If backend fell back to default browser, also surface the direct clickable link
          if (backendResult.ok && backendResult.launch_mode === "browser_fallback" && backendResult.fallback_url) {
            showSiteActionButtons({
              url: backendResult.fallback_url,
              siteLabel: appLabel,
              primaryLabel: isHindi ? `${appLabel} वेब खोलें ↗` : `Open ${appLabel} Web ↗`,
              hereLabel: isHindi ? "इसी टैब में खोलें" : "Open Here",
              autoNavigate: false,
            });
          }
          return {
            ok: backendResult.ok,
            status: backendResult.ok ? "success" : "error",
            message:
              backendResult.message ||
              (backendResult.ok
                ? isHindi
                  ? `${appLabel} खोल दिया गया है, सर।`
                  : `${appLabel} has been launched, Sir.`
                : isHindi
                  ? `Python बैकएंड ${appLabel} नहीं खोल सका, सर।`
                  : `The Python backend failed to launch ${appLabel}, Sir.`),
          };
        }

        // Python backend is unreachable: never fake desktop app launch!
        // If this app has a web version, offer safe popup-free browser fallback buttons.
        if (parsed.app.fallbackUrl) {
          const btnLabel = isHindi ? `${appLabel} वेब खोलें ↗` : `Open ${appLabel} ↗`;
          showSiteActionButtons({
            url: parsed.app.fallbackUrl,
            siteLabel: appLabel,
            primaryLabel: btnLabel,
            hereLabel: isHindi ? "इसी टैब में खोलें" : "Open Here",
            autoNavigate: false,
          });
          return {
            ok: true,
            status: "action_ready",
            message: isHindi
              ? `डेस्कटॉप बैकएंड ऑफ़लाइन है इसलिए ${appLabel} ऐप की जांच नहीं हो सकी। वेब वर्ज़न खोलने के लिए "${btnLabel}" या "इसी टैब में खोलें" दबाएं।`
              : `Desktop backend is offline, so I couldn't check if ${appLabel} is installed. Click "${btnLabel}" to open the web version in a new tab or "Open Here" for this tab.`,
          };
        }

        return {
          ok: false,
          status: "error",
          message: isHindi
            ? `${appLabel} लॉन्च करने के लिए Python बैकएंड (${JARVIS_BACKEND_CONFIG.endpoint}) चालू होना आवश्यक है, सर।`
            : `Cannot launch ${appLabel} because the Python FastAPI backend at ${JARVIS_BACKEND_CONFIG.endpoint} is not running, Sir.`,
        };
      }

      case "open_youtube":
      case "open_google":
      case "open_gmail":
      case "open_github":
      case "open_wikipedia":
      case "open_maps":
      case "open_whatsapp": {
        const siteLabel = isHindi ? parsed.site.nameHi : parsed.site.name;
        const primaryBtnLabel = isHindi ? `${siteLabel} खोलें ↗` : `Open ${siteLabel} ↗`;

        // Never use window.open() inside async voice recognition callbacks!
        // Show a real clickable <a> button for opening in a new tab (never blocked)
        // AND safely navigate the current tab via window.location.href after a short beat.
        showSiteActionButtons({
          url: parsed.site.url,
          siteLabel,
          primaryLabel: primaryBtnLabel,
          stayLabel: isHindi ? "यहीं रुकें" : "Cancel",
          autoNavigate: true,
        });

        clearTimeout(state.navTimer);
        state.navTimer = setTimeout(() => {
          navigateCurrentTab(parsed.site.url, siteLabel);
        }, 1400);

        return {
          ok: true,
          status: "action_ready",
          message: isHindi
            ? `${siteLabel} इसी टैब में खोला जा रहा है, सर। नए टैब के लिए "${primaryBtnLabel}" पर क्लिक करें या रद्द करें।`
            : `Preparing to navigate to ${siteLabel} in this tab, Sir. Click "${primaryBtnLabel}" for a new tab, or Cancel to stay here.`,
        };
      }

      case "get_time": {
        const now = new Date();
        const timeStr = now.toLocaleTimeString(isHindi ? "hi-IN" : "en-IN", {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: !state.use24Hour,
        });
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? `अभी समय ${timeStr} है, सर।`
            : `The current time is ${timeStr}, Sir.`,
        };
      }

      case "get_date": {
        const now = new Date();
        const dateStr = now.toLocaleDateString(isHindi ? "hi-IN" : "en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        });
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? `आज की तारीख ${dateStr} है, सर।`
            : `Today's date is ${dateStr}, Sir.`,
        };
      }

      case "get_time_and_date": {
        const now = new Date();
        const timeStr = now.toLocaleTimeString(isHindi ? "hi-IN" : "en-IN", {
          hour: "numeric",
          minute: "2-digit",
          hour12: !state.use24Hour,
        });
        const dateStr = now.toLocaleDateString(isHindi ? "hi-IN" : "en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        });
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? `अभी समय ${timeStr} है और आज ${dateStr} है, सर।`
            : `It is currently ${timeStr} on ${dateStr}, Sir.`,
        };
      }

      case "protocol_overdrive":
        state.protocol = "overdrive";
        shell.setAttribute("data-protocol", "overdrive");
        hudProtocolEl.textContent = "OVERDRIVE";
        subDefenseEl.textContent = "OVERDRIVE";
        reactorStabilityEl.textContent = "BOOSTED";
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? "ओवरड्राइव HUD प्रोटोकॉल सक्रिय है, सर। रिंग की गति बढ़ा दी गई है।"
            : "Overdrive HUD protocol engaged, Sir. Holographic ring rotation accelerated.",
        };

      case "protocol_standard":
        state.protocol = "standard";
        shell.removeAttribute("data-protocol");
        hudProtocolEl.textContent = "STANDARD";
        subDefenseEl.textContent = "ARMED";
        reactorStabilityEl.textContent = "OPTIMAL";
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? "सामान्य HUD प्रोटोकॉल बहाल कर दिया गया है, सर।"
            : "Standard HUD protocol restored, Sir. Ring speeds normalized.",
        };

      case "system_status":
        return {
          ok: true,
          status: "info",
          message: isHindi
            ? `HUD डिस्प्ले ऑनलाइन है (सिम्युलेटेड टेलीमेट्री: ${powerPctEl.textContent}% कोर, ${reactorOutputEl.textContent})। असली लैपटॉप सिस्टम जानकारी के लिए Python बैकएंड आवश्यक है।`
            : `The J.A.R.V.I.S web HUD is online (simulated display telemetry: ${powerPctEl.textContent}% core, ${reactorOutputEl.textContent}). Real PC metrics require a Python backend.`,
        };

      case "diagnostics":
        return {
          ok: true,
          status: "info",
          message: isHindi
            ? `ब्राउज़र जांच: SpeechRecognition ${window.SpeechRecognition || window.webkitSpeechRecognition ? "उपलब्ध" : "अनुपलब्ध"}, SpeechSynthesis ${"speechSynthesis" in window ? "उपलब्ध" : "अनुपलब्ध"}, नेटवर्क ${navigator.onLine ? "ऑनलाइन" : "ऑफ़लाइन"}, Python बैकएंड ${JARVIS_BACKEND_CONFIG.online ? "ऑनलाइन" : "ऑफ़लाइन"}।`
            : `Browser diagnostics: SpeechRecognition ${window.SpeechRecognition || window.webkitSpeechRecognition ? "available" : "unavailable"}, SpeechSynthesis ${"speechSynthesis" in window ? "available" : "unavailable"}, Network ${navigator.onLine ? "online" : "offline"}, Python backend ${JARVIS_BACKEND_CONFIG.online ? "online" : "offline"}.`,
        };

      case "reactor_power":
        return {
          ok: true,
          status: "info",
          message: isHindi
            ? `सिम्युलेटेड आर्क रिएक्टर रीडआउट ${reactorOutputEl.textContent} और तापमान ${reactorTempEl.textContent} है, सर।`
            : `The simulated arc reactor readout currently shows ${reactorOutputEl.textContent} at ${reactorTempEl.textContent}, Sir.`,
        };

      case "weather":
        return {
          ok: false,
          status: "unsupported",
          message: isHindi
            ? "लाइव मौसम API अभी कनेक्ट नहीं है, सर। गलत डेटा दिखाने से बचने के लिए मैं इसे अभी असमर्थित चिह्नित कर रहा हूँ।"
            : "Live weather data is not connected yet, Sir. I won't make up a forecast — connect a weather API or Python backend to enable this feature.",
        };

      case "hello_jarvis":
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? "नमस्ते सर, मैं आपकी क्या मदद कर सकता हूँ?"
            : "Hello Sir, how can I help you?",
        };

      case "greeting":
        return {
          ok: true,
          status: "success",
          message: isHindi
            ? "सुप्रभात सर। आप कौन-सा कमांड चलाना चाहते हैं?"
            : "Good morning, Sir. Which command would you like to run?",
        };

      case "identity":
        return {
          ok: true,
          status: "info",
          message: isHindi
            ? "मैं जार्विस हूँ — आपका होलोग्राफिक वॉइस असिस्टेंट। मैं अभी वेबसाइट खोलना, Google/YouTube सर्च करना, समय और तारीख बताना, और हिंदी/अंग्रेज़ी में बात करना सपोर्ट करता हूँ। डेस्कटॉप ऐप कंट्रोल के लिए Python बैकएंड जोड़ा जा सकता है।"
            : "I am J.A.R.V.I.S. Right now in the browser I can open websites (YouTube, Google, Gmail, GitHub), search Google or YouTube, tell the current time and date, switch between English and Hindi, and toggle HUD modes. Desktop app control requires a Python backend.",
        };

      case "help":
        return {
          ok: true,
          status: "info",
          message: isHindi
            ? "उपलब्ध कमांड: नमस्ते जार्विस • यूट्यूब खोलो • गूगल खोलो • गूगल पर [विषय] खोजो • समय बताओ • आज की तारीख • ओवरड्राइव • सामान्य • अंग्रेज़ी में बोलो। नोट: क्रोम या डेस्कटॉप ऐप के लिए Python बैकएंड आवश्यक है।"
            : "Supported browser commands: Hello Jarvis • Open YouTube • Open Google • Search for [topic] on Google • Tell me the current time • Tell me today's date • Overdrive • Standard • Switch to Hindi. Note: Open Chrome and desktop apps need a Python backend.",
        };

      default:
        return {
          ok: false,
          status: "unsupported",
          message: isHindi
            ? `क्षमा करें सर, "${parsed.raw}" कमांड अभी समर्थित नहीं है या लागू नहीं किया गया है। आप "यूट्यूब खोलो", "गूगल पर कुछ खोजो", "समय बताओ", या "मदद" कह सकते हैं।`
            : `Sorry Sir, the command "${parsed.raw}" is not implemented yet. Try: "Hello Jarvis", "Open YouTube", "Open Google", "Search for something on Google", "Tell me the current time", or "Tell me today's date".`,
        };
    }
  }

  async function executeCommand(rawText, source = "text") {
    const cleaned = rawText.trim();
    if (!cleaned) return;

    stopListening();
    cancelSpeech();
    clearActionBar();
    clearInterval(state.typeTimer);
    clearTimeout(state.resetTimer);

    // Show the recognized/normalized question clearly in the transcript bar
    const parsed = detectIntent(cleaned);
    const displayHeard =
      parsed.commandText && parsed.commandText !== cleaned ? parsed.commandText : cleaned;
    setTranscript(source === "voice" ? `"${displayHeard}"` : displayHeard, "final");
    addLog("user", source === "voice" ? `[VOICE] ${cleaned}` : cleaned);

    // If it's a web search triggered by direct text/click AND the Python backend
    // isn't online, try opening synchronously inside the user gesture call stack
    // so popup blockers won't block it (and detect honestly if blocked!).
    const isSearchIntent =
      parsed.intent === "universal_search" ||
      parsed.intent === "search_google" ||
      parsed.intent === "search_youtube";

    if (isSearchIntent && source === "text" && !JARVIS_BACKEND_CONFIG.online) {
      const q = (parsed.query || parsed.commandText || parsed.raw).trim();
      const targetUrl =
        parsed.intent === "search_youtube"
          ? `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
          : `https://www.google.com/search?q=${encodeURIComponent(q)}`;
      try {
        const win = window.open(targetUrl, "_blank", "noopener,noreferrer");
        parsed._preOpenedWindow = Boolean(win);
        parsed._popupBlocked = !win;
      } catch {
        parsed._preOpenedWindow = false;
        parsed._popupBlocked = true;
      }
    }

    setMode("processing");
    playUiChime(440, 660);

    setTimeout(async () => {
      const outcome = await processCommandIntent(parsed);
      if (outcome.status !== "action_ready") {
        addLog(outcome.ok ? "jarvis" : "sys", outcome.message);
      } else {
        addLog("sys", outcome.message);
      }
      if (outcome.ok) {
        setMode("speaking");
        const willSpeak = speak(outcome.message);
        typeResponse(outcome.message, willSpeak);
      } else {
        setMode("error");
        speak(outcome.message, { preserveMode: true });
        typeResponse(outcome.message, false);
        clearTimeout(state.resetTimer);
      }
    }, isSearchIntent ? 120 : 280);
  }

  // --------------------------------------------------------------------------
  // Microphone / Web Speech API + Diagnostics & Strict Error Handling
  // --------------------------------------------------------------------------
  let isRequestingMic = false;

  function logSpeechDiagnostics(context, extra = {}) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    console.info(`[J.A.R.V.I.S Speech] ${context}`, {
      supported: Boolean(SpeechRecognition),
      constructorName: SpeechRecognition ? SpeechRecognition.name || "SpeechRecognition" : "none",
      lang: state.lang,
      secureContext: window.isSecureContext,
      origin: window.location.origin,
      protocol: window.location.protocol,
      online: navigator.onLine,
      ...extra,
    });
  }

  function showVoiceError(category, transcriptLabel, message, logSummary, debugDetail) {
    stopListening();
    clearInterval(state.typeTimer);
    clearTimeout(state.resetTimer);
    setMode("error");
    setTranscript(transcriptLabel, "idle");
    responseText.textContent = message;
    addLog("sys", logSummary);
    playUiChime(320, 210);

    console.error(`[J.A.R.V.I.S Speech] Error (${category}): ${logSummary}`, {
      category,
      online: navigator.onLine,
      secureContext: window.isSecureContext,
      origin: window.location.origin,
      detail: debugDetail || null,
    });
  }

  async function checkMicrophonePermission() {
    // Query permission API safely without locking the audio hardware
    if (navigator.permissions && typeof navigator.permissions.query === "function") {
      try {
        const status = await navigator.permissions.query({ name: "microphone" });
        console.info(`[J.A.R.V.I.S Speech] Permission state: ${status.state}`);
        if (status.state === "denied") {
          return { ok: false, category: "permission-denied", reason: "Permissions API reported denied" };
        }
        if (status.state === "granted") {
          return { ok: true, state: "granted" };
        }
      } catch (err) {
        console.warn("[J.A.R.V.I.S Speech] Permissions API query unavailable:", err?.message || err);
      }
    }

    // Prompt for microphone permission if available, then immediately release
    // tracks so SpeechRecognition has exclusive, contention-free mic access.
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function") {
      let tempStream = null;
      try {
        tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        return { ok: true, state: "granted" };
      } catch (err) {
        const name = err?.name || "Error";
        console.error("[J.A.R.V.I.S Speech] getUserMedia error:", name, err?.message || "");
        if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
          return { ok: false, category: "permission-denied", reason: `${name}: ${err?.message || ""}` };
        }
        if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          return { ok: false, category: "audio-capture", reason: `${name}: ${err?.message || ""}` };
        }
        return { ok: false, category: "audio-capture", reason: `${name}: ${err?.message || ""}` };
      } finally {
        if (tempStream) {
          tempStream.getTracks().forEach((track) => track.stop());
        }
      }
    }

    return { ok: true, state: "unknown" };
  }

  function detachMicStream() {
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    analyser = null;
    freqData = null;
  }

  function stopListening() {
    isRequestingMic = false;
    if (recognition) {
      const activeRec = recognition;
      recognition = null;
      try {
        activeRec.onstart = null;
        activeRec.onaudiostart = null;
        activeRec.onspeechstart = null;
        activeRec.onspeechend = null;
        activeRec.onresult = null;
        activeRec.onerror = null;
        activeRec.onend = null;
        activeRec.abort();
      } catch (err) {
        console.warn("[J.A.R.V.I.S Speech] Error aborting previous session:", err?.message || err);
      }
    }
    detachMicStream();
    if (state.mode === "listening") setMode("standby");
  }

  async function toggleMicrophone() {
    // Prevent overlapping async permission requests from rapid clicks
    if (isRequestingMic) {
      console.warn("[J.A.R.V.I.S Speech] Microphone initialization already in progress.");
      return;
    }

    // If currently listening, stop cleanly
    if (state.mode === "listening") {
      const loc = getLocale();
      console.info("[J.A.R.V.I.S Speech] Stopping active listening session.");
      stopListening();
      setTranscript(loc.noCapturedTranscript, "idle");
      responseText.textContent = loc.micStopped;
      playUiChime(580, 360);
      return;
    }

    const activeLang = state.lang;
    const loc = getLocale();
    const isHindi = activeLang === "hi-IN";

    // 1. Check browser support using standard + webkit prefixes
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showVoiceError(
        "unsupported-browser",
        isHindi ? "त्रुटि // ब्राउज़र असमर्थित" : "ERROR // Unsupported browser",
        isHindi
          ? "यह ब्राउज़र Web Speech API का समर्थन नहीं करता है, सर। कृपया Google Chrome या Microsoft Edge का उपयोग करें।"
          : "Web Speech API is not supported in this browser, Sir. Please open this page in Google Chrome or Microsoft Edge, or use the command box below.",
        "Speech recognition unsupported in this browser.",
        { userAgent: navigator.userAgent }
      );
      return;
    }

    // 2. Check secure context warning (localhost / 127.0.0.1 / https are required)
    if (!window.isSecureContext) {
      showVoiceError(
        "insecure-context",
        isHindi ? "त्रुटि // असुरक्षित कनेक्शन" : "ERROR // Insecure origin",
        isHindi
          ? `वॉइस रिकग्निशन के लिए HTTPS या localhost/127.0.0.1 आवश्यक है (वर्तमान: ${window.location.origin})।`
          : `Voice recognition requires HTTPS or localhost/127.0.0.1 (current origin: ${window.location.origin}). Please serve the page locally or over HTTPS.`,
        `Insecure context blocked speech recognition (${window.location.origin}).`,
        { origin: window.location.origin, protocol: window.location.protocol }
      );
      return;
    }

    // Always clean up any previous error/session before restarting
    stopListening();
    cancelSpeech();
    clearActionBar();
    clearInterval(state.typeTimer);
    clearTimeout(state.resetTimer);

    isRequestingMic = true;
    setMode("listening");
    playUiChime(520, 920);
    setTranscript(loc.checkingPermTranscript, "interim");
    responseText.textContent = loc.initializingMsg;
    logSpeechDiagnostics(`Starting microphone session (${activeLang})`);

    // 3. Explicit permission check (releases temporary stream before SpeechRecognition starts)
    const perm = await checkMicrophonePermission();
    isRequestingMic = false;

    if (!perm.ok) {
      if (perm.category === "permission-denied") {
        showVoiceError(
          "permission-denied",
          isHindi ? "त्रुटि // अनुमति अस्वीकृत" : "ERROR // Permission denied",
          isHindi
            ? "माइक्रोफ़ोन अनुमति अस्वीकृत है, सर। कृपया ब्राउज़र साइट सेटिंग्स में माइक्रोफ़ोन की अनुमति दें और फिर से प्रयास करें।"
            : "Microphone permission denied, Sir. Click the lock/site-info icon in your browser address bar, allow Microphone access, then click the center mic to retry.",
          "Microphone permission denied.",
          perm.reason
        );
      } else {
        showVoiceError(
          "audio-capture",
          isHindi ? "त्रुटि // माइक्रोफ़ोन उपलब्ध नहीं" : "ERROR // Microphone unavailable",
          isHindi
            ? "कोई माइक्रोफ़ोन नहीं मिला या यह किसी अन्य ऐप में व्यस्त है, सर। कृपया अपना डिवाइस जांचें।"
            : "No usable microphone was found or it is busy in another app, Sir. Check your input device and click the center mic to retry.",
          "Microphone capture unavailable.",
          perm.reason
        );
      }
      return;
    }

    // Bail out if user switched modes or cancelled while awaiting permission
    if (state.mode !== "listening") {
      return;
    }

    // 4. Warn if browser reports offline before hitting cloud speech endpoint
    if (navigator.onLine === false) {
      showVoiceError(
        "network",
        isHindi ? "त्रुटि // नेटवर्क ऑफ़लाइन" : "ERROR // Network offline",
        isHindi
          ? "वॉइस रिकग्निशन नेटवर्क त्रुटि: इंटरनेट कनेक्शन बंद है। टेक्स्ट-टू-स्पीच और टाइप किए गए कमांड अभी भी काम करेंगे।"
          : "Voice recognition network error: your device appears offline. Speech-to-text requires an active internet connection. Text-to-speech and typed commands still work.",
        "Speech recognition network error (offline).",
        { onLine: navigator.onLine }
      );
      return;
    }

    // 5. Start fresh SpeechRecognition instance with active language (en-IN or hi-IN)
    try {
      const rec = new SpeechRecognition();
      recognition = rec;
      rec.lang = activeLang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      let finalTranscript = "";
      let handledError = false;

      rec.onstart = () => {
        console.info(`[J.A.R.V.I.S Speech] Recognition started (lang=${activeLang}).`);
        if (state.mode === "listening") {
          setTranscript(loc.listeningTranscript, "interim");
          responseText.textContent = loc.listeningHint;
        }
      };

      rec.onaudiostart = () => {
        console.info("[J.A.R.V.I.S Speech] Audio capture started.");
      };

      rec.onspeechstart = () => {
        console.info("[J.A.R.V.I.S Speech] Speech detected.");
      };

      rec.onspeechend = () => {
        console.info("[J.A.R.V.I.S Speech] Speech ended.");
      };

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += chunk;
          } else {
            interim += chunk;
          }
        }
        const liveText = (finalTranscript || interim).trim();
        console.info("[J.A.R.V.I.S Speech] Result:", {
          lang: activeLang,
          finalTranscript: finalTranscript.trim(),
          interim: interim.trim(),
        });
        if (liveText) {
          setTranscript(`"${liveText}"`, finalTranscript ? "final" : "interim");
          responseText.textContent = isHindi ? `सुना गया: "${liveText}"` : `Heard: "${liveText}"`;
        }
      };

      rec.onerror = (event) => {
        const code = event?.error || "unknown";
        const detail = {
          lang: activeLang,
          error: code,
          message: event?.message || "(no message provided by browser)",
          online: navigator.onLine,
          userAgent: navigator.userAgent,
        };
        console.error(`[J.A.R.V.I.S Speech] onerror fired: ${code}`, detail);

        handledError = true;
        if (code === "aborted") {
          stopListening();
          return;
        }

        if (code === "network") {
          const hint = navigator.onLine
            ? isHindi
              ? "ब्राउज़र की स्पीच सेवा तक पहुँच नहीं हो सकी (फ़ायरवॉल, VPN या एम्बेडेड ब्राउज़र के कारण)। कृपया Google Chrome या Edge में http://127.0.0.1:5500/index.html खोलकर जांचें।"
              : "The browser's cloud speech service could not be reached (common with firewalls, VPNs, or embedded/non-Chrome browsers). Open http://127.0.0.1:5500/index.html in Google Chrome or Edge to test, or use the command box below. Text-to-speech still works."
            : isHindi
              ? "इंटरनेट कनेक्शन बंद प्रतीत होता है। कृपया ऑनलाइन आकर पुनः प्रयास करें।"
              : "Your device appears offline. Reconnect to the internet and click the mic to retry. Text-to-speech and typed commands still work.";
          showVoiceError(
            "network",
            isHindi ? "त्रुटि // नेटवर्क समस्या" : "ERROR // Speech service network error",
            isHindi
              ? `वॉइस रिकग्निशन नेटवर्क त्रुटि (code: network)। ${hint}`
              : `Voice recognition network error (code: network). ${hint}`,
            `Recognition error (${activeLang}): network`,
            detail
          );
          return;
        }

        if (code === "not-allowed" || code === "service-not-allowed") {
          showVoiceError(
            "permission-denied",
            isHindi ? "त्रुटि // अनुमति अस्वीकृत" : "ERROR // Permission denied",
            isHindi
              ? `माइक्रोफ़ोन अनुमति अस्वीकृत है (code: ${code})। ब्राउज़र सेटिंग्स में अनुमति देकर फिर से प्रयास करें।`
              : `Microphone permission denied (code: ${code}). Allow microphone access for this site in your browser settings, then click the center mic to retry.`,
            `Recognition error (${activeLang}): ${code}`,
            detail
          );
          return;
        }

        if (code === "audio-capture") {
          showVoiceError(
            "audio-capture",
            isHindi ? "त्रुटि // ऑडियो कैप्चर विफल" : "ERROR // Audio capture failed",
            isHindi
              ? "माइक्रोफ़ोन से ऑडियो कैप्चर नहीं हो सका (code: audio-capture)। जांचें कि माइक जुड़ा है और किसी अन्य ऐप में व्यस्त नहीं है।"
              : "Unable to capture audio from your microphone (code: audio-capture). Confirm a mic is connected and not in use by another app, then retry.",
            `Recognition error (${activeLang}): audio-capture`,
            detail
          );
          return;
        }

        if (code === "no-speech") {
          stopListening();
          setTranscript(loc.noSpeechTranscript, "idle");
          responseText.textContent = loc.noSpeechMsg;
          addLog("sys", `Recognition ended (${activeLang}): no-speech`);
          return;
        }

        if (code === "language-not-supported") {
          showVoiceError(
            "language-not-supported",
            isHindi ? `त्रुटि // भाषा (${activeLang}) असमर्थित` : `ERROR // Language (${activeLang}) unsupported`,
            isHindi
              ? `इस ब्राउज़र या डिवाइस में ${activeLang} वॉइस रिकग्निशन समर्थित नहीं है। आप अंग्रेज़ी (en-IN) चुन सकते हैं या नीचे हिंदी में टाइप कर सकते हैं।`
              : `Speech recognition for ${activeLang} is not supported on this browser/device. Try switching languages or typing your command below.`,
            `Recognition error: language-not-supported (${activeLang})`,
            detail
          );
          return;
        }

        showVoiceError(
          code,
          isHindi ? `त्रुटि // ${code}` : `ERROR // ${code}`,
          isHindi
            ? `वॉइस रिकग्निशन विफल रहा (code: ${code})। फिर से प्रयास करें या नीचे आदेश लिखें।`
            : `Voice recognition failed (code: ${code}). Click the center microphone to retry, or enter a command below.`,
          `Recognition error (${activeLang}): ${code}`,
          detail
        );
      };

      rec.onend = () => {
        console.info("[J.A.R.V.I.S Speech] Recognition ended.", {
          lang: activeLang,
          handledError,
          finalTranscript: finalTranscript.trim(),
        });
        detachMicStream();
        if (recognition === rec) recognition = null;
        if (handledError) return;

        const heard = finalTranscript.trim();
        if (heard) {
          executeCommand(heard, "voice");
        } else if (state.mode === "listening") {
          setMode("standby");
          setTranscript(loc.noCapturedTranscript, "idle");
          responseText.textContent = loc.noCapturedMsg;
        }
      };

      rec.start();
    } catch (err) {
      console.error("[J.A.R.V.I.S Speech] Exception starting recognition:", err);
      showVoiceError(
        "start-failed",
        isHindi ? "त्रुटि // प्रारंभ विफल" : "ERROR // Start failed",
        isHindi
          ? `वॉइस रिकग्निशन शुरू करने में समस्या आई (${err?.name || "Error"}: ${err?.message || "unknown"})।`
          : `Unable to start voice recognition (${err?.name || "Error"}: ${err?.message || "unknown"}). Click the center microphone to retry.`,
        `Recognition start exception (${activeLang}): ${err?.name || "Error"}`,
        { name: err?.name, message: err?.message }
      );
    }
  }

  function setVoiceEnabled(enabled) {
    state.voiceEnabled = enabled;
    voiceToggleBtn.setAttribute("aria-pressed", String(enabled));
    voiceToggleLabel.textContent = enabled ? "VOICE ON" : "VOICE OFF";
    subVoiceEl.textContent = enabled ? "ACTIVE" : "STANDBY";
    if (!enabled) {
      cancelSpeech();
      if (state.mode === "speaking") setMode("standby");
    }
  }

  // --------------------------------------------------------------------------
  // Live Telemetry Fluctuation Loop
  // --------------------------------------------------------------------------
  function updateTelemetry() {
    const isBoost = state.protocol === "overdrive";
    const isBusy = state.mode === "processing" || state.mode === "listening";

    const powerPct = isBoost ? 100 : Math.min(99, Math.max(94, 97 + Math.round(Math.random() * 2 - 1)));
    const offset = RING_CIRCUMFERENCE * (1 - powerPct / 100);
    powerRing.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    powerRing.style.strokeDashoffset = `${offset.toFixed(2)}`;
    powerPctEl.textContent = powerPct;

    const output = isBoost
      ? (4.6 + Math.random() * 0.45).toFixed(2)
      : (3.72 + Math.random() * 0.28).toFixed(2);
    reactorOutputEl.textContent = `${output} GJ/s`;

    const temp = isBoost ? Math.round(338 + Math.random() * 14) : Math.round(309 + Math.random() * 8);
    reactorTempEl.textContent = `${temp} K`;

    const cpu = isBoost ? Math.round(56 + Math.random() * 18) : isBusy ? Math.round(38 + Math.random() * 18) : Math.round(18 + Math.random() * 14);
    const mem = Math.round(39 + Math.random() * 9);
    const sync = isBoost ? 100 : Math.round(97 + Math.random() * 2);
    const net = Math.round(790 + Math.random() * 160);

    cpuValEl.textContent = `${cpu}%`;
    cpuBarEl.style.width = `${cpu}%`;
    memValEl.textContent = `${mem}%`;
    memBarEl.style.width = `${mem}%`;
    syncValEl.textContent = `${sync}%`;
    syncBarEl.style.width = `${sync}%`;
    netValEl.textContent = `${net} Mb/s`;
    netBarEl.style.width = `${Math.min(100, Math.round(net / 10))}%`;

    state.azimuth = (state.azimuth + (isBoost ? 3.2 : 0.7)) % 360;
    if (hudAzimuthEl) hudAzimuthEl.textContent = `${state.azimuth.toFixed(1)}°`;
    if (hudLatencyEl) hudLatencyEl.textContent = `${(0.6 + Math.random() * 0.6).toFixed(1)} ms`;
    if (hudShieldEl) hudShieldEl.textContent = isBoost ? "112.4%" : "100.0%";

    const baseFreq = state.mode === "listening" ? 512 : isBoost ? 640 : 432;
    waveFreqEl.textContent = `${Math.round(baseFreq + (Math.random() * 26 - 13))} Hz`;
    waveGainEl.textContent = `${(0.32 + state.audioEnergy * 0.75).toFixed(2)} dB`;
    subUplinkEl.textContent = net > 880 ? "PEAK" : "LOCKED";
  }

  // --------------------------------------------------------------------------
  // Ambient Background Particle Network Canvas
  // --------------------------------------------------------------------------
  const particles = [];
  function resizeBgCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgCanvas.width = Math.floor(window.innerWidth * dpr);
    bgCanvas.height = Math.floor(window.innerHeight * dpr);
    bgCanvas.style.width = `${window.innerWidth}px`;
    bgCanvas.style.height = `${window.innerHeight}px`;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    particles.length = 0;
    const count = Math.min(56, Math.max(26, Math.floor(window.innerWidth / 28)));
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 0.6,
        alpha: Math.random() * 0.48 + 0.16,
      });
    }
  }

  function renderBgCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    bgCtx.clearRect(0, 0, w, h);

    // Subtle drifting dots
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10;
      if (p.y > h + 10) p.y = -10;

      bgCtx.beginPath();
      bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      bgCtx.fillStyle = `rgba(0, 225, 255, ${p.alpha})`;
      bgCtx.fill();

      // Delicate nearby constellation lines
      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const dx = p.x - q.x;
        const dy = p.y - q.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120) {
          bgCtx.beginPath();
          bgCtx.moveTo(p.x, p.y);
          bgCtx.lineTo(q.x, q.y);
          bgCtx.strokeStyle = `rgba(0, 195, 255, ${(1 - dist / 120) * 0.12})`;
          bgCtx.lineWidth = 0.7;
          bgCtx.stroke();
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // Live Audio Waveform Canvas
  // --------------------------------------------------------------------------
  let wavePhase = 0;
  function renderWaveform() {
    const w = waveCanvas.width;
    const h = waveCanvas.height;
    const midY = h / 2;

    waveCtx.clearRect(0, 0, w, h);

    // Center baseline
    waveCtx.strokeStyle = "rgba(0, 225, 255, 0.16)";
    waveCtx.lineWidth = 1;
    waveCtx.beginPath();
    waveCtx.moveTo(0, midY);
    waveCtx.lineTo(w, midY);
    waveCtx.stroke();

    // Vertical subtle guide lines
    waveCtx.strokeStyle = "rgba(0, 225, 255, 0.06)";
    for (let x = 28; x < w; x += 28) {
      waveCtx.beginPath();
      waveCtx.moveTo(x, 0);
      waveCtx.lineTo(x, h);
      waveCtx.stroke();
    }

    let liveLevel = 0;
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < freqData.length; i++) sum += freqData[i];
      liveLevel = sum / (freqData.length * 255);
    }

    const modeAmp =
      state.mode === "listening"
        ? Math.max(0.55, liveLevel * 2.4)
        : state.mode === "processing"
          ? 0.72
          : state.mode === "speaking"
            ? 0.68 + Math.abs(Math.sin(wavePhase * 1.45)) * 0.28
            : state.mode === "error"
              ? 0.14
              : state.protocol === "overdrive"
                ? 0.48
                : 0.22;

    state.audioEnergy += (modeAmp - state.audioEnergy) * 0.12;
    wavePhase += state.mode === "standby" ? 0.06 : state.mode === "speaking" ? 0.18 : 0.14;

    // Live subtle holographic core glow modulation while listening or speaking
    if (coreAmbientGlow && (state.mode === "listening" || state.mode === "speaking")) {
      const glowScale = 0.94 + Math.min(0.28, state.audioEnergy * 0.26);
      coreAmbientGlow.style.scale = glowScale.toFixed(3);
    }

    // Harmonic dual sine ribbon + spectrum bars
    const bars = 32;
    const barGap = w / bars;
    const barColor =
      state.mode === "speaking"
        ? "rgba(40, 255, 224, 0.48)"
        : state.mode === "error"
          ? "rgba(255, 92, 108, 0.42)"
          : "rgba(0, 225, 255, 0.38)";
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const liveBin = analyser && freqData ? freqData[i % freqData.length] / 255 : 0;
      const synth = Math.abs(Math.sin(wavePhase + i * 0.42)) * 0.65 + Math.abs(Math.cos(wavePhase * 1.4 - i * 0.27)) * 0.35;
      const barH = Math.max(4, (liveBin > 0.02 ? liveBin : synth) * h * 0.78 * env * Math.max(0.28, state.audioEnergy));

      const x = i * barGap + barGap * 0.25;
      waveCtx.fillStyle = barColor;
      waveCtx.fillRect(x, midY - barH / 2, barGap * 0.5, barH);
    }

    // Crisp glowing primary wave line
    waveCtx.save();
    waveCtx.beginPath();
    waveCtx.strokeStyle =
      state.mode === "speaking"
        ? "#7dffea"
        : state.mode === "error"
          ? "#ff7b89"
          : "#8bf6ff";
    waveCtx.lineWidth = state.mode === "speaking" ? 2.2 : 1.8;
    waveCtx.shadowBlur = 10;
    waveCtx.shadowColor =
      state.mode === "speaking"
        ? "#28ffe0"
        : state.mode === "error"
          ? "#ff5c6c"
          : "#00e1ff";

    for (let x = 0; x <= w; x += 2) {
      const norm = x / w;
      const env = Math.sin(norm * Math.PI);
      const y =
        midY +
        Math.sin(norm * 14 + wavePhase * 1.2) * (h * 0.28) * state.audioEnergy * env +
        Math.sin(norm * 27 - wavePhase * 1.9) * (h * 0.1) * state.audioEnergy * env;
      if (x === 0) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
    }
    waveCtx.stroke();
    waveCtx.restore();
  }

  function animationLoop() {
    renderBgCanvas();
    renderWaveform();
    requestAnimationFrame(animationLoop);
  }

  // --------------------------------------------------------------------------
  // Event Listeners
  // --------------------------------------------------------------------------
  micBtn.addEventListener("click", toggleMicrophone);

  commandForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const val = commandInput.value;
    if (!val.trim()) return;
    commandInput.value = "";
    executeCommand(val);
  });

  chipButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.getAttribute("data-cmd");
      if (cmd) executeCommand(cmd);
    });
  });

  if (langEnBtn) langEnBtn.addEventListener("click", () => setLanguage("en-IN", true));
  if (langHiBtn) langHiBtn.addEventListener("click", () => setLanguage("hi-IN", true));

  formatToggleBtn.addEventListener("click", () => {
    state.use24Hour = !state.use24Hour;
    formatToggleBtn.setAttribute("aria-pressed", String(state.use24Hour));
    formatToggleLabel.textContent = state.use24Hour ? "24H" : "12H";
    updateClock();
  });

  voiceToggleBtn.addEventListener("click", () => {
    const next = !state.voiceEnabled;
    setVoiceEnabled(next);
    playUiChime(next ? 520 : 480, next ? 760 : 320);
    if (next) speak(getLocale().voiceOnlineSpeak);
  });

  clearLogBtn.addEventListener("click", () => {
    logFeed.innerHTML = "";
    addLog("sys", getLocale().logCleared);
  });

  window.addEventListener("keydown", (event) => {
    const typing = document.activeElement === commandInput;
    if (event.key === "/" && !typing) {
      event.preventDefault();
      commandInput.focus();
    } else if ((event.key === "m" || event.key === "M") && !typing && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      toggleMicrophone();
    } else if (event.key === "Escape") {
      clearTimeout(state.navTimer);
      if (state.mode === "listening") stopListening();
      if (state.mode === "speaking") {
        cancelSpeech();
        setMode("standby");
      }
      if (state.mode === "error") setMode("standby");
      if (typing) commandInput.blur();
    }
  });

  window.addEventListener("resize", () => {
    resizeBgCanvas();
    initParticles();
  });

  // Preload Speech Synthesis voices when available
  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }

  // --------------------------------------------------------------------------
  // Bootstrap
  // --------------------------------------------------------------------------
  buildHologramDetails();
  resizeBgCanvas();
  initParticles();
  updateClock();
  updateTelemetry();
  setVoiceEnabled(true);
  applyLanguageUI(false);
  setMode("standby");
  checkBackendHealth();

  setInterval(updateClock, 1000);
  setInterval(updateTelemetry, 1600);
  requestAnimationFrame(animationLoop);
})();
