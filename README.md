<!--
  功能：说明圣诞树项目的实现功能、目录结构、复现方法和运行流程。
-->
# 炫彩粒子圣诞树

对照小红书笔记「终于也搓了一个代码圣诞树」复刻的互动页面。页面使用原生 WebGL2 绘制粒子圣诞树、立体羽毛、丝带光带、程序极光和水面倒影，不依赖 Three.js。

展示页面：

```text
https://liuyuxin-ishere.github.io/Christmas-tree/
```

## 实现的功能

### 开场动画

1. 冰蓝粒子排成倾斜约 15 度的银河盘，绕中心球状核旋转。
2. 约 0.5 秒内坍缩成中心小球。
3. 炸开后出现立体羽毛，羽毛向左下缓慢漂移，速度随体积变化并带平滑噪声。
4. 粒子重聚成圣诞树。树顶装饰在光带完成前不显示。
5. 丝带光带从树底绕树向上攀升，默认二次衰减，时长约 5.2 秒。四角星跟随丝带前端，进度与丝带一致。
6. 光带完成后出现树顶装饰：玫瑰主题为爱心，冰蓝和炫彩为主题星星，从小放大。
7. 右侧显示 Merry Christmas 和祝福语，左侧代码流按时间逐行出现。

### 画面内容

- 程序极光背景：弯曲光幕、竖向射线、缓慢流动；树后区域压暗。电脑和手机都保留极光。
- 树体粒子、树内主题色光点，以及 3 个带呼吸灯的异色球。
- 半透明丝带面片，底部离地衰减。被树遮挡的丝带会更暗、更透明。
- 开场银河羽毛和炸开后的飘落羽毛。
- 低分辨率水面倒影，远处粒子裁剪。电脑和手机都保留倒影。
- 亮部提取后的一次模糊泛光。

### 交互与性能

- 拖动旋转视角，滚轮缩放，重播开场。
- 开场按阶段播放羽毛爆炸、粒子聚合、丝带攀升和树顶装饰音效；树聚合后循环舒缓的圣诞纯音乐。漩涡阶段不再播放音效。右下角可开关音乐。手机和电脑都需要先点一下页面或音乐按钮才会出声。
- 主题：冰蓝、玫瑰、炫彩。树、丝带、树顶装饰、底部光晕和页面文字随主题变色。
- 树体粒子：电脑 88000，手机 26000。
- 调试模式可单独查看漩涡、坍缩、炸开、重聚、光带、树顶装饰，并可切换光带缓动。
- 左上角性能框只在调试模式显示，内容包括 FPS、帧间隔、渲染耗时、粒子数和高低帧率说明。
- 桌面锁定 60 FPS，手机锁定 30 FPS。页面切到后台时暂停渲染。
- 粒子动画在 GPU 顶点着色器中计算。
- 手机端保留极光、倒影和泛光，同时降低天空、倒影和泛光分辨率，并在羽毛或丝带不可见时跳过对应更新。

## 仓库目录结构

```text
colorful-christmas-tree/
├── index.html                      页面入口
├── README.md                       项目说明
├── css/
│   └── style.css                   画布、代码流、祝福文字和按钮样式
├── js/
│   ├── main.js                     入口、交互、主题、调试和帧循环
│   ├── config.js                   树尺寸、主题配色和代码流文案
│   ├── math.js                     随机、插值、风场、轮廓点和相机矩阵
│   ├── timeline.js                 开场时间轴和调试阶段进度
│   ├── quality.js                  桌面和手机的渲染质量档位
│   ├── particles.js                粒子数据生成
│   ├── feathers.js                 立体羽毛实例更新
│   ├── ribbon.js                   丝带面片生成与攀升更新
│   ├── gltf.js                     读取羽毛 GLB
│   ├── shaders.js                  天空、粒子、羽毛、丝带和后期着色器
│   ├── renderer.js                 WebGL2 初始化、帧缓冲和绘制流程
│   ├── hud.js                      代码流与祝福文字
│   ├── audio.js                    阶段音效、圣诞纯音乐和音乐开关
│   └── perf.js                     调试模式下的性能统计
├── tests/
│   └── quality.test.js             质量档位测试
├── assets/
│   ├── feather.glb                 免费羽毛模型，来源 polyfork.dev
│   ├── meshopt_decoder.module.js   meshoptimizer 解码器
│   ├── crystal-shard.glb           早期试验资源，当前页面未使用
│   └── audio/                      舒缓圣诞纯音乐和阶段音效
└── ref/
    ├── note.mp4                    参考笔记视频
    └── frames/                     参考视频抽帧
```

