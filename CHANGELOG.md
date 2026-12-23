# Changelog

## 0.5.0 — 2026-12-24

### 变更（破坏性）
- **移除 Self-memo 专用记录库**：删除 `lib/self-memo-store.js`、`~/.dsh/self-memo/records.json` 与 host 工具 `selfmemo_save` / `selfmemo_search` / `selfmemo_list`（工具数回到 12 个，`selfMemoDir` 配置取消）；跨工作区检索统一用 `memo_search` 查全局 MEMO。
- **Self-memo 挂件改为「复盘 → 按归属自动写入 MEMO → 询问项目/任务信息记到哪里」**：跨工作区通用的经验写全局 MEMO §1 对应子节；只在本工作区有用的经验写当前工作区 MEMO 项目节（不污染其他工作区）；项目/任务信息默认记本工作区 MEMO，也可选记全局 MEMO §3 或不记。
- 旧的 `records.json` 不再读写（其他用户磁盘上的文件原样保留，可按需手动迁入 MEMO；本机 8 条已迁入对应工作区 MEMO）。

## 0.4.0 — 2026-12-21

### 新增
- **Self-memo 挂件**：会话输入框下方新增独立的霓虹小挂件按钮（横版、可点击）。点击后往当前会话注入一条复盘指令，让模型总结本次对话中的高价值经验（高概率坑、较严重的错误及修复），**自动把可复用经验写入 MEMO 的合适位置（全局 §1 对应子节 / 工作区 MEMO 项目节）**，再主动询问是否记住本次对话的项目/任务信息。
- **跨工作区记录库**：新增 host 工具 `selfmemo_save` / `selfmemo_search` / `selfmemo_list`，把用户同意记住的项目/任务信息存到 `~/.dsh/self-memo/records.json`（可用 `selfMemoDir` 配置）；以后在任何工作区提到相关项目/任务名即可 `selfmemo_search` 查回。

## 0.3.2 — 2026-12-13

### 修复
- 客户端模块注册 id 与包名不一致：`lib/client.js` 仍写 `id: 'dsh-memo'`，DSH 0.3.0-rc.1 的 `@deepseek-ai/dsh-client-modules` 按包名 `lv999-dsh-memo` 校验注册，加载后报 `loaded without registering "lv999-dsh-memo" via __ModuleLoader__.load`，右上角 memo 面板不渲染。改为 `id: 'lv999-dsh-memo'`。

## 0.3.1 — 2026-12-06

### 新增
- `package.json` 增加 `engines.dsh`（`>=0.2.0`），插件市场不再显示「未声明宿主要求」

## 0.3.0 — 2026-12-04

### 变更
- 包名改为 `lv999-dsh-memo`（`dsh-memo` 在 npm 上已被他人占用）
- 同步更新 `cordis.patch.yml` 的模块名、README 安装说明
- 新增 npm 安装渠道：`dsh plugin add lv999-dsh-memo`

## 0.2.3 — 2026-12-03

### 调整
- `memo_append` 的工具描述与 `memo_guide` 新增「自动记录阈值」：
  - 同时满足「以后还会再遇到」+「不记下次要花代价（排查 >10 分钟或造成数据/环境损坏）」才写
  - 明确排除：一次性琐事、代码/文档一眼能看出的、几分钟的小磕碰、常规发版流水账
- 用 10 个真实场景做盲测，明确项 7/7 判断正确；据此收窄了「项目状态变化」这一过宽类别

## 0.2.2 — 2026-12-03

### 文档
- README 安装章节补充「先确认本机 profile 名」的提示：`desktop` 只是常见默认值，装之前先看 `~/.dsh/profiles` 下的实际目录名

## 0.2.1 — 2026-12-03

### 新增
- `memo_init`：首次安装时按 `templates/MEMO.example.md` 创建备忘录骨架；已存在则拒绝覆盖，`force=true` 时先备份再重建

### 改进
- 备忘录文件不存在时，工具返回可操作提示（指向 `memo_init` 与模板），不再是原始的 `ENOENT`

## 0.2.0 — 2026-12-03

### 新增
- `memo_guide`：内置《备忘录使用规范》
- 多词搜索（空格分词，节级 AND）
- 多节命中分布、父节去重、正文样本行
- `memo_outline` 的 `q` 标题过滤

### 修复
- CRLF 备忘录追加后每行少 1 字符、校验失败回滚
- 父节被直接追加导致结构错乱
- 安装脚本写死 `dsh-qwen-paint` 锚点

### 变更
- 移除项目别名表，改按节号/标题匹配
- `memo_quick` 改按标题关键词查找
- 自测改为自包含 fixture
- 移除本机路径、IP、项目名等痕迹
- 合并上游 client 明暗主题改动

## 0.1.0 — 2026-10-25
- 上游 wonderandyou/dsh-memo 初始版本
