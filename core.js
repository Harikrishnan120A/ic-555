(function initTimer555Core(root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
    return;
  }

  root.Timer555Core = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function createTimer555Core() {
  const VCC = 5;

  const UNIT_FACTORS = {
    resistance: {
      ohm: 1,
      kOhm: 1e3,
      MOhm: 1e6
    },
    capacitance: {
      pF: 1e-12,
      nF: 1e-9,
      uF: 1e-6
    }
  };

  function convertToSI(value, unit, category) {
    const categoryTable = UNIT_FACTORS[category];
    if (!categoryTable || !(unit in categoryTable)) {
      return Number.NaN;
    }

    return value * categoryTable[unit];
  }

  function calculateAstable(r1, r2, c) {
    const th = 0.693 * (r1 + r2) * c;
    const tl = 0.693 * r2 * c;
    const period = th + tl;
    const frequency = period > 0 ? 1 / period : 0;
    const dutyCycle = period > 0 ? (th / period) * 100 : 0;

    return {
      th,
      tl,
      period,
      frequency,
      dutyCycle
    };
  }

  function calculateMonostable(r, c) {
    return {
      pulseWidth: 1.1 * r * c
    };
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function positiveNumber(raw) {
    const parsed = Number.parseFloat(raw);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      return null;
    }

    return parsed;
  }

  function numericOrDefault(raw, fallback) {
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function formatNumber(value, digits) {
    const precision = typeof digits === "number" ? digits : 3;
    if (!Number.isFinite(value)) {
      return "0";
    }

    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: precision
    }).format(value);
  }

  function formatSignedPercent(value) {
    const sign = value >= 0 ? "+" : "-";
    return `${sign}${formatNumber(Math.abs(value), 2)}%`;
  }

  function formatEngineering(value, unit) {
    if (!Number.isFinite(value) || value === 0) {
      return `0 ${unit}`;
    }

    const abs = Math.abs(value);

    if (abs >= 1e6) {
      return `${formatNumber(value / 1e6, 3)} M${unit}`;
    }

    if (abs >= 1e3) {
      return `${formatNumber(value / 1e3, 3)} k${unit}`;
    }

    if (abs >= 1) {
      return `${formatNumber(value, 3)} ${unit}`;
    }

    if (abs >= 1e-3) {
      return `${formatNumber(value * 1e3, 3)} m${unit}`;
    }

    if (abs >= 1e-6) {
      return `${formatNumber(value * 1e6, 3)} u${unit}`;
    }

    if (abs >= 1e-9) {
      return `${formatNumber(value * 1e9, 3)} n${unit}`;
    }

    return `${formatNumber(value * 1e12, 3)} p${unit}`;
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return "0 s";
    }

    if (seconds >= 60) {
      return `${formatNumber(seconds / 60, 3)} min`;
    }

    if (seconds >= 1) {
      return `${formatNumber(seconds, 3)} s`;
    }

    if (seconds >= 1e-3) {
      return `${formatNumber(seconds * 1e3, 3)} ms`;
    }

    if (seconds >= 1e-6) {
      return `${formatNumber(seconds * 1e6, 3)} us`;
    }

    if (seconds >= 1e-9) {
      return `${formatNumber(seconds * 1e9, 3)} ns`;
    }

    return `${formatNumber(seconds * 1e12, 3)} ps`;
  }

  function formatFrequency(hz) {
    if (!Number.isFinite(hz) || hz <= 0) {
      return "0 Hz";
    }

    if (hz >= 1e9) {
      return `${formatNumber(hz / 1e9, 3)} GHz`;
    }

    if (hz >= 1e6) {
      return `${formatNumber(hz / 1e6, 3)} MHz`;
    }

    if (hz >= 1e3) {
      return `${formatNumber(hz / 1e3, 3)} kHz`;
    }

    return `${formatNumber(hz, 3)} Hz`;
  }

  function shortTimeTick(seconds) {
    const numeric = Number(seconds);

    if (!Number.isFinite(numeric)) {
      return "";
    }

    if (Math.abs(numeric) >= 1) {
      return `${formatNumber(numeric, 2)} s`;
    }

    if (Math.abs(numeric) >= 1e-3) {
      return `${formatNumber(numeric * 1e3, 2)} ms`;
    }

    if (Math.abs(numeric) >= 1e-6) {
      return `${formatNumber(numeric * 1e6, 2)} us`;
    }

    return `${formatNumber(numeric * 1e9, 2)} ns`;
  }

  function buildAstableWaveData(th, tl, cycles, vcc) {
    const points = [];
    const high = Number.isFinite(vcc) ? vcc : VCC;
    let t = 0;

    for (let cycle = 0; cycle < cycles; cycle += 1) {
      points.push({ x: t, y: high });
      t += th;
      points.push({ x: t, y: high });
      points.push({ x: t, y: 0 });
      t += tl;
      points.push({ x: t, y: 0 });
    }

    return points;
  }

  function buildAstableCapData(r1, r2, c, th, tl, cycles, vcc) {
    const points = [];
    const samples = 36;
    const high = Number.isFinite(vcc) ? vcc : VCC;
    let t = 0;

    for (let cycle = 0; cycle < cycles; cycle += 1) {
      for (let i = 0; i <= samples; i += 1) {
        const local = (i / samples) * th;
        const v = high - ((2 * high) / 3) * Math.exp(-local / ((r1 + r2) * c));
        points.push({ x: t + local, y: v });
      }

      t += th;

      for (let i = 0; i <= samples; i += 1) {
        const local = (i / samples) * tl;
        const v = ((2 * high) / 3) * Math.exp(-local / (r2 * c));
        points.push({ x: t + local, y: v });
      }

      t += tl;
    }

    return points;
  }

  function buildMonostableWaveData(pulse, active, vcc) {
    const high = Number.isFinite(vcc) ? vcc : VCC;
    const pre = Math.max(pulse * 0.08, 1e-6);
    const post = Math.max(pulse * 0.2, 2e-6);

    if (!active) {
      return [
        { x: 0, y: 0 },
        { x: pre + pulse + post, y: 0 }
      ];
    }

    return [
      { x: 0, y: 0 },
      { x: pre, y: 0 },
      { x: pre, y: high },
      { x: pre + pulse, y: high },
      { x: pre + pulse, y: 0 },
      { x: pre + pulse + post, y: 0 }
    ];
  }

  function buildMonostableCapData(r, c, pulse, active, vcc) {
    const high = Number.isFinite(vcc) ? vcc : VCC;

    if (!active) {
      return [
        { x: 0, y: 0 },
        { x: Math.max(pulse * 1.2, 2e-6), y: 0 }
      ];
    }

    const samples = 70;
    const total = Math.max(pulse * 1.4, 1e-6);
    const points = [];

    for (let i = 0; i <= samples; i += 1) {
      const t = (i / samples) * total;
      const v = high * (1 - Math.exp(-t / (r * c)));
      points.push({ x: t, y: Math.min(v, high) });
    }

    return points;
  }

  function buildThresholdDataset(label, value, maxX, color) {
    return {
      label,
      data: [
        { x: 0, y: value },
        { x: maxX, y: value }
      ],
      borderColor: color,
      borderDash: [7, 5],
      pointRadius: 0,
      borderWidth: 1.4
    };
  }

  return {
    VCC,
    UNIT_FACTORS,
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
  };
});
