# Sound Explorables

[中文](README.md) · **Live: https://du8866-nice.github.io/sound-explorables/**

Five interactive labs on synthesis and music theory that you can hear and see at the same time: where timbre comes from, ADSR envelopes, filters and resonance, why equal temperament is slightly out of tune, and how a drum machine's tempo and swing work. Every sound is synthesized live in the page with Web Audio; there are no recordings. Move a slider and the sound and the plots change together. Nothing to install. The pages are in Simplified Chinese.

![Filter lab: the cutoff sweeps across a sawtooth's harmonics, with a resonant peak at high Q](docs/filter.gif)

## Labs

| # | Lab | What you hear and see |
|---|-----|-----------------------|
| 1 | [Waveform and timbre](https://du8866-nice.github.io/sound-explorables/labs/waveform.html) | Which harmonics make sine, square, saw and triangle waves; build your own timbre with 8 sliders; remove the fundamental and still hear the pitch |
| 2 | [ADSR envelope](https://du8866-nice.github.io/sound-explorables/labs/adsr.html) | The same waveform turns into piano, strings, pluck, organ or pad with a different loudness curve; play the keys with a mouse, touch or keyboard |
| 3 | [Filters](https://du8866-nice.github.io/sound-explorables/labs/filter.html) | Low-pass, high-pass and band-pass responses and how much of each harmonic survives; the resonant "wah" at high Q, with an optional sweep |
| 4 | [Intervals and tuning](https://du8866-nice.github.io/sound-explorables/labs/intervals.html) | Just intonation against 12-tone equal temperament; the equal-tempered major third is 13.7 cents sharp and beats about 10 times a second on C4, the just one doesn't beat |
| 5 | [Rhythm and sequencer](https://du8866-nice.github.io/sound-explorables/labs/sequencer.html) | A 4-track, 16-step drum machine with four-on-the-floor, rock and hip-hop presets; hear what tempo and swing do to the groove |

| Waveform and harmonics | ADSR envelope (dark mode) |
|---|---|
| ![Waveform lab](docs/waveform.png) | ![ADSR lab](docs/adsr.png) |
| **Intervals and tuning** | **Rhythm and sequencer** |
| ![Intervals lab](docs/intervals.png) | ![Sequencer lab](docs/sequencer.png) |

## Features

- **Real synthesis, not playback**: additive synthesis, ADSR, biquad filters and drums are generated live with Web Audio.
- **Tested math**: the calculations behind the plots live in [`assets/sound.js`](assets/sound.js) with 10 unit tests, for example additive synthesis converging to a square wave, ADSR releasing from the current level when a key is let go during the attack, a Q = 0.707 low-pass being exactly −3 dB at the cutoff, the cents gap between equal and just intervals (fifth −1.96, major third +13.69, minor third −15.64), a just major third having no beats, and the swing offsets.
- **Easy on the ears**: output goes through a compressor and the default volume is low. Headphones and a low volume are recommended before the first play.
- **Static pages**: HTML and plain JavaScript modules; no framework, no build step, no tracking.
- **Accessible**: piano keys and sequencer steps work from the keyboard (Tab to a key, hold Space to play); every control has a label and a value, plots have text descriptions, and readouts are announced with `aria-live`. Dark mode and narrow phone screens are supported.

## Run locally

```bash
git clone https://github.com/DU8866-nice/sound-explorables.git
cd sound-explorables
python3 -m http.server 8000
# open http://localhost:8000
```

Tests:

```bash
node --test tests/*.test.mjs      # math, Node 18+
python3 tests/smoke.py            # browser smoke test, needs Playwright
```

## Contributing

Issues and pull requests are welcome: corrections, new labs (FM synthesis, reverb and delay, chord progressions, sampling and aliasing) or translations. Put new calculations in `assets/sound.js` as pure functions with tests, and keep the page structure: bench → try it → how it works → takeaways.

Sister projects: [Signals and Systems](https://github.com/DU8866-nice/dive-into-signals) · [LLM Explorables](https://github.com/DU8866-nice/llm-explorables) · [Agent Explorables](https://github.com/DU8866-nice/agent-explorables)

## License

[MIT](LICENSE) © James Du (DU8866-nice)
