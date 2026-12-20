/**
 * Self-memo 记录库：跨工作区检索的项目 / 任务记录。
 *
 * 存放在 ~/.dsh/self-memo/records.json（可用配置 selfMemoDir 改）。
 * 这个目录相对全局，所以在任何工作区都能被 selfmemo_search 查到，
 * 这正是「下次在别的工作区提及时能快速检索到记录」的落点。
 */
import fs from 'node:fs'
import path from 'node:path'

const MAX_RECORDS = 500
const KINDS = new Set(['project', 'task', 'other'])

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function cleanList(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const out = []
  for (const item of value) {
    let text = cleanText(item)
    if (text === '') continue
    if (text.length > 200) text = text.slice(0, 200)
    const key = text.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(text)
  }
  return out.slice(0, 40)
}

function excerpt(text, max = 220) {
  const flat = String(text ?? '').replace(/\s+/gu, ' ').trim()
  if (flat.length <= max) return flat
  return flat.slice(0, max - 1) + '…'
}

export function createSelfMemoStore(dir) {
  const file = path.join(dir, 'records.json')

  function load() {
    let raw
    try {
      raw = fs.readFileSync(file, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return []
      throw error
    }
    if (raw.trim() === '') return []
    let data
    try {
      data = JSON.parse(raw)
    } catch {
      // 坏文件不静默覆盖：下次写入前先备份一份
      return []
    }
    if (Array.isArray(data)) return data.filter((r) => r && typeof r === 'object')
    return Array.isArray(data?.records) ? data.records.filter((r) => r && typeof r === 'object') : []
  }

  function persist(records) {
    fs.mkdirSync(dir, { recursive: true })
    const tmp = file + '.tmp-' + process.pid + '-' + Date.now()
    const body = JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), records }, null, 2) + '\n'
    fs.writeFileSync(tmp, body, 'utf8')
    fs.renameSync(tmp, file)
  }

  function save(args) {
    const title = cleanText(args?.title).slice(0, 160)
    if (title === '') return { ok: false, hits: 0, text: 'selfmemo_save 失败：title 不能为空。' }
    const summary = cleanText(args?.summary).slice(0, 2000)
    if (summary === '') return { ok: false, hits: 0, text: 'selfmemo_save 失败：summary 不能为空（一两句话概括目标与结论）。' }
    const kind = KINDS.has(args?.kind) ? args.kind : 'task'
    const now = new Date().toISOString()

    let records = load()
    let backup = ''
    try {
      // 文件存在但解析失败时，先留一份备份，避免把旧记录直接覆盖掉
      if (fs.existsSync(file)) {
        const raw = fs.readFileSync(file, 'utf8')
        if (raw.trim() !== '') {
          try { JSON.parse(raw) } catch {
            backup = file + '.bak-' + now.replace(/[:.]/gu, '-')
            fs.copyFileSync(file, backup)
          }
        }
      }
    } catch {
      /* 备份失败不阻止保存 */
    }

    const fields = {
      summary,
      details: cleanText(args?.details).slice(0, 20000),
      pitfalls: cleanText(args?.pitfalls).slice(0, 20000),
      tags: cleanList(args?.tags),
      paths: cleanList(args?.paths),
      workspace: cleanText(args?.workspace).slice(0, 500),
      sessionId: cleanText(args?.sessionId).slice(0, 200),
      updatedAt: now,
    }

    let record
    let updated = false
    const existing = records.find((r) =>
      r.kind === kind && String(r.title ?? '').trim().toLowerCase() === title.toLowerCase())
    if (existing !== undefined) {
      record = { ...existing, ...fields, title, kind }
      // 未传的可选字段保留旧值（details 等传空串视为清空，由调用方决定）
      updated = true
    } else {
      record = { id: 'sm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), title, kind, createdAt: now, ...fields }
      records.push(record)
    }

    if (records.length > MAX_RECORDS) records = records.slice(records.length - MAX_RECORDS)
    persist(records)
    const kindLabel = kind === 'project' ? '项目' : kind === 'task' ? '任务' : '其他'
    return {
      ok: true,
      hits: 1,
      text: (updated ? '已更新' : '已保存') + ' Self-memo 记录「' + title + '」（' + kindLabel + '，id=' + record.id + '，库内共 ' + records.length + ' 条）'
        + (backup === '' ? '' : '；旧文件解析失败，已备份到 ' + backup)
        + '。以后在任何工作区都可用 selfmemo_search 查到这条记录。',
    }
  }

  function termsOf(query) {
    return String(query ?? '').toLowerCase().split(/\s+/u).map((t) => t.trim()).filter((t) => t !== '')
  }

  function haystack(record) {
    return [
      record.title,
      record.kind === 'project' ? '项目 project' : record.kind === 'task' ? '任务 task' : '其他 other',
      record.summary,
      record.details,
      record.pitfalls,
      ...(Array.isArray(record.tags) ? record.tags : []),
      ...(Array.isArray(record.paths) ? record.paths : []),
      record.workspace,
    ].map((v) => String(v ?? '').toLowerCase()).join('\n')
  }

  function scoreOf(record, terms) {
    const title = String(record.title ?? '').toLowerCase()
    const tags = (Array.isArray(record.tags) ? record.tags : []).map((t) => String(t).toLowerCase())
    const body = haystack(record)
    let score = 0
    for (const term of terms) {
      if (!body.includes(term)) return -1
      if (title === term) score += 12
      else if (title.includes(term)) score += 8
      if (tags.some((t) => t === term)) score += 5
      else if (tags.some((t) => t.includes(term))) score += 3
      score += 1
    }
    return score
  }

  function format(record) {
    const kindLabel = record.kind === 'project' ? '项目' : record.kind === 'task' ? '任务' : '其他'
    const lines = []
    lines.push('[' + kindLabel + '] ' + record.title + '  (' + (record.id ?? '?') + ' · 更新 ' + (record.updatedAt ?? '?') + ')')
    lines.push('  摘要：' + excerpt(record.summary, 300))
    if (record.details) lines.push('  细节：' + excerpt(record.details, 420))
    if (record.pitfalls) lines.push('  坑/经验：' + excerpt(record.pitfalls, 360))
    if (Array.isArray(record.tags) && record.tags.length > 0) lines.push('  标签：' + record.tags.join('、'))
    if (Array.isArray(record.paths) && record.paths.length > 0) lines.push('  路径：' + record.paths.join('、'))
    if (record.workspace) lines.push('  来源工作区：' + record.workspace)
    return lines.join('\n')
  }

  function search(query, limit = 5) {
    const terms = termsOf(query)
    if (terms.length === 0) {
      return { ok: false, hits: 0, text: 'selfmemo_search 失败：query 不能为空（可先用 selfmemo_list 看全部记录）。' }
    }
    const max = Number.isFinite(limit) ? Math.min(20, Math.max(1, Math.trunc(limit))) : 5
    const records = load()
    const matched = []
    for (const record of records) {
      const score = scoreOf(record, terms)
      if (score >= 0) matched.push({ record, score })
    }
    matched.sort((a, b) => (b.score - a.score) || String(b.record.updatedAt ?? '').localeCompare(String(a.record.updatedAt ?? '')))
    const top = matched.slice(0, max)
    if (top.length === 0) {
      return {
        ok: true,
        hits: 0,
        text: 'Self-memo 记录库（' + file + '）里没有匹配「' + terms.join(' ') + '」的记录（共 ' + records.length + ' 条）。'
          + '可以换关键词，或先不管它。',
      }
    }
    return {
      ok: true,
      hits: matched.length,
      text: 'Self-memo 命中 ' + matched.length + ' 条（显示前 ' + top.length + ' 条，库内共 ' + records.length + ' 条）：\n\n'
        + top.map((m) => format(m.record)).join('\n\n'),
    }
  }

  function list(limit = 20) {
    const max = Number.isFinite(limit) ? Math.min(100, Math.max(1, Math.trunc(limit))) : 20
    const records = load().slice().sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
    if (records.length === 0) return { ok: true, hits: 0, text: 'Self-memo 记录库（' + file + '）还是空的。' }
    return {
      ok: true,
      hits: records.length,
      text: 'Self-memo 记录库共 ' + records.length + ' 条（显示前 ' + Math.min(max, records.length) + ' 条）：\n\n'
        + records.slice(0, max).map((r) => format(r)).join('\n\n'),
    }
  }

  return { file, dir, save, search, list, load }
}
