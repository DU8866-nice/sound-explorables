# 动手玩声音 · Sound Explorables

[English](README.en.md) · **在线体验：https://du8866-nice.github.io/sound-explorables/**

5 个在浏览器里边听边看的互动实验，讲清楚合成器和乐理：音色是怎么来的、ADSR 包络、滤波器和共振、平均律为什么“不准”、鼓机的节奏和摇摆。所有声音都由网页用 Web Audio 现场合成，没有一个录音文件；拖动滑块，声音和图一起变。不用安装，打开就能玩。

![滤波器实验：截止频率扫过锯齿波的谐波，Q 调高后截止处出现共振峰](docs/filter.gif)

## 实验

| # | 实验 | 你会听到、看到 |
|---|------|----------------|
| 1 | [波形与音色](https://du8866-nice.github.io/sound-explorables/labs/waveform.html) | 正弦、方波、锯齿波、三角波各由哪些谐波组成；8 根滑块自己拼音色；去掉基频后耳朵仍然听出原来的音高 |
| 2 | [包络 ADSR](https://du8866-nice.github.io/sound-explorables/labs/adsr.html) | 同一个波形，换一条音量曲线就从钢琴变成弦乐、拨弦、风琴、铺底；琴键可以用鼠标、触屏或键盘弹 |
| 3 | [滤波器](https://du8866-nice.github.io/sound-explorables/labs/filter.html) | 低通、高通、带通的频率响应，谐波经过滤波后还剩多少；共振 Q 调高后的“哇”声，可自动扫频 |
| 4 | [音程与调律](https://du8866-nice.github.io/sound-explorables/labs/intervals.html) | 纯律和十二平均律对比着听；大三度高 13.7 音分、C4 上每秒拍 10 次，纯律则不拍 |
| 5 | [节奏与音序器](https://du8866-nice.github.io/sound-explorables/labs/sequencer.html) | 4 轨 × 16 步的鼓机：动次打次、摇滚、嘻哈预设，速度和摇摆怎么改变律动 |

| 波形与谐波 | 包络 ADSR（深色模式） |
|---|---|
| ![波形实验](docs/waveform.png) | ![ADSR 实验](docs/adsr.png) |
| **音程与调律** | **节奏与音序器** |
| ![音程实验](docs/intervals.png) | ![音序器实验](docs/sequencer.png) |

## 适合谁

- 刚开始玩编曲软件（库乐队、FL Studio、Ableton），面对满屏旋钮不知道从哪下手的人。
- 用 Suno 之类的 AI 写歌，想知道提示词里的“synth pad”“lo-fi”“swing”到底是什么声音的人。
- 学信号与系统、数字信号处理的同学：频谱、滤波器、零极点在这里都能直接听见。

## 特点

- **真合成，不是播放录音**：加法合成、ADSR、双二阶滤波器、鼓声都由 Web Audio 实时生成。
- **数学有测试**：画图用的计算放在 [`assets/sound.js`](assets/sound.js)，10 个单元测试检查，比如加法合成逼近方波、ADSR 在攻击段松手时从当前音量开始释放、低通在 Q = 0.707 时截止处正好 −3 dB、平均律和纯律的音分差（五度 −1.96、大三度 +13.69、小三度 −15.64）、纯律大三度没有拍音、摇摆的时间偏移。
- **护耳朵**：总输出经过压缩器，默认音量较小；建议戴耳机、先把音量调小再播放。
- **纯静态网页**：HTML + 原生 JavaScript 模块，没有框架、没有构建步骤、没有追踪。
- **可访问**：琴键和鼓机格子都能用键盘操作（Tab 选中，空格按住发声），控件都有标签和数值，图有文字描述，读数用 `aria-live` 播报；支持深色模式和窄屏手机。

## 本地运行

```bash
git clone https://github.com/DU8866-nice/sound-explorables.git
cd sound-explorables
python3 -m http.server 8000
# 打开 http://localhost:8000
```

运行测试：

```bash
node --test tests/*.test.mjs      # 数学部分，需要 Node 18+
python3 tests/smoke.py            # 浏览器冒烟测试，需要 Playwright
```

## 目录结构

```
index.html            目录页（顶部有一排可以直接弹的琴键）
labs/*.html           5 个实验
assets/sound.js       计算：音高与音名、谐波配方、ADSR、双二阶滤波器、音分与拍频、摇摆
assets/audio.js       发声：Web Audio 振荡器、包络、滤波器、鼓声、屏幕琴键
assets/plot.js        极简画布绘图，颜色跟随浅色/深色主题
tests/                单元测试和浏览器冒烟测试
```

## 参与贡献

欢迎提 issue 和 PR：发现说法有误、想加新实验（比如调频合成 FM、混响和延迟、和弦进行、采样与混叠），或者翻译成其他语言都可以。新实验请把计算写成纯函数放进 `assets/sound.js` 并加测试，页面保持“实验台 → 动手试试 → 原理 → 要点”的结构。

姊妹项目：[动手学信号与系统](https://github.com/DU8866-nice/dive-into-signals) · [动手玩大模型](https://github.com/DU8866-nice/llm-explorables) · [动手玩智能体](https://github.com/DU8866-nice/agent-explorables)

## 许可证

[MIT](LICENSE) © James Du (DU8866-nice)
