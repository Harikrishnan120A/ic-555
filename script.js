(() => {
  const Core = window.Timer555Core;

  if (!Core) {
    // The app depends on core.js for calculation and formatting utilities.
    // If this appears, ensure core.js is loaded before script.js.
    // eslint-disable-next-line no-console
    console.error("Timer555Core was not found. Check script loading order.");
    return;
  }

  const {
    VCC,
    clamp,
    positiveNumber,
    numericOrDefault,
    convertToSI,
    calculateAstable,
    calculateMonostable,
    formatNumber,
    formatSignedPercent,
    formatEngineering,
    formatTime,
    formatFrequency,
    shortTimeTick,
    buildAstableWaveData,
    buildAstableCapData,
    buildMonostableWaveData,
    buildMonostableCapData,
    buildThresholdDataset
  } = Core;

  const STORAGE_KEYS = {
    theme: "timer555.theme",
    designs: "timer555.savedDesigns"
  };

  const SLIDER_SCALE = {
    resistance: {
      ohm: { min: 1, max: 1000000, step: 1 },
      kOhm: { min: 0.1, max: 1000, step: 0.1 },
      MOhm: { min: 0.001, max: 10, step: 0.001 }
    },
    capacitance: {
      pF: { min: 10, max: 1000000, step: 10 },
      nF: { min: 0.1, max: 1000, step: 0.1 },
      uF: { min: 0.001, max: 1000, step: 0.001 }
    }
  };

  const DEFAULTS = {
    astable: {
      r1: 4.7,
      r1Unit: "kOhm",
      r2: 10,
      r2Unit: "kOhm",
      c: 10,
      cUnit: "uF"
    },
    monostable: {
      r: 100,
      rUnit: "kOhm",
      c: 10,
      cUnit: "uF"
    },
    compare: {
      r1: 3.3,
      r1Unit: "kOhm",
      r2: 6.8,
      r2Unit: "kOhm",
      c: 4.7,
      cUnit: "uF"
    },
    mode: "astable",
    theme: "light"
  };

  const PRESETS = {
    ledBlinker: {
      mode: "astable",
      astable: {
        r1: 4.7,
        r1Unit: "kOhm",
        r2: 10,
        r2Unit: "kOhm",
        c: 10,
        cUnit: "uF"
      }
    },
    toneGenerator: {
      mode: "astable",
      astable: {
        r1: 1,
        r1Unit: "kOhm",
        r2: 1,
        r2Unit: "kOhm",
        c: 10,
        cUnit: "nF"
      }
    },
    metronome: {
      mode: "astable",
      astable: {
        r1: 3.3,
        r1Unit: "kOhm",
        r2: 68,
        r2Unit: "kOhm",
        c: 4.7,
        cUnit: "uF"
      }
    },
    pulseGenerator: {
      mode: "monostable",
      monostable: {
        r: 220,
        rUnit: "kOhm",
        c: 1,
        cUnit: "uF"
      }
    },
    delayTimer: {
      mode: "monostable",
      monostable: {
        r: 180,
        rUnit: "kOhm",
        c: 10,
        cUnit: "uF"
      }
    }
  };

  const state = {
    activeMode: DEFAULTS.mode,
    presentationMode: false,
    pulseActive: false,
    pulseTimer: null,
    savedDesigns: [],
    zoom: {},
    charts: {},
    astableResult: null,
    compareResult: null,
    monostableResult: null,
    controls: []
  };

  const els = {
    body: document.body,
    modeTabs: Array.from(document.querySelectorAll(".mode-tab")),
    astablePanel: document.getElementById("astablePanel"),
    monostablePanel: document.getElementById("monostablePanel"),
    presentationToggle: document.getElementById("presentationToggle"),
    presentationBadge: document.getElementById("presentationBadge"),
    themeToggle: document.getElementById("themeToggle"),
    printReport: document.getElementById("printReport"),
    resetAll: document.getElementById("resetAll"),
    presetButtons: Array.from(document.querySelectorAll(".apply-preset")),

    designName: document.getElementById("designName"),
    saveDesign: document.getElementById("saveDesign"),
    savedDesigns: document.getElementById("savedDesigns"),
    loadDesign: document.getElementById("loadDesign"),
    deleteDesign: document.getElementById("deleteDesign"),
    saveMessage: document.getElementById("saveMessage"),

    astableR1: document.getElementById("astableR1"),
    astableR1Unit: document.getElementById("astableR1Unit"),
    astableR1Slider: document.getElementById("astableR1Slider"),
    astableR2: document.getElementById("astableR2"),
    astableR2Unit: document.getElementById("astableR2Unit"),
    astableR2Slider: document.getElementById("astableR2Slider"),
    astableC: document.getElementById("astableC"),
    astableCUnit: document.getElementById("astableCUnit"),
    astableCSlider: document.getElementById("astableCSlider"),
    astableValidation: document.getElementById("astableValidation"),

    astableTH: document.getElementById("astableTH"),
    astableTL: document.getElementById("astableTL"),
    astableT: document.getElementById("astableT"),
    astableF: document.getElementById("astableF"),
    astableDuty: document.getElementById("astableDuty"),
    astableSteps: document.getElementById("astableSteps"),
    astableWaveTags: document.getElementById("astableWaveTags"),

    compareR1: document.getElementById("compareR1"),
    compareR1Unit: document.getElementById("compareR1Unit"),
    compareR1Slider: document.getElementById("compareR1Slider"),
    compareR2: document.getElementById("compareR2"),
    compareR2Unit: document.getElementById("compareR2Unit"),
    compareR2Slider: document.getElementById("compareR2Slider"),
    compareC: document.getElementById("compareC"),
    compareCUnit: document.getElementById("compareCUnit"),
    compareCSlider: document.getElementById("compareCSlider"),
    compareAFrequency: document.getElementById("compareAFrequency"),
    compareADuty: document.getElementById("compareADuty"),
    compareAPeriod: document.getElementById("compareAPeriod"),
    compareBFrequency: document.getElementById("compareBFrequency"),
    compareBDuty: document.getElementById("compareBDuty"),
    compareBPeriod: document.getElementById("compareBPeriod"),
    compareDelta: document.getElementById("compareDelta"),

    monoR: document.getElementById("monoR"),
    monoRUnit: document.getElementById("monoRUnit"),
    monoRSlider: document.getElementById("monoRSlider"),
    monoC: document.getElementById("monoC"),
    monoCUnit: document.getElementById("monoCUnit"),
    monoCSlider: document.getElementById("monoCSlider"),
    monoValidation: document.getElementById("monoValidation"),
    monoT: document.getElementById("monoT"),
    monoSteps: document.getElementById("monoSteps"),
    monoWaveTags: document.getElementById("monoWaveTags"),
    triggerPulse: document.getElementById("triggerPulse"),
    triggerStatus: document.getElementById("triggerStatus"),

    zoomInButtons: Array.from(document.querySelectorAll(".chart-zoom-in")),
    zoomOutButtons: Array.from(document.querySelectorAll(".chart-zoom-out")),
    zoomResetButtons: Array.from(document.querySelectorAll(".chart-zoom-reset")),
    exportButtons: Array.from(document.querySelectorAll(".export-chart"))
  };

  function init() {
    initTheme();
    initControls();
    bindEvents();
    initRevealChoreography();
    restoreSavedDesigns();
    applyDefaults();
    initCharts();
    state.presentationMode = Boolean(document.fullscreenElement);
    if (state.presentationMode) {
      els.body.classList.add("presentation-mode");
    }
    updatePresentationUi();
    renderAll();
  }

  function bindEvents() {
    els.modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => switchMode(tab.dataset.mode));
    });

    if (els.presentationToggle) {
      els.presentationToggle.addEventListener("click", () => {
        void togglePresentationMode();
      });
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("keydown", handleKeyboardShortcuts);

    els.themeToggle.addEventListener("click", () => {
      const next = els.body.classList.contains("theme-dark") ? "light" : "dark";
      applyTheme(next);
      syncChartTheme();
    });

    els.presetButtons.forEach((button) => {
      button.addEventListener("click", () => applyPreset(button.dataset.preset));
    });

    els.triggerPulse.addEventListener("click", triggerMonostablePulse);

    els.exportButtons.forEach((button) => {
      button.addEventListener("click", () => exportChart(button.dataset.chart));
    });

    els.zoomInButtons.forEach((button) => {
      button.addEventListener("click", () => zoomChart(button.dataset.chart, 0.78));
    });

    els.zoomOutButtons.forEach((button) => {
      button.addEventListener("click", () => zoomChart(button.dataset.chart, 1.28));
    });

    els.zoomResetButtons.forEach((button) => {
      button.addEventListener("click", () => resetChartZoom(button.dataset.chart));
    });

    els.saveDesign.addEventListener("click", saveCurrentDesign);
    els.loadDesign.addEventListener("click", loadSelectedDesign);
    els.deleteDesign.addEventListener("click", deleteSelectedDesign);

    els.resetAll.addEventListener("click", () => {
      applyDefaults();
      renderAll();
      setMessage(els.saveMessage, "All values reset to demo defaults.", false);
    });

    els.printReport.addEventListener("click", printSummaryReport);
  }

  function initRevealChoreography() {
    const targets = Array.from(new Set([
      ...document.querySelectorAll(".main-layout > section"),
      ...document.querySelectorAll(".mode-panel .card"),
      ...document.querySelectorAll(".hero__actions")
    ]));

    if (!targets.length) {
      return;
    }

    targets.forEach((target, index) => {
      target.classList.add("reveal-item");
      target.style.setProperty("--reveal-delay", `${Math.min(index * 55, 650)}ms`);
    });

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      targets.forEach((target) => target.classList.add("revealed"));
      return;
    }

    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("revealed");
        currentObserver.unobserve(entry.target);
      });
    }, {
      threshold: 0.14,
      rootMargin: "0px 0px -8% 0px"
    });

    targets.forEach((target) => observer.observe(target));
  }

  function handleKeyboardShortcuts(event) {
    if (event.key.toLowerCase() !== "p" || isTypingElement(event.target)) {
      return;
    }

    event.preventDefault();
    void togglePresentationMode();
  }

  async function togglePresentationMode() {
    if (state.presentationMode) {
      await disablePresentationMode(true);
      return;
    }

    await enablePresentationMode(true);
  }

  async function enablePresentationMode(requestFullscreen) {
    state.presentationMode = true;
    els.body.classList.add("presentation-mode");
    updatePresentationUi();

    if (!requestFullscreen || document.fullscreenElement || !document.documentElement.requestFullscreen) {
      return;
    }

    try {
      await document.documentElement.requestFullscreen();
    } catch (_error) {
      setMessage(els.saveMessage, "Fullscreen was blocked by browser. Presentation styling is still enabled.", true);
    }
  }

  async function disablePresentationMode(exitFullscreen) {
    state.presentationMode = false;
    els.body.classList.remove("presentation-mode");
    updatePresentationUi();

    if (!exitFullscreen || !document.fullscreenElement || !document.exitFullscreen) {
      return;
    }

    try {
      await document.exitFullscreen();
    } catch (_error) {
      // No action needed if browser refuses exit request.
    }
  }

  function handleFullscreenChange() {
    const fullscreenActive = Boolean(document.fullscreenElement);

    if (fullscreenActive && !state.presentationMode) {
      state.presentationMode = true;
      els.body.classList.add("presentation-mode");
      updatePresentationUi();
      return;
    }

    if (!fullscreenActive && state.presentationMode) {
      state.presentationMode = false;
      els.body.classList.remove("presentation-mode");
      updatePresentationUi();
    }
  }

  function updatePresentationUi() {
    if (!els.presentationToggle || !els.presentationBadge) {
      return;
    }

    els.presentationToggle.textContent = state.presentationMode ? "Exit Presentation Mode" : "Presentation Mode";
    els.presentationBadge.textContent = state.presentationMode ? "Presentation Live" : "Standard View";
    els.presentationBadge.classList.toggle("active", state.presentationMode);
  }

  function isTypingElement(target) {
    if (!(target instanceof HTMLElement)) {
      return false;
    }

    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
  }

  function initControls() {
    state.controls = [
      {
        input: els.astableR1,
        slider: els.astableR1Slider,
        unit: els.astableR1Unit,
        category: "resistance",
        onChange: renderAstable
      },
      {
        input: els.astableR2,
        slider: els.astableR2Slider,
        unit: els.astableR2Unit,
        category: "resistance",
        onChange: renderAstable
      },
      {
        input: els.astableC,
        slider: els.astableCSlider,
        unit: els.astableCUnit,
        category: "capacitance",
        onChange: renderAstable
      },
      {
        input: els.compareR1,
        slider: els.compareR1Slider,
        unit: els.compareR1Unit,
        category: "resistance",
        onChange: renderComparison
      },
      {
        input: els.compareR2,
        slider: els.compareR2Slider,
        unit: els.compareR2Unit,
        category: "resistance",
        onChange: renderComparison
      },
      {
        input: els.compareC,
        slider: els.compareCSlider,
        unit: els.compareCUnit,
        category: "capacitance",
        onChange: renderComparison
      },
      {
        input: els.monoR,
        slider: els.monoRSlider,
        unit: els.monoRUnit,
        category: "resistance",
        onChange: renderMonostable
      },
      {
        input: els.monoC,
        slider: els.monoCSlider,
        unit: els.monoCUnit,
        category: "capacitance",
        onChange: renderMonostable
      }
    ];

    state.controls.forEach((control) => {
      applySliderScale(control);
      syncSliderFromInput(control);

      control.input.addEventListener("input", () => {
        syncSliderFromInput(control);
        control.onChange();
      });

      control.slider.addEventListener("input", () => {
        control.input.value = control.slider.value;
        control.onChange();
      });

      control.unit.addEventListener("change", () => {
        applySliderScale(control);
        syncSliderFromInput(control);
        control.onChange();
      });
    });
  }

  function initTheme() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    applyTheme(savedTheme || DEFAULTS.theme);
  }

  function applyTheme(theme) {
    const dark = theme === "dark";
    els.body.classList.toggle("theme-dark", dark);
    els.body.classList.toggle("theme-light", !dark);
    els.themeToggle.textContent = dark ? "Toggle Light Mode" : "Toggle Dark Mode";
    localStorage.setItem(STORAGE_KEYS.theme, dark ? "dark" : "light");
  }

  function switchMode(mode) {
    state.activeMode = mode;

    els.modeTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.mode === mode);
    });

    els.astablePanel.classList.toggle("active", mode === "astable");
    els.monostablePanel.classList.toggle("active", mode === "monostable");

    revealModePanel(mode);
  }

  function revealModePanel(mode) {
    const panel = mode === "astable" ? els.astablePanel : els.monostablePanel;
    const revealCards = Array.from(panel.querySelectorAll(".card.reveal-item"));

    revealCards.forEach((card, index) => {
      if (card.classList.contains("revealed")) {
        return;
      }

      card.style.setProperty("--reveal-delay", `${Math.min(index * 70, 420)}ms`);
      requestAnimationFrame(() => {
        card.classList.add("revealed");
      });
    });
  }

  function applyDefaults() {
    setAstableForm(DEFAULTS.astable);
    setMonostableForm(DEFAULTS.monostable);
    setCompareForm(DEFAULTS.compare);
    switchMode(DEFAULTS.mode);

    state.pulseActive = false;
    clearTimeout(state.pulseTimer);
    setTriggerStatus(false);

    state.controls.forEach((control) => {
      applySliderScale(control);
      syncSliderFromInput(control);
    });
  }

  function renderAll() {
    renderAstable();
    renderComparison();
    renderMonostable();
    syncChartTheme();
  }

  function renderAstable() {
    const values = readAstableForm();

    if (!values.ok) {
      state.astableResult = null;
      setMessage(els.astableValidation, values.message, true);
      showAstableOutputs(null);
      updateAstableSteps(null, null);
      updateAstableCharts(null);
      renderComparison();
      return;
    }

    setMessage(els.astableValidation, "", false);
    const result = calculateAstable(values.r1Ohm, values.r2Ohm, values.cFarad);
    state.astableResult = result;

    showAstableOutputs(result);
    updateAstableSteps(values, result);
    updateAstableCharts({ values, result });
    renderComparison();
  }

  function renderComparison() {
    if (!state.astableResult) {
      setComparisonOutputs(null, null, "Waiting for valid Astable Circuit A inputs.");
      return;
    }

    const compareValues = readCompareForm();

    if (!compareValues.ok) {
      setComparisonOutputs(state.astableResult, null, compareValues.message);
      return;
    }

    const compareResult = calculateAstable(compareValues.r1Ohm, compareValues.r2Ohm, compareValues.cFarad);
    state.compareResult = compareResult;

    const freqA = state.astableResult.frequency;
    const freqB = compareResult.frequency;
    const dutyA = state.astableResult.dutyCycle;
    const dutyB = compareResult.dutyCycle;

    const freqShift = freqA === 0 ? 0 : ((freqB - freqA) / freqA) * 100;
    const dutyShift = dutyB - dutyA;

    const deltaText = `Circuit B frequency is ${freqShift >= 0 ? "higher" : "lower"} by ${formatNumber(Math.abs(freqShift), 2)}%. ` +
      `Duty cycle difference: ${formatSignedPercent(dutyShift)}.`;

    setComparisonOutputs(state.astableResult, compareResult, deltaText);
  }

  function renderMonostable() {
    const values = readMonostableForm();

    if (!values.ok) {
      state.monostableResult = null;
      setMessage(els.monoValidation, values.message, true);
      showMonostableOutputs(null);
      updateMonostableSteps(null, null);
      updateMonostableCharts(null);
      return;
    }

    setMessage(els.monoValidation, "", false);
    const result = calculateMonostable(values.rOhm, values.cFarad);
    state.monostableResult = result;

    showMonostableOutputs(result);
    updateMonostableSteps(values, result);
    updateMonostableCharts({ values, result });
  }

  function readAstableForm() {
    const r1 = positiveNumber(els.astableR1.value);
    const r2 = positiveNumber(els.astableR2.value);
    const c = positiveNumber(els.astableC.value);

    if (!r1 || !r2 || !c) {
      return {
        ok: false,
        message: "Enter positive values for R1, R2, and C in Astable mode."
      };
    }

    return {
      ok: true,
      r1,
      r2,
      c,
      r1Unit: els.astableR1Unit.value,
      r2Unit: els.astableR2Unit.value,
      cUnit: els.astableCUnit.value,
      r1Ohm: convertToSI(r1, els.astableR1Unit.value, "resistance"),
      r2Ohm: convertToSI(r2, els.astableR2Unit.value, "resistance"),
      cFarad: convertToSI(c, els.astableCUnit.value, "capacitance")
    };
  }

  function readCompareForm() {
    const r1 = positiveNumber(els.compareR1.value);
    const r2 = positiveNumber(els.compareR2.value);
    const c = positiveNumber(els.compareC.value);

    if (!r1 || !r2 || !c) {
      return {
        ok: false,
        message: "Enter positive values for Circuit B to compare."
      };
    }

    return {
      ok: true,
      r1,
      r2,
      c,
      r1Unit: els.compareR1Unit.value,
      r2Unit: els.compareR2Unit.value,
      cUnit: els.compareCUnit.value,
      r1Ohm: convertToSI(r1, els.compareR1Unit.value, "resistance"),
      r2Ohm: convertToSI(r2, els.compareR2Unit.value, "resistance"),
      cFarad: convertToSI(c, els.compareCUnit.value, "capacitance")
    };
  }

  function readMonostableForm() {
    const r = positiveNumber(els.monoR.value);
    const c = positiveNumber(els.monoC.value);

    if (!r || !c) {
      return {
        ok: false,
        message: "Enter positive values for R and C in Monostable mode."
      };
    }

    return {
      ok: true,
      r,
      c,
      rUnit: els.monoRUnit.value,
      cUnit: els.monoCUnit.value,
      rOhm: convertToSI(r, els.monoRUnit.value, "resistance"),
      cFarad: convertToSI(c, els.monoCUnit.value, "capacitance")
    };
  }

  function showAstableOutputs(result) {
    els.astableTH.textContent = result ? formatTime(result.th) : "--";
    els.astableTL.textContent = result ? formatTime(result.tl) : "--";
    els.astableT.textContent = result ? formatTime(result.period) : "--";
    els.astableF.textContent = result ? formatFrequency(result.frequency) : "--";
    els.astableDuty.textContent = result ? `${formatNumber(result.dutyCycle, 2)} %` : "--";
  }

  function showMonostableOutputs(result) {
    els.monoT.textContent = result ? formatTime(result.pulseWidth) : "--";
  }

  function updateAstableSteps(values, result) {
    if (!values || !result) {
      els.astableSteps.textContent = "Provide positive R1, R2, and C values to see detailed derivation.";
      return;
    }

    els.astableSteps.innerHTML = [
      `TH = 0.693 × (R1 + R2) × C = 0.693 × (${formatEngineering(values.r1Ohm, "ohm")} + ${formatEngineering(values.r2Ohm, "ohm")}) × ${formatEngineering(values.cFarad, "F")} = <strong>${formatTime(result.th)}</strong>`,
      `TL = 0.693 × R2 × C = 0.693 × ${formatEngineering(values.r2Ohm, "ohm")} × ${formatEngineering(values.cFarad, "F")} = <strong>${formatTime(result.tl)}</strong>`,
      `T = TH + TL = ${formatTime(result.th)} + ${formatTime(result.tl)} = <strong>${formatTime(result.period)}</strong>`,
      `f = 1 / T = 1 / ${formatEngineering(result.period, "s")} = <strong>${formatFrequency(result.frequency)}</strong>`,
      `Duty Cycle = (TH / T) × 100 = (${formatEngineering(result.th, "s")} / ${formatEngineering(result.period, "s")}) × 100 = <strong>${formatNumber(result.dutyCycle, 2)}%</strong>`
    ].join("<br>");
  }

  function updateMonostableSteps(values, result) {
    if (!values || !result) {
      els.monoSteps.textContent = "Provide positive R and C values to show pulse-width derivation.";
      return;
    }

    els.monoSteps.innerHTML = [
      `T = 1.1 × R × C = 1.1 × ${formatEngineering(values.rOhm, "ohm")} × ${formatEngineering(values.cFarad, "F")}`,
      `Pulse Width = <strong>${formatTime(result.pulseWidth)}</strong>`
    ].join("<br>");
  }

  function setComparisonOutputs(mainResult, compareResult, message) {
    els.compareAFrequency.textContent = mainResult ? formatFrequency(mainResult.frequency) : "--";
    els.compareADuty.textContent = mainResult ? `${formatNumber(mainResult.dutyCycle, 2)} %` : "--";
    els.compareAPeriod.textContent = mainResult ? formatTime(mainResult.period) : "--";

    els.compareBFrequency.textContent = compareResult ? formatFrequency(compareResult.frequency) : "--";
    els.compareBDuty.textContent = compareResult ? `${formatNumber(compareResult.dutyCycle, 2)} %` : "--";
    els.compareBPeriod.textContent = compareResult ? formatTime(compareResult.period) : "--";

    setMessage(els.compareDelta, message || "", !compareResult);
  }

  function initCharts() {
    if (typeof Chart === "undefined") {
      setMessage(els.saveMessage, "Chart.js failed to load. Check assets/vendor/chart.umd.min.js", true);
      return;
    }

    state.charts.astableWaveChart = makeChart("astableWaveChart", "Output Voltage (V)");
    state.charts.astableCapChart = makeChart("astableCapChart", "Capacitor Voltage (V)");
    state.charts.monoWaveChart = makeChart("monoWaveChart", "Output Voltage (V)");
    state.charts.monoCapChart = makeChart("monoCapChart", "Capacitor Voltage (V)");

    ["astableWaveChart", "astableCapChart", "monoWaveChart", "monoCapChart"].forEach((chartKey) => {
      setChartZoomDomain(chartKey, 1);
      attachChartWheelZoom(chartKey);
    });
  }

  function makeChart(canvasId, yLabel) {
    const canvas = document.getElementById(canvasId);
    const palette = getChartPalette();

    if (!canvas) {
      return null;
    }

    return new Chart(canvas, {
      type: "line",
      data: { datasets: [] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        normalized: true,
        animation: {
          duration: 520,
          easing: "easeOutQuart"
        },
        interaction: {
          mode: "nearest",
          intersect: false
        },
        elements: {
          point: {
            radius: 0,
            hitRadius: 6
          },
          line: {
            borderJoinStyle: "round",
            borderCapStyle: "round"
          }
        },
        plugins: {
          title: {
            display: false,
            color: palette.text,
            font: {
              size: 13,
              weight: "700"
            },
            padding: {
              bottom: 10
            }
          },
          legend: {
            position: "bottom",
            labels: {
              color: palette.text,
              boxWidth: 12,
              usePointStyle: true,
              pointStyle: "line"
            }
          },
          tooltip: {
            backgroundColor: palette.tooltipBg,
            borderColor: palette.tooltipBorder,
            borderWidth: 1,
            callbacks: {
              title: (items) => {
                if (!items.length) {
                  return "";
                }
                const time = items[0].parsed.x;
                return `Time: ${formatTime(time)}`;
              },
              label: (item) => `${item.dataset.label}: ${formatNumber(item.parsed.y, 3)} V`
            }
          }
        },
        scales: {
          x: {
            type: "linear",
            min: 0,
            title: {
              display: true,
              text: "Time",
              color: palette.text
            },
            ticks: {
              color: palette.text,
              maxTicksLimit: 8,
              callback: (value) => shortTimeTick(value)
            },
            grid: {
              color: palette.grid,
              lineWidth: 1
            }
          },
          y: {
            min: 0,
            max: VCC,
            title: {
              display: true,
              text: yLabel,
              color: palette.text
            },
            ticks: {
              color: palette.text,
              stepSize: 1,
              callback: (value) => `${value} V`
            },
            grid: {
              color: palette.gridStrong,
              lineWidth: 1
            }
          }
        }
      }
    });
  }

  function syncChartTheme() {
    const palette = getChartPalette();

    Object.values(state.charts).forEach((chart) => {
      if (!chart) {
        return;
      }

      chart.options.plugins.legend.labels.color = palette.text;
      chart.options.plugins.title.color = palette.text;
      chart.options.plugins.tooltip.backgroundColor = palette.tooltipBg;
      chart.options.plugins.tooltip.borderColor = palette.tooltipBorder;
      chart.options.scales.x.title.color = palette.text;
      chart.options.scales.y.title.color = palette.text;
      chart.options.scales.x.ticks.color = palette.text;
      chart.options.scales.y.ticks.color = palette.text;
      chart.options.scales.x.grid.color = palette.grid;
      chart.options.scales.y.grid.color = palette.gridStrong;
      chart.update();
    });
  }

  function setChartZoomDomain(chartKey, maxX) {
    const chart = state.charts[chartKey];
    const safeMax = Number.isFinite(maxX) && maxX > 0 ? maxX : 1;

    state.zoom[chartKey] = {
      fullMin: 0,
      fullMax: safeMax,
      viewMin: 0,
      viewMax: safeMax,
      pan: {
        active: false,
        startX: 0,
        startMin: 0,
        startMax: safeMax,
        pointerId: null
      }
    };

    if (!chart) {
      return;
    }

    chart.options.scales.x.min = 0;
    chart.options.scales.x.max = safeMax;
    updateChartCursor(chartKey);
  }

  function attachChartWheelZoom(chartKey) {
    const chart = state.charts[chartKey];

    if (!chart || !chart.canvas || chart.canvas.dataset.zoomReady === "1") {
      return;
    }

    chart.canvas.dataset.zoomReady = "1";

    chart.canvas.addEventListener("wheel", (event) => {
      event.preventDefault();

      const xScale = chart.scales.x;
      const focus = xScale ? xScale.getValueForPixel(event.offsetX) : undefined;
      const factor = event.deltaY < 0 ? 0.82 : 1.22;

      zoomChart(chartKey, factor, focus);
    }, { passive: false });

    chart.canvas.addEventListener("dblclick", () => {
      resetChartZoom(chartKey);
    });

    chart.canvas.style.touchAction = "none";

    chart.canvas.addEventListener("pointerdown", (event) => {
      beginChartPan(chartKey, event);
    });

    chart.canvas.addEventListener("pointermove", (event) => {
      updateChartPan(chartKey, event);
    });

    chart.canvas.addEventListener("pointerup", (event) => {
      endChartPan(chartKey, event);
    });

    chart.canvas.addEventListener("pointercancel", (event) => {
      endChartPan(chartKey, event);
    });

    chart.canvas.addEventListener("pointerleave", (event) => {
      endChartPan(chartKey, event);
    });

    updateChartCursor(chartKey);
  }

  function beginChartPan(chartKey, event) {
    const chart = state.charts[chartKey];
    const zoomState = state.zoom[chartKey];

    if (!chart || !zoomState || event.button !== 0 || !canPanChart(zoomState)) {
      return;
    }

    zoomState.pan.active = true;
    zoomState.pan.startX = event.offsetX;
    zoomState.pan.startMin = zoomState.viewMin;
    zoomState.pan.startMax = zoomState.viewMax;
    zoomState.pan.pointerId = event.pointerId;

    if (chart.canvas.setPointerCapture) {
      chart.canvas.setPointerCapture(event.pointerId);
    }

    updateChartCursor(chartKey);
  }

  function updateChartPan(chartKey, event) {
    const chart = state.charts[chartKey];
    const zoomState = state.zoom[chartKey];

    if (!chart || !zoomState || !zoomState.pan.active || zoomState.pan.pointerId !== event.pointerId) {
      return;
    }

    const xScale = chart.scales.x;

    if (!xScale) {
      return;
    }

    const startValue = xScale.getValueForPixel(zoomState.pan.startX);
    const currentValue = xScale.getValueForPixel(event.offsetX);

    if (!Number.isFinite(startValue) || !Number.isFinite(currentValue)) {
      return;
    }

    const delta = startValue - currentValue;
    const range = zoomState.pan.startMax - zoomState.pan.startMin;

    let nextMin = zoomState.pan.startMin + delta;
    let nextMax = nextMin + range;

    if (nextMin < zoomState.fullMin) {
      nextMin = zoomState.fullMin;
      nextMax = nextMin + range;
    }

    if (nextMax > zoomState.fullMax) {
      nextMax = zoomState.fullMax;
      nextMin = nextMax - range;
    }

    zoomState.viewMin = nextMin;
    zoomState.viewMax = nextMax;
    chart.options.scales.x.min = nextMin;
    chart.options.scales.x.max = nextMax;
    chart.update("none");
  }

  function endChartPan(chartKey, event) {
    const chart = state.charts[chartKey];
    const zoomState = state.zoom[chartKey];

    if (!chart || !zoomState || !zoomState.pan.active) {
      return;
    }

    if (event && zoomState.pan.pointerId !== null && zoomState.pan.pointerId !== event.pointerId) {
      return;
    }

    zoomState.pan.active = false;

    if (event && chart.canvas.releasePointerCapture && zoomState.pan.pointerId !== null) {
      try {
        chart.canvas.releasePointerCapture(zoomState.pan.pointerId);
      } catch (_error) {
        // Ignore release failures if pointer was already lost.
      }
    }

    zoomState.pan.pointerId = null;
    updateChartCursor(chartKey);
  }

  function canPanChart(zoomState) {
    if (!zoomState) {
      return false;
    }

    const fullRange = zoomState.fullMax - zoomState.fullMin;
    const viewRange = zoomState.viewMax - zoomState.viewMin;

    return fullRange > 0 && viewRange < fullRange * 0.9995;
  }

  function updateChartCursor(chartKey) {
    const chart = state.charts[chartKey];
    const zoomState = state.zoom[chartKey];

    if (!chart || !chart.canvas || !zoomState) {
      return;
    }

    if (zoomState.pan.active) {
      chart.canvas.style.cursor = "grabbing";
      return;
    }

    chart.canvas.style.cursor = canPanChart(zoomState) ? "grab" : "crosshair";
  }

  function zoomChart(chartKey, factor, focusValue) {
    const chart = state.charts[chartKey];
    const zoomState = state.zoom[chartKey];

    if (!chart || !zoomState) {
      return;
    }

    const fullRange = zoomState.fullMax - zoomState.fullMin;
    const currentRange = zoomState.viewMax - zoomState.viewMin;

    if (fullRange <= 0 || currentRange <= 0) {
      return;
    }

    const minRange = Math.max(fullRange / 600, 1e-12);
    let nextRange = clamp(currentRange * factor, minRange, fullRange);

    if (Math.abs(nextRange - fullRange) < minRange * 0.25) {
      resetChartZoom(chartKey);
      return;
    }

    const anchor = Number.isFinite(focusValue)
      ? focusValue
      : zoomState.viewMin + (currentRange / 2);

    let nextMin = anchor - ((anchor - zoomState.viewMin) / currentRange) * nextRange;

    if (!Number.isFinite(nextMin)) {
      nextMin = zoomState.viewMin + ((currentRange - nextRange) / 2);
    }

    let nextMax = nextMin + nextRange;

    if (nextMin < zoomState.fullMin) {
      nextMin = zoomState.fullMin;
      nextMax = nextMin + nextRange;
    }

    if (nextMax > zoomState.fullMax) {
      nextMax = zoomState.fullMax;
      nextMin = nextMax - nextRange;
    }

    zoomState.viewMin = nextMin;
    zoomState.viewMax = nextMax;
    chart.options.scales.x.min = nextMin;
    chart.options.scales.x.max = nextMax;
    chart.update();
    updateChartCursor(chartKey);
  }

  function resetChartZoom(chartKey) {
    const chart = state.charts[chartKey];
    const zoomState = state.zoom[chartKey];

    if (!chart || !zoomState) {
      return;
    }

    zoomState.viewMin = zoomState.fullMin;
    zoomState.viewMax = zoomState.fullMax;
    chart.options.scales.x.min = zoomState.fullMin;
    chart.options.scales.x.max = zoomState.fullMax;
    chart.update();
    updateChartCursor(chartKey);
  }

  function updateAstableCharts(payload) {
    const waveChart = state.charts.astableWaveChart;
    const capChart = state.charts.astableCapChart;

    if (!waveChart || !capChart) {
      return;
    }

    if (!payload) {
      waveChart.data.datasets = [];
      capChart.data.datasets = [];
      renderWaveTags(els.astableWaveTags, []);
      waveChart.update();
      capChart.update();
      return;
    }

    const { values, result } = payload;
    const cycles = 2;
    const waveform = buildAstableWaveData(result.th, result.tl, cycles, VCC);
    const capacitorCurve = buildAstableCapData(values.r1Ohm, values.r2Ohm, values.cFarad, result.th, result.tl, cycles, VCC);
    const maxTime = Math.max(result.period * cycles, 1e-6);

    renderWaveTags(els.astableWaveTags, [
      `TH: ${formatTime(result.th)}`,
      `TL: ${formatTime(result.tl)}`,
      `f: ${formatFrequency(result.frequency)}`,
      `Duty: ${formatNumber(result.dutyCycle, 2)}%`
    ]);

    waveChart.data.datasets = [
      {
        label: "Astable Output",
        data: waveform,
        borderColor: "#2f94ff",
        backgroundColor: "rgba(47, 148, 255, 0.12)",
        stepped: true,
        borderWidth: 2.6,
        fill: false,
        pointRadius: 0
      }
    ];

    setChartZoomDomain("astableWaveChart", maxTime);
    waveChart.options.scales.y.min = 0;
    waveChart.options.scales.y.max = VCC;
    waveChart.options.scales.x.ticks.maxTicksLimit = 5;
    waveChart.options.scales.y.ticks.maxTicksLimit = 4;
    waveChart.options.plugins.legend.display = false;
    waveChart.options.plugins.title = {
      display: true,
      color: getChartPalette().text,
      text: `f: ${formatFrequency(result.frequency)} | D: ${formatNumber(result.dutyCycle, 2)}%`
    };
    waveChart.update();

    capChart.data.datasets = [
      {
        label: "Capacitor Voltage",
        data: capacitorCurve,
        borderColor: "#14c6ad",
        borderWidth: 2.2,
        pointRadius: 0,
        tension: 0.18
      },
      buildThresholdDataset("1/3 Vcc", VCC / 3, maxTime, "#ffb347"),
      buildThresholdDataset("2/3 Vcc", (2 * VCC) / 3, maxTime, "#ff8b5d")
    ];

    setChartZoomDomain("astableCapChart", maxTime);
    capChart.options.scales.y.max = VCC;
    capChart.options.scales.x.ticks.maxTicksLimit = 5;
    capChart.options.scales.y.ticks.maxTicksLimit = 4;
    capChart.options.plugins.title = {
      display: true,
      color: getChartPalette().text,
      text: `TH: ${formatTime(result.th)} | TL: ${formatTime(result.tl)}`
    };
    capChart.update();
  }

  function updateMonostableCharts(payload) {
    const waveChart = state.charts.monoWaveChart;
    const capChart = state.charts.monoCapChart;

    if (!waveChart || !capChart) {
      return;
    }

    if (!payload) {
      waveChart.data.datasets = [];
      capChart.data.datasets = [];
      renderWaveTags(els.monoWaveTags, []);
      waveChart.update();
      capChart.update();
      return;
    }

    const { values, result } = payload;
    const pulse = result.pulseWidth;
    const timing = getMonostableTimingWindow(pulse);
    const waveform = buildMonostableWaveData(pulse, state.pulseActive, VCC);
    const expectedPulse = buildMonostableWaveData(pulse, true, VCC);
    const capacitor = buildMonostableCapData(values.rOhm, values.cFarad, pulse, state.pulseActive, VCC);
    const maxTime = Math.max(timing.pre + pulse + timing.post, 1e-6);

    renderWaveTags(els.monoWaveTags, [
      `Pulse Width: ${formatTime(pulse)}`,
      `State: ${state.pulseActive ? "ACTIVE" : "READY"}`,
      `Window: ${formatTime(maxTime)}`
    ]);

    const waveDatasets = [];

    if (!state.pulseActive) {
      waveDatasets.push({
        label: "Computed Pulse",
        data: expectedPulse,
        borderColor: "rgba(88, 184, 255, 0.58)",
        borderDash: [6, 4],
        stepped: true,
        borderWidth: 1.6,
        fill: false,
        pointRadius: 0,
        spanGaps: false
      });
    }

    waveDatasets.push({
      label: "Monostable Output",
      data: waveform,
      borderColor: "#58b8ff",
      backgroundColor: "rgba(88, 184, 255, 0.12)",
      stepped: true,
      borderWidth: 2.4,
      fill: false,
      pointRadius: 0,
      spanGaps: false
    });

    waveChart.data.datasets = waveDatasets;

    setChartZoomDomain("monoWaveChart", maxTime);
    waveChart.options.scales.y.min = 0;
    waveChart.options.scales.y.max = VCC;
    waveChart.options.scales.x.ticks.maxTicksLimit = 5;
    waveChart.options.scales.y.ticks.maxTicksLimit = 4;
    waveChart.options.plugins.legend.display = false;
    waveChart.options.plugins.title = {
      display: true,
      color: getChartPalette().text,
      text: `T: ${formatTime(pulse)}`
    };
    waveChart.update();

    capChart.data.datasets = [
      {
        label: "Capacitor Voltage",
        data: capacitor,
        borderColor: "#1dd6be",
        borderWidth: 2.2,
        pointRadius: 0,
        tension: 0.2
      },
      buildThresholdDataset("1/3 Vcc", VCC / 3, maxTime, "#ffb347"),
      buildThresholdDataset("2/3 Vcc", (2 * VCC) / 3, maxTime, "#ff8b5d")
    ];

    setChartZoomDomain("monoCapChart", maxTime);
    capChart.options.scales.y.max = VCC;
    capChart.options.scales.x.ticks.maxTicksLimit = 5;
    capChart.options.scales.y.ticks.maxTicksLimit = 4;
    capChart.options.plugins.title = {
      display: true,
      color: getChartPalette().text,
      text: `Charge to 2/3 Vcc in T: ${formatTime(pulse)}`
    };
    capChart.update();
  }

  function triggerMonostablePulse() {
    if (!state.monostableResult) {
      setMessage(els.monoValidation, "Enter valid R and C before triggering.", true);
      return;
    }

    clearTimeout(state.pulseTimer);
    state.pulseActive = true;
    setTriggerStatus(true);
    updateMonostableCharts({ values: readMonostableForm(), result: state.monostableResult });

    const holdMs = Math.max(Math.round(state.monostableResult.pulseWidth * 1000), 8);

    state.pulseTimer = window.setTimeout(() => {
      state.pulseActive = false;
      setTriggerStatus(false);
      updateMonostableCharts({ values: readMonostableForm(), result: state.monostableResult });
    }, holdMs);
  }

  function setTriggerStatus(active) {
    els.triggerStatus.textContent = active ? "Pulse Active" : "Idle";
    els.triggerStatus.classList.toggle("active", active);
  }

  function applyPreset(name) {
    const preset = PRESETS[name];

    if (!preset) {
      return;
    }

    if (preset.astable) {
      setAstableForm(preset.astable);
    }

    if (preset.monostable) {
      setMonostableForm(preset.monostable);
    }

    if (preset.mode) {
      switchMode(preset.mode);
    }

    state.controls.forEach((control) => {
      applySliderScale(control);
      syncSliderFromInput(control);
    });

    renderAll();
    setMessage(els.saveMessage, "Example preset applied successfully.", false);
  }

  function getMonostableTimingWindow(pulse) {
    return {
      pre: Math.max(pulse * 0.08, 1e-6),
      post: Math.max(pulse * 0.2, 2e-6)
    };
  }

  function renderWaveTags(container, tags) {
    if (!container) {
      return;
    }

    container.innerHTML = "";

    tags.forEach((tagText) => {
      const chip = document.createElement("span");
      chip.className = "wave-tag";
      chip.textContent = tagText;
      container.appendChild(chip);
    });
  }

  function saveCurrentDesign() {
    const name = els.designName.value.trim() || `Design ${state.savedDesigns.length + 1}`;

    const design = {
      id: `${Date.now()}`,
      name,
      mode: state.activeMode,
      astable: collectAstableForm(),
      monostable: collectMonostableForm(),
      compare: collectCompareForm(),
      theme: els.body.classList.contains("theme-dark") ? "dark" : "light"
    };

    state.savedDesigns.push(design);
    persistDesigns();
    populateSavedDesigns();

    els.savedDesigns.value = design.id;
    setMessage(els.saveMessage, `Saved "${name}" to local storage.`, false);
  }

  function loadSelectedDesign() {
    const selectedId = els.savedDesigns.value;
    const design = state.savedDesigns.find((item) => item.id === selectedId);

    if (!design) {
      setMessage(els.saveMessage, "Select a saved design to load.", true);
      return;
    }

    setAstableForm(design.astable || DEFAULTS.astable);
    setMonostableForm(design.monostable || DEFAULTS.monostable);
    setCompareForm(design.compare || DEFAULTS.compare);

    if (design.mode) {
      switchMode(design.mode);
    }

    if (design.theme) {
      applyTheme(design.theme);
    }

    state.controls.forEach((control) => {
      applySliderScale(control);
      syncSliderFromInput(control);
    });

    renderAll();
    setMessage(els.saveMessage, `Loaded "${design.name}".`, false);
  }

  function deleteSelectedDesign() {
    const selectedId = els.savedDesigns.value;
    const index = state.savedDesigns.findIndex((item) => item.id === selectedId);

    if (index < 0) {
      setMessage(els.saveMessage, "Select a saved design to delete.", true);
      return;
    }

    const [removed] = state.savedDesigns.splice(index, 1);
    persistDesigns();
    populateSavedDesigns();
    setMessage(els.saveMessage, `Deleted "${removed.name}".`, false);
  }

  function restoreSavedDesigns() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.designs);
      state.savedDesigns = raw ? JSON.parse(raw) : [];
    } catch (_error) {
      state.savedDesigns = [];
    }

    populateSavedDesigns();
  }

  function persistDesigns() {
    localStorage.setItem(STORAGE_KEYS.designs, JSON.stringify(state.savedDesigns));
  }

  function populateSavedDesigns() {
    els.savedDesigns.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = state.savedDesigns.length ? "Select a saved design" : "No saved designs";
    els.savedDesigns.appendChild(placeholder);

    state.savedDesigns.forEach((design) => {
      const option = document.createElement("option");
      option.value = design.id;
      option.textContent = design.name;
      els.savedDesigns.appendChild(option);
    });
  }

  function exportChart(chartKey) {
    const chart = state.charts[chartKey];

    if (!chart) {
      return;
    }

    const link = document.createElement("a");
    link.href = chart.toBase64Image("image/png", 1);
    link.download = `${chartKey}-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.png`;
    link.click();
  }

  function printSummaryReport() {
    const astable = state.astableResult;
    const mono = state.monostableResult;
    const compare = state.compareResult;

    const reportHtml = `
      <html>
      <head>
        <title>555 Timer Report</title>
        <style>
          body { font-family: Segoe UI, Arial, sans-serif; margin: 24px; color: #12233f; }
          h1 { margin: 0 0 8px; }
          h2 { margin-top: 22px; }
          table { border-collapse: collapse; width: 100%; margin-top: 10px; }
          th, td { border: 1px solid #9db4d8; padding: 8px; text-align: left; }
          th { background: #e9f2ff; }
          .note { margin-top: 20px; color: #445f87; }
        </style>
      </head>
      <body>
        <h1>IC 555 Timer Calculator & Simulator</h1>
        <p>Generated on ${new Date().toLocaleString()}</p>

        <h2>Astable Results</h2>
        <table>
          <tr><th>Metric</th><th>Value</th></tr>
          <tr><td>Time HIGH (TH)</td><td>${astable ? formatTime(astable.th) : "--"}</td></tr>
          <tr><td>Time LOW (TL)</td><td>${astable ? formatTime(astable.tl) : "--"}</td></tr>
          <tr><td>Total Period</td><td>${astable ? formatTime(astable.period) : "--"}</td></tr>
          <tr><td>Frequency</td><td>${astable ? formatFrequency(astable.frequency) : "--"}</td></tr>
          <tr><td>Duty Cycle</td><td>${astable ? `${formatNumber(astable.dutyCycle, 2)} %` : "--"}</td></tr>
        </table>

        <h2>Monostable Results</h2>
        <table>
          <tr><th>Metric</th><th>Value</th></tr>
          <tr><td>Pulse Width</td><td>${mono ? formatTime(mono.pulseWidth) : "--"}</td></tr>
        </table>

        <h2>Astable Comparison</h2>
        <table>
          <tr><th>Metric</th><th>Circuit A</th><th>Circuit B</th></tr>
          <tr><td>Frequency</td><td>${astable ? formatFrequency(astable.frequency) : "--"}</td><td>${compare ? formatFrequency(compare.frequency) : "--"}</td></tr>
          <tr><td>Duty Cycle</td><td>${astable ? `${formatNumber(astable.dutyCycle, 2)} %` : "--"}</td><td>${compare ? `${formatNumber(compare.dutyCycle, 2)} %` : "--"}</td></tr>
          <tr><td>Period</td><td>${astable ? formatTime(astable.period) : "--"}</td><td>${compare ? formatTime(compare.period) : "--"}</td></tr>
        </table>

        <p class="note">Tip: Choose "Save as PDF" in your browser print dialog to export this report as a PDF file.</p>
      </body>
      </html>
    `;

    const reportWindow = window.open("", "_blank", "width=900,height=700");

    if (!reportWindow) {
      window.print();
      return;
    }

    reportWindow.document.write(reportHtml);
    reportWindow.document.close();
    reportWindow.focus();
    reportWindow.print();
  }

  function collectAstableForm() {
    return {
      r1: numericOrDefault(els.astableR1.value, DEFAULTS.astable.r1),
      r1Unit: els.astableR1Unit.value,
      r2: numericOrDefault(els.astableR2.value, DEFAULTS.astable.r2),
      r2Unit: els.astableR2Unit.value,
      c: numericOrDefault(els.astableC.value, DEFAULTS.astable.c),
      cUnit: els.astableCUnit.value
    };
  }

  function collectMonostableForm() {
    return {
      r: numericOrDefault(els.monoR.value, DEFAULTS.monostable.r),
      rUnit: els.monoRUnit.value,
      c: numericOrDefault(els.monoC.value, DEFAULTS.monostable.c),
      cUnit: els.monoCUnit.value
    };
  }

  function collectCompareForm() {
    return {
      r1: numericOrDefault(els.compareR1.value, DEFAULTS.compare.r1),
      r1Unit: els.compareR1Unit.value,
      r2: numericOrDefault(els.compareR2.value, DEFAULTS.compare.r2),
      r2Unit: els.compareR2Unit.value,
      c: numericOrDefault(els.compareC.value, DEFAULTS.compare.c),
      cUnit: els.compareCUnit.value
    };
  }

  function setAstableForm(values) {
    els.astableR1.value = values.r1;
    els.astableR1Unit.value = values.r1Unit;
    els.astableR2.value = values.r2;
    els.astableR2Unit.value = values.r2Unit;
    els.astableC.value = values.c;
    els.astableCUnit.value = values.cUnit;
  }

  function setMonostableForm(values) {
    els.monoR.value = values.r;
    els.monoRUnit.value = values.rUnit;
    els.monoC.value = values.c;
    els.monoCUnit.value = values.cUnit;
  }

  function setCompareForm(values) {
    els.compareR1.value = values.r1;
    els.compareR1Unit.value = values.r1Unit;
    els.compareR2.value = values.r2;
    els.compareR2Unit.value = values.r2Unit;
    els.compareC.value = values.c;
    els.compareCUnit.value = values.cUnit;
  }

  function applySliderScale(control) {
    const scale = SLIDER_SCALE[control.category][control.unit.value];
    control.slider.min = String(scale.min);
    control.slider.max = String(scale.max);
    control.slider.step = String(scale.step);
  }

  function syncSliderFromInput(control) {
    const value = Number.parseFloat(control.input.value);
    const min = Number.parseFloat(control.slider.min);
    const max = Number.parseFloat(control.slider.max);

    if (!Number.isFinite(value)) {
      return;
    }

    control.slider.value = String(clamp(value, min, max));
  }

  function setMessage(element, message, isError) {
    element.textContent = message;
    element.style.color = isError ? "var(--danger)" : "var(--accent)";
  }

  function getChartPalette() {
    const styles = getComputedStyle(document.body);

    return {
      text: styles.getPropertyValue("--text-soft").trim() || "#4d607f",
      grid: styles.getPropertyValue("--chart-grid").trim() || "rgba(20, 53, 105, 0.18)",
      gridStrong: styles.getPropertyValue("--chart-grid-strong").trim() || "rgba(20, 53, 105, 0.28)",
      tooltipBg: els.body.classList.contains("theme-dark") ? "rgba(5, 15, 30, 0.92)" : "rgba(255, 255, 255, 0.96)",
      tooltipBorder: styles.getPropertyValue("--border").trim() || "rgba(20, 53, 105, 0.18)"
    };
  }

  init();
})();
