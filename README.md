# Lv.999魔改MEMO

给 DSH（DeepSeek Harness）加一组**按需查备忘录**的工具，外加一个会围着书架转圈、抽书查看的小动画。

一句话：把一份十几万字符的 `MEMO.md` 切成几百段，每次只取需要的那一段——而不是把整份读进上下文。

> **0.4.0 新功能 · Self-memo 挂件**：输入框下方多一个 144×38 的霓虹 `Self-memo` 小挂件。点一下，它会往当前会话发送一条复盘指令：总结本次对话的高价值经验（高概率坑 / 较严重的错误），**自动写进 MEMO 的合适位置**（全局 §1 对应子节 / 工作区 MEMO 项目节），再询问你是否把本次对话的「项目/任务」信息存入跨工作区可检索的 Self-memo 记录库（`selfmemo_save` / `selfmemo_search` / `selfmemo_list`）。

---

## 它解决什么问题

AI 助手在长期工作中会攒出一份越来越大的备忘录（一份长期沉淀的 `MEMO.md` 很容易长到 **十几万字符 ≈ 几万 token**）。
每次要查"那个端口是多少"，如果把整份读进去，一次就烧掉 3 万 token，而且大部分内容跟当前问题无关。

这个插件把备忘录做成**可按需索引**的知识库：

- 想找东西 → 先看目录（约 600 token），再取那一节（几百到几千 token）
- 想全局扫一眼 → 取「精简版」（约为原文 1/5）
- 每次查询省了多少，右上角面板实时显示

---

## 安装

> **先确认你的 profile 名**：下面命令里的 `desktop` 只是 DSH 的常见默认值，**你的机器上不一定叫这个**。
> 看一下 profile 目录里的子目录名，把命令里的 `desktop` 换成你自己的：
>
> - Windows：`dir %USERPROFILE%\.dsh\profiles`
> - Linux / macOS：`ls ~/.dsh/profiles`
>
> 名字对不上会直接报找不到 profile，不会装坏任何东西，但白折腾一次。

### 从 npm 安装（国内推荐，走镜像）

```bash
# 把 desktop 换成你自己的 profile 名
dsh plugin --profile desktop add lv999-dsh-memo
```

指定版本：`lv999-dsh-memo@0.3.2`。

### 从 GitHub 安装

```bash
# dsh 可执行文件路径以你的安装位置为准
dsh plugin --profile desktop add "github:silverwolf2me/dsh-memo#v0.3.2"
```

也可以在 DSH 的插件管理里贴 `github:silverwolf2me/dsh-memo`。

装完**关掉 DSH 窗口重新打开**（client 插件不热重载）。

### 本地目录安装（开发用）

已经 clone 到本地时，仓库里的 `scripts/install-local.mjs` 会改 profile 的 `package.json`、补 `pnpm-lock` 条目、建软链：

```powershell
# 把 desktop 换成你自己的 profile 名；不传参数时脚本默认用 desktop
node scripts/install-local.mjs --profile desktop
```

它只动 profile 的 `package.json` / `pnpm-lock.yaml` / `node_modules` 三处，每步先备份；某一步失败不继续。

### 第一次用：建一份备忘录

插件本身**不会自动创建** `MEMO.md`。装好后如果还没有备忘录：

1. 调用 `memo_init` —— 按插件自带模板创建 `~/.dsh/MEMO.md`（已存在时拒绝覆盖，不会动你的文件）
2. 或者手动把 `templates/MEMO.example.md` 复制到 `~/.dsh/MEMO.md`

建好之后 `memo_outline` 就能看到目录，其余工具随之可用。

---

## 工具（模型用）