## 项目架构图

```mermaid
flowchart TB
  subgraph page [页面层]
    HTML["index.html"]
    CSS["css/style.css"]
    HUDDOM["代码流 / 祝福 / 按钮"]
  end

  subgraph runtime [运行层]
    MAIN["js/main.js"]
    TIME["js/timeline.js"]
    QUAL["js/quality.js"]
    HUD["js/hud.js"]
    PERF["js/perf.js"]
    AUDIO["js/audio.js"]
  end

  subgraph scene [场景数据]
    CFG["js/config.js"]
    MATH["js/math.js"]
    PART["js/particles.js"]
    FEATH["js/feathers.js"]
    RIBBON["js/ribbon.js"]
    GLTF["js/gltf.js"]
  end

  subgraph gpu [绘制层]
    REN["js/renderer.js"]
    SHD["js/shaders.js"]
    ASSET["assets/feather.glb"]
  end

  HTML --> CSS
  HTML --> HUDDOM
  HTML --> MAIN
  MAIN --> TIME
  MAIN --> QUAL
  MAIN --> HUD
  MAIN --> PERF
  MAIN --> AUDIO
  MAIN --> PART
  MAIN --> FEATH
  MAIN --> RIBBON
  MAIN --> GLTF
  MAIN --> REN
  CFG --> PART
  CFG --> RIBBON
  CFG --> HUD
  MATH --> MAIN
  MATH --> PART
  MATH --> FEATH
  QUAL --> REN
  GLTF --> ASSET
  REN --> SHD
  HUD --> HUDDOM
  PERF --> HUDDOM
```

## 运行示意图

```mermaid
flowchart TD
  START["打开页面"] --> LOAD["加载羽毛模型和粒子数据"]
  LOAD --> LOOP["帧循环"]
  LOOP --> CLOCK{"是否调试阶段"}
  CLOCK -->|否| TL["timeline 计算开场进度"]
  CLOCK -->|是| DBG["debugTimeline 固定当前阶段"]
  TL --> UPDATE["按可见性更新羽毛、丝带和 HUD"]
  DBG --> UPDATE
  UPDATE --> REFL["低分辨率倒影通道"]
  REFL --> SKY["绘制夜空和程序极光"]
  SKY --> WATER["叠加水面倒影"]
  WATER --> SCENE["绘制羽毛、丝带和粒子"]
  SCENE --> BLOOM["提取亮部并模糊泛光"]
  BLOOM --> SHOW["输出到画布"]
  SHOW --> LOOP
```

开场阶段顺序：

```mermaid
flowchart LR
  A["粒子漩涡"] --> B["坍缩"]
  B --> C["炸开"]
  C --> D["重聚成树"]
  D --> E["丝带攀升"]
  E --> F["树顶装饰"]
  F --> G["祝福文字"]
```

## 复现方法

需要支持 WebGL2 的浏览器，以及本机 Python 或其他静态文件服务。页面通过 ES Module 加载脚本，不能直接双击 `index.html` 用 `file://` 打开。

1. 克隆仓库：

```bash
git clone https://github.com/liuyuxin-ishere/Christmas-tree.git
cd Christmas-tree
```

2. 在项目根目录启动本地服务：

```bash
python -m http.server 8766
```

3. 浏览器访问：

```text
http://127.0.0.1:8766/
```

同一局域网内的手机，可把地址换成电脑的局域网 IP，例如：

```text
http://192.168.1.2:8766/
```

调试时可打开：

```text
http://127.0.0.1:8766/?debug=1
```

`?debug=1` 只作为调试入口标记。性能框和阶段按钮仍需点击底部「调试」后才会显示。

质量档位测试：

```bash
node --test tests/quality.test.js
```

## 操作

- 拖动：旋转视角
- 滚轮：缩放
- 底部按钮：冰蓝 / 玫瑰 / 炫彩、调试、重播、音乐开关
- 调试按钮展开后：粒子漩涡、坍缩、炸开、重聚、光带、树顶装饰
- 光带调试时可切换衰减、二次衰减、线性加快、二次加快、平滑、慢快慢
