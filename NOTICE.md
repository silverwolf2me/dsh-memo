# NOTICE

本插件基于 [wonderandyou/dsh-memo](https://github.com/wonderandyou/dsh-memo) v0.1.0 修改。

- 原作者：wonderandyou
- 当前维护：silverwolf2me
- 仓库：https://github.com/silverwolf2me/dsh-memo

## 相对上游的主要改动

### 检索
- 搜索支持「多个词用空格分开 = AND」：先按整节匹配（每个词都出现在该节），再退到同一行
- 多节命中时输出各节分布（§a(n) · §b(n)），便于定位
- 多词结果跳过父节，避免子节内容重复
- 命中样本优先取正文行（跳过标题行）
- `memo_outline` 新增 `q` 参数，按标题过滤
- 新增 `memo_guide` 工具，返回《备忘录使用规范》

### 写入健壮性
- 追加时保持原文件行尾（CRLF 文件不再被强制转成 LF）
- 拒绝把内容追加到「下面还有子节」的父节

### 通用化
- 移除上游内置的项目别名表（原为作者私人项目映射），改为按节号 + 标题匹配
- `memo_quick` 改为按标题关键词在速查区查找，不再固定绑定子节编号
- 自测改为自包含 fixture，不再依赖某一份真实的 MEMO.md

### 安装
- 安装脚本不再依赖特定插件的 pnpm-lock 条目作为锚点

### 客户端
- 合并上游 2026-11-15 的改动：按钮跟随宿主明暗主题、复用共享按钮槽

## 未改动的部分
- 书架动画资源 `assets/memo-shelf.webm`
- 面板与宿主端点的整体结构
