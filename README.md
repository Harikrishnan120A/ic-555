# IC 555 Timer Calculator & Simulator

A polished educational web app for LIC students to design, calculate, and visualize 555 Timer circuits in Astable and Monostable modes.

## What This Project Includes

- Astable mode calculator with real-time outputs:
  - Time HIGH (TH)
  - Time LOW (TL)
  - Period (T)
  - Frequency (f)
  - Duty cycle
- Monostable mode calculator with trigger simulation:
  - Pulse width (T)
- Unit conversion support:
  - Resistance: Ohm, kOhm, MOhm
  - Capacitance: pF, nF, uF
- Real-time sliders + input fields with instant updates
- Chart.js visualizations:
  - Astable output waveform
  - Astable capacitor charge/discharge curve
  - Monostable pulse waveform
  - Monostable capacitor charging curve
  - 1/3 Vcc and 2/3 Vcc threshold lines
- Dark/light mode toggle
- Example presets:
  - LED Blinker
  - Tone Generator
  - Metronome 2 Hz
  - Pulse Generator
  - 2s Delay Timer
- Save/load/delete circuit designs via local storage
- Astable circuit A vs circuit B side-by-side comparison
- Export chart as PNG
- Export printable report (save as PDF through browser print dialog)
- Formula explanation card for viva presentations
- Circuit-themed visual background and premium motion styling
- Offline Chart.js bundle for internet-free demos
- Component-level utility unit tests
- Dedicated presentation mode with fullscreen toggle and keyboard shortcut (P)
- Staged section reveal choreography for smoother live demonstration flow

## Project Structure

- index.html
- style.css
- core.js
- script.js
- assets/vendor/chart.umd.min.js
- tests/timer-core.test.js
- package.json
- README.md

## How To Run

1. Open this folder in VS Code.
2. Open index.html in any modern browser.
3. Start interacting with values, sliders, mode tabs, and charts.

No installation or backend is required.

### Run Unit Tests

1. Open terminal in the project folder.
2. Run: npm test

This executes component-level tests for calculations and formatting utilities in core.js.

## Recommended Demo Flow (For Viva)

1. Show Astable mode and edit R1, R2, C.
2. Explain TH, TL, T, f, and duty updates in real time.
3. Show waveform and capacitor threshold crossing at 1/3 and 2/3 Vcc.
4. Switch to Monostable mode and press Trigger Pulse.
5. Demonstrate preset loading and saved design retrieval.
6. Press P to enter Presentation Mode for fullscreen display.
7. Export one chart as PNG and print the report.

## Notes

- All calculations are done internally in SI units.
- Output values are automatically formatted to user-friendly units.
- Input validation prevents non-positive values.
- The app is now split into:
  - core.js for reusable utility logic (calculation, conversion, formatting, waveform generation)
  - script.js for UI, interactions, charts, and persistence