| 工具 | 用途 | 典型消耗 |
|---|---|---|
| `memo_init` | 创建备忘录骨架；已存在则拒绝，`force=true` 先备份再覆盖 | 一行确认 |
| `memo_guide` | 《备忘录使用规范》：分区、写什么写哪、追加规矩 | ~1k tok |
| `memo_outline` | 目录：节号 / 标题 / 行号 / 字符数 / 估算 token；`q` 可按标题过滤 | ~600 tok |
| `memo_section` | 按节号取原文 | 0.5~4k tok |
| `memo_search` | 关键词/正则搜索；多个词用空格分开 = AND（先按整节匹配） | ~300 tok |
| `memo_project` | 按项目名取整张卡（按节号或标题匹配） | 1~4k tok |
| `memo_quick` | 速查：machine / ports / interpreters / dirs / commands | ~150 tok |
| `memo_status` | 当前状态表 | ~500 tok |
| `memo_playbook` | 可复用套路 | ~300 tok |
| `memo_append` | 追加内容（自动备份 + 读回校验 + 失败回滚） | 一行确认 |
| `memo_lite` | 取**精简版**（全局速览） | 1~3k tok |
| `memo_compact` | 生成精简版 `MEMO.lite.md`（原文件一字不动） | 一行确认 |
| `selfmemo_save` | 保存本次对话的「项目/任务」信息与高价值经验（跨工作区检索） | 一行确认 |
| `selfmemo_search` | 在 Self-memo 记录库里按关键词搜索项目/任务记录 | 几百 tok |
| `selfmemo_list` | 列出 Self-memo 记录库里的全部记录 | 几百~2k tok |

---

## 让 AI 知道怎么用（memo_guide）

插件内置一份《备忘录使用规范》。模型不确定某条内容该写 MEMO 还是 `AGENTS.md`、或者不知道放哪一节时，会先调 `memo_guide`：

- **大分类分区**：§0 速查 / §1 环境与坑 / §3 项目 / §5 套路 / §6 状态，其余算专题
- **§0 下面怎么细分由你自己定**：插件按标题关键词找（如「端口」「解释器」），不要求固定编号
- **写什么写哪**：坑 / 路径 / 端口 / 版本 → MEMO；项目细节 → 该工作区自己的 MEMO；铁律 / 工作方式 → `AGENTS.md`
- **多工作区**：全局一份 + 每个工作区一份，各排各的目录，互不干扰
- **追加规矩**：自动备份、父节不能直接写、写完读回校验、失败回滚

第一次用可以直接复制 [`templates/MEMO.example.md`](templates/MEMO.example.md) 的骨架。

---

## 面板（人用）

右上角一个书签按钮，点开是面板：

- 备忘录规模（字符 / 行 / 节 / 项目卡）
- 本次运行统计：查询次数、累计返回字符、比整份读省了多少、精简版省了多少
- **最近查询**：时间 / 工具 / 参数 / 返回大小 / 节省比例（失败标红）
- **分类**：按用途分组（速查 / 环境与坑 / 项目 / 套路 / 状态 / 专题），组可折叠，点任意节就地预览
- **搜索框**：自己搜备忘录
- **精简**：点按钮 → 确认 → 生成 `MEMO.lite.md`

---

## Self-memo 挂件（人用）

输入框下方多一个**独立的霓虹小挂件**（`Self-memo`，黑底、青→品红渐变字、横版，约 144×38 大小）。它只做一件事：**你点它，它就开始复盘当前对话。**

1. 点击后，插件往当前会话注入一条复盘指令，模型自动开始：
   - 总结本次对话的**高价值经验**：高概率会再踩的坑、已经发生的较严重错误（症状 / 根因 / 规避与修复办法）；
   - **自动记入 MEMO**（不是只提炼不记录）：可复用经验按 MEMO 规范写入合适位置——全局 `~/.dsh/MEMO.md` 的 §1 对应子节（`memo_append`），项目/任务细节写入当前工作区 `MEMO.md` 的对应项目节；已有记录不重复写，并汇报记到了哪个文件/节；
   - 然后**主动询问你**：是否要把本次对话涉及的「项目/任务」信息（目标与结论、关键路径/命令、关键坑）记入可跨工作区检索的记录库。
2. 你同意后，模型调用 `selfmemo_save` 写入 `~/.dsh/self-memo/records.json`（同一 `kind` + 同名标题会更新）。
3. 以后在**任何工作区**提到相关项目/任务名，模型可先调 `selfmemo_search` 找回当时的记录。

> 挂件只是「触发器」，总结与询问由当前会话的模型完成；所以点完之后它会像正常对话一样继续回复你。

---

## 原理

### 1. 索引：把 Markdown 切成节

`lib/memo-core.js` 只做一件事：把 `MEMO.md` 解析成「节」的数组。

- 只认 `##` 和 `###` 两级标题（`#` 当文件标题）
- 每节的区间 = 本节标题行 → 下一个「同级或更高级」标题之前
- **节号从标题前缀提取**：`## 3.2 某项目` → id `3.2`；没有数字前缀的用 `h<行号>`
- 每次查询前先 `stat` 比对 `mtime` 和 `size`，文件没变就复用上次的索引

