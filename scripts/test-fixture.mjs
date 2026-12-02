/**
 * dsh-memo · 自测用的临时备忘录
 * ============================================================================
 * 自包含：不读用户真实的 ~/.dsh/MEMO.md，避免本机内容泄漏进测试断言。
 * 结构覆盖全部约定：§0 速查、§1 坑、§3 项目、§5 套路、§6 状态、§7 专题。
 * ============================================================================
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const BODY = [
  '# MEMO（测试用）',
  '',
  '> 编号规则：§0 速查 / §1 环境与坑 / §3 项目 / §5 套路 / §6 状态。',
  '',
  '## 0 速查',
  '',
  '### 0.1 机器',
  '- CPU 8 core / RAM 16 GB',
  '',
  '### 0.2 端口',
  '| Service | Port | Notes |',
  '|---|---|---|',
  '| demo service | **18080** | 测试用 |',
  '| admin | 18081 | 测试用 |',
  '',
  '### 0.3 解释器与路径',
  '- node: v22 test runtime',
  '',
  '### 0.4 目录',
  '- work: ./work',
  '',
  '### 0.5 常用命令',
  '- build: npm run build',
  '- test: node scripts/selftest-core.mjs',
  '',
  '## 1 环境与坑',
  '',
  '### 1.1 网络',
  '- 坑：demo 下载超时 -> 换镜像重试',
  '',
  '## 3 项目',
  '',
  '### 3.1 示例项目',
  '- 状态：进行中',
  '- 关键点：监听 **18080**',
  '',
  '### 3.2 第二个项目',
  '- 状态：待办',
  '',
  '## 5 套路',
  '',
  '**P1 Download + verify**',
  '1. 下载',
  '2. 校验 sha256',
  '',
  '**P2 Package audit** — 检查依赖清单',
  '',
  '## 6 当前状态',
  '| 项目 | 状态 | 备注 |',
  '|---|---|---|',
  '| 示例项目 | 进行中 | 只差收尾 |',
  '',
  '## 7 专题',
  '- 不属于上面分类的自由内容',
  '',
].join('\n')

/** 建一份临时备忘录，返回 { dir, file }；用完调用 cleanupFixture。 */
export function makeFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dshmemo-selftest-'))
  const file = path.join(dir, 'MEMO.md')
  fs.writeFileSync(file, BODY, 'utf8')
  return { dir, file, body: BODY }
}

/** 再建一份 CRLF 行尾的副本（测行尾保持）。 */
export function makeCrlfCopy(dir) {
  const file = path.join(dir, 'MEMO-crlf.md')
  fs.writeFileSync(file, BODY.replace(/\n/g, '\r\n'), 'utf8')
  return file
}

export function cleanupFixture(dir) {
  try { fs.rmSync(dir, { recursive: true, force: true }) } catch { /* ignore */ }
}
