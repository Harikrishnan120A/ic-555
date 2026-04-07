const assert = require("assert");
const core = require("../core.js");

function almostEqual(actual, expected, epsilon = 1e-9) {
  const ok = Math.abs(actual - expected) <= epsilon;
  assert.ok(ok, `Expected ${expected}, got ${actual}`);
}

function runTest(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (error) {
    console.error(`FAIL: ${name}`);
    console.error(error.message);
    process.exitCode = 1;
  }
}

runTest("convertToSI converts resistance and capacitance units", () => {
  assert.strictEqual(core.convertToSI(10, "kOhm", "resistance"), 10000);
  assert.strictEqual(core.convertToSI(2.2, "MOhm", "resistance"), 2200000);
  assert.strictEqual(core.convertToSI(4.7, "uF", "capacitance"), 4.7e-6);
  assert.strictEqual(core.convertToSI(220, "nF", "capacitance"), 220e-9);
});

runTest("calculateAstable computes timing and frequency correctly", () => {
  const r1 = 4700;
  const r2 = 10000;
  const c = 10e-6;
  const result = core.calculateAstable(r1, r2, c);

  almostEqual(result.th, 0.693 * (r1 + r2) * c, 1e-12);
  almostEqual(result.tl, 0.693 * r2 * c, 1e-12);
  almostEqual(result.period, result.th + result.tl, 1e-12);
  almostEqual(result.frequency, 1 / result.period, 1e-12);
  almostEqual(result.dutyCycle, (result.th / result.period) * 100, 1e-9);
});

runTest("calculateMonostable computes pulse width", () => {
  const result = core.calculateMonostable(100000, 10e-6);
  almostEqual(result.pulseWidth, 1.1, 1e-12);
});

runTest("formatTime selects practical units", () => {
  assert.strictEqual(core.formatTime(2), "2 s");
  assert.strictEqual(core.formatTime(0.005), "5 ms");
  assert.strictEqual(core.formatTime(3e-6), "3 us");
});

runTest("formatFrequency selects practical units", () => {
  assert.strictEqual(core.formatFrequency(120), "120 Hz");
  assert.strictEqual(core.formatFrequency(5200), "5.2 kHz");
  assert.strictEqual(core.formatFrequency(2.4e6), "2.4 MHz");
});

runTest("formatEngineering shows SI prefixes", () => {
  assert.strictEqual(core.formatEngineering(3300, "ohm"), "3.3 kohm");
  assert.strictEqual(core.formatEngineering(2.2e-6, "F"), "2.2 uF");
});

runTest("waveform generators provide non-empty output", () => {
  const astable = core.buildAstableWaveData(0.01, 0.02, 4);
  const mono = core.buildMonostableWaveData(0.05, true);

  assert.ok(astable.length > 0);
  assert.ok(mono.length > 0);
  assert.strictEqual(mono[0].y, 0);
});

runTest("astable waveform preserves exact TH/TL transition timing", () => {
  const th = 0.002;
  const tl = 0.003;
  const wave = core.buildAstableWaveData(th, tl, 2);

  assert.strictEqual(wave[1].x, th);
  assert.strictEqual(wave[3].x, th + tl);
  assert.strictEqual(wave[5].x, th + tl + th);
  assert.strictEqual(wave[7].x, (th + tl) * 2);
});

runTest("monostable waveform high duration matches pulse width", () => {
  const pulse = 0.04;
  const wave = core.buildMonostableWaveData(pulse, true);
  const highStart = wave[2].x;
  const highEnd = wave[3].x;

  almostEqual(highEnd - highStart, pulse, 1e-12);
});

if (process.exitCode !== 1) {
  console.log("All core utility tests completed.");
}