所有查询共用这个索引，返回统一的 `{ text, chars, tokens }`。

### 2. 为什么能省 token

| 操作 | 返回量 |
|---|---|
| 整份读 | ~191,000 字符 |
| `memo_outline` | ~2,000 字符 |
| `memo_section <节号>` | 几百~几千字符 |
| `memo_quick ports` | 880 字符 |

一次「查端口」从 19 万字符降到 880，省 99.5%。

### 3. 分类：按节号前缀归类

规则只看节号前缀，不看标题文字，所以换一份备忘录只要节号约定相同就自动生效：

```js
0.x            → 速查
1 / 2 / 4 / 7  → 环境与坑
3 / 3.x        → 项目
5              → 套路
6              → 状态
其余            → 专题
```

⚠ 一个坑：**父节的字符数包含全部子节**（父节的区间覆盖了它下面所有子节）。
统计总数时只能累加**叶子节**，否则数目会翻倍——第一次实现就是这么错的。

### 4. 精简备忘录：逐行打分

不是"删东西"，而是**另存一份高密度版**，原文件一个字不动。

对每一行按「信息密度」打分：

| 特征 | 分数 |
|---|---|
| 标题行 | 必留（100） |
| 表格行 `\| ... \|` | 45 |
| 含路径（`C:\` / `~/` / `/api/` / 文件扩展名） | 42 |
| 含端口 / `127.0.0.1` / `localhost` | 36 |
| 含命令（pip / npm / git / curl / pwsh …） | 30 |
| 含「坑 / 踩过 / 注意 / 不要 / 禁止 / 必须 / 铁律」 | 30 |
| 列表项 | 22 |
| 又长又没有信号（>160 字且分数 <25） | 0 —— 直接丢 |

然后按节的预算截断：

```
预算 = max(280, 节字符数 × ratio)      // ratio 默认 0.16
短节（<700 字符）整段保留，不值得压
代码块只留前 3 行
超出预算时从最低分行开始丢
```

⚠ 第二个坑：**父节只输出标题**，正文交给子节各自压缩。
否则父节会把所有子节再压一遍，同一段内容在精简版里出现两次（第一次实现输出 6.4 万字符、内容重复）。

实测（19 万字符的备忘录）：**191,790 → 36,053 字符，省 81%，86 个章节标题全部保留**。

产物落在同目录的 `MEMO.lite.md`，随时可以重新生成。

### 5. 书架动画

分两层，**主方案是预渲染视频**，兜底才是实时绘制。

#### 5.1 场景设计

- **三个双面书架**摆成等边三角形（边长 2.45，重心在原点），每个书架朝外转，中间留出空地
- 每层 8 本书，书是**有厚度的三维盒子**（前面 / 左面 / 右面三个面），高矮胖瘦用确定性伪随机，正反两面都摆满
- **相机**绕 Y 轴 8 秒转满一圈，同时抬高 2.5 米（约 25° 俯视），所以三角形的三个顶点分得开
- **每转 90° 抽一本书**：那本书从它自己的槽位离开（架上当场留一个洞），朝镜头飞 2.8 米、边飞边自转一圈、体积放大到 2.2 倍，然后沿原路落回**同一个洞**

#### 5.2 为什么落地看不出接缝

架上书和飞行书**用同一个绘制函数、同一组尺寸与颜色**：

```
u=0   飞行书 = 原尺寸，位置 = 架上位置   → 与架上那本完全重合
u=1   飞行书 = 原尺寸，位置 = 架上位置   → 落回原位
中间  放大 1 + sin(πu)×1.15 倍，飞到镜头前
```

所以「动画放完突然补一本书上去」这种事不会发生——它从来没有消失过，只是离开了原位。

早期版本踩过两次：
- 飞行书单独画成亮边框的盒子 → 落地瞬间换皮，像凭空补一本
- 书架上不画书（只有格子）→ 抽出来就是凭空出现

#### 5.3 怎么渲染成视频

用 [Remotion](https://remotion.dev) 逐帧渲染成 **VP9 + alpha 透明的 webm**：

```powershell
# 透明版（给插件用）
npx remotion render MemoShelf out/memo-shelf.webm `
  --codec=vp9 --pixel-format=yuva420p --image-format=png --crf=45

# 带界面底图的演示片（给人看）
npx remotion render MemoShelfButton out/demo.mp4 --codec=h264
```

