# 小鱼极速冲刺

**[官网试玩](https://niannianweike.top/tools/xiaoyu-gate-rush/)**

竖屏跑酷、英语词汇与口算练习。

## 本地运行

已附构建好的浏览器脚本。可以用浏览器打开 `index.html`，也可以在项目目录运行 `python3 -m http.server 8000`，然后打开 `http://localhost:8000/`。

修改 JavaScript 后，在项目根目录运行以下命令重建脚本。

```sh
npx --yes esbuild@0.25.11 js/app.js --bundle --format=iife --outfile=js/app.bundle.js
```

## 非商用许可

项目原创代码及本发布版的原创示例素材按 [PolyForm Noncommercial 1.0.0](LICENSE) 提供源码。非商用使用、修改和分发遵循该许可及其保留声明的要求。商用须另行取得权利人授权。分发时请保留 [NOTICE](NOTICE) 和 [ts-fsrs 的 MIT 许可](vendor/ts-fsrs/LICENSE)。

## 配音与素材

官网版本使用豆包 AI 合成配音。这个仓库不附带官网版生成的录音、音色或模型，也不授予这些内容的使用或再分发权。演示发音由浏览器的 Web Speech API 按需合成，实际音色和可用性取决于浏览器及系统。

公开演示使用独立编写的示例词库、新绘制的占位图及合成提示音。官网版使用的教材词库、原版美术和录音没有随本仓库分发。需要加入第三方教材、音频或美术时，请先取得与用途、分发范围相符的许可。