- `--pixel-format=yuva420p` **必须有**，否则没有 alpha 通道
- `--crf=45` 把 8 秒 1080p 压到 5~7 MB（不带这个参数会到 15 MB）
- 8 秒正好转满一圈，首尾角度一致 → 可以无缝循环播放

#### 5.4 触发与播放

```
host 侧：每次工具调用 → stats.calls++ → 写 query-log.jsonl
client 侧：每 1.4 秒拉 /api/memo/ping.json
           发现 calls 变大 → 按钮加 playing 类 → 播视频
           播满 8 秒没有新查询 → 收回成书签
```

- 动画**不是全屏浮层**，而是右上角书签按钮自己从 34×34 展开成 200×200 的圆角小窗（CSS transition）
- 视频是按钮的**子元素**（`position:absolute; inset:0; object-fit:cover; border-radius:inherit`），所以展开收起时位置自动跟随
- 1600×900 的画面塞进正方形窗口时居中裁切

#### 5.5 Canvas 兜底

如果视频加载失败（没打包 / 解码失败 / 浏览器不支持 alpha），`lib/client.js` 里的 Canvas 场景会用**同一套投影数学**实时画一遍：

- 同样的三角函数投影（绕 Y 轴旋转 + 25° 俯仰 + 透视）
- 同样的三角形布局与抽书逻辑
- 尺寸固定 200×200，画在按钮里

兜底版比视频版朴素一些（没有辉光滤镜），但布局和动作一致。

---

## 效果一致性（装好就是视频里那样）

| 保证项 | 做法 |
|---|---|
| 动画画面 | **视频文件打包在 `assets/memo-shelf.webm`**，不是运行时现算的，安装即带 |
| 动画参数 | 全硬编码在源码里，不读配置文件，不会被环境改动 |
| 摆放与节奏 | 三角形、绕圈速度、抽书间隔都是常量 |
| 兜底 | 视频不可用时用 Canvas 画同一套场景，不会变成"什么都没有" |
| 备忘录路径 | `file` 留空时自动用 `~/.dsh/MEMO.md`，换机器不用改 |

唯一的运行时依赖是 **Chromium 内核**（DSH 桌面端是 Electron，天然支持 VP9 alpha webm）。
如果你的宿主不是 Chromium，动画会退到 Canvas 兜底版。

---

## 配置

`cordis.patch.yml`：

```yaml
- insert:
    - id: memo
      name: 'lv999-dsh-memo'
      config:
        # file: ''        # 留空 = 自动取 ~/.dsh/MEMO.md
        tokenChars: 3.2   # token 估算系数（中英混排经验值，只用于展示）
        # selfMemoDir: '' # 留空 = ~/.dsh/self-memo（Self-memo 跨工作区记录库目录）
```

---

## 自测

```powershell
node scripts/selftest-core.mjs        # 解析 / 检索 / 追加 / 分类 / 精简，41 项
node scripts/preview/screenshot.mjs   # 用无头 Edge 截图面板（离线，不连 DSH）
```

`scripts/preview/index.html` 加载的是**真实的 `lib/client.js`**，只是用假宿主和假 `/api` 响应，
所以它能当 UI 的离线回归测试用：
`#cats` 截分类面板、`#confirm` 截精简确认层、`#anim` 截按钮动画。

---

## 边界

- **只依赖 DSH 提供的 `tools`、`webServer`、`slots` 服务**，不 spawn 任何外部进程，不需要 Python / CLI / 本地服务
- `webServer` 缺失时工具照常可用，只是没有面板和动画
- 面板端点只放行本机请求（`127.0.0.1` / `localhost`）
- 精简版写在备忘录同目录：`MEMO.lite.md`
- `memo_append` 的备份进 `memo-backups/`；`memo_init` 的备份是同目录的 `MEMO.md.bak-<时间戳>`

---

## 来源与致谢

本插件基于 [wonderandyou/dsh-memo](https://github.com/wonderandyou/dsh-memo) v0.1.0 修改：

- 原作者：**wonderandyou**
- 当前维护：[**silverwolf2me**](https://github.com/silverwolf2me)
- 完整改动清单：[NOTICE.md](NOTICE.md) / [CHANGELOG.md](CHANGELOG.md)

---

## License

MIT —— 保留原作者版权声明，修改部分版权归 silverwolf2me。详见 [LICENSE](LICENSE)。
