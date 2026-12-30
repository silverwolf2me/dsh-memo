/**
 * dsh-memo · core 自测（自包含，不读任何人的真实 MEMO）
 * ============================================================================
 * 用法： node scripts/selftest-core.mjs
 * 覆盖：索引、目录、按节取、搜索、项目、速查、状态、套路、追加、规范、行尾保持。
 * ============================================================================
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { makeFixture, makeCrlfCopy, cleanupFixture } from './test-fixture.mjs'
import { createMemo } from '../lib/memo-core.js'

let pass = 0
let fail = 0

function check(name, ok, detail) {
  if (ok) { pass += 1; console.log('  PASS  ' + name + (detail ? '  — ' + detail : '')) }
  else { fail += 1; console.log('  FAIL  ' + name + (detail ? '  — ' + detail : '')) }
}

function has(text, needle) {
  return typeof text === 'string' && text.includes(needle)
}

const fx = makeFixture()
const memo = createMemo(fx.file)
console.log('fixture = ' + fx.file)
console.log('')

/* 1. index */
console.log('[1] index')
const info = memo.info()
console.log('    chars=' + info.chars + ' sections=' + info.sections + ' projects=' + info.projects)
check('parsed', info.chars > 300, info.chars + ' chars')
check('sections >= 10', info.sections >= 10, String(info.sections))
check('projects = 2', info.projects === 2, String(info.projects))
check('playbooks = 2', info.playbooks === 2, String(info.playbooks))

/* 2. outline */
console.log('[2] outline')
const outline = memo.outline({ depth: 2 })
check('contains §0.2', has(outline.text, '§0.2'), outline.chars + ' chars')
check('contains §3.1', has(outline.text, '§3.1'))
check('outline cheap', outline.chars < 8000, String(outline.chars))

/* 3. section */
console.log('[3] section')
const ports = memo.section('0.2')
check('0.2 ok', ports.ok === true)
check('0.2 has 18080', has(ports.text, '18080'))
check('missing section -> ok:false', memo.section('nope').ok === false)

/* 4. search */
console.log('[4] search')
const s1 = memo.search('18080')
check('search 18080 hits', s1.hits > 0, s1.hits + ' hits')
const s2 = memo.search('port|端口')
check('regex search', s2.hits >= 1, s2.hits + ' hits')
const s3 = memo.search('zzz_no_such_thing')
check('no match -> 0 hits', s3.hits === 0)
const s4 = memo.search('示例 18080')
check('multi-term section search', s4.mode === 'sections' && s4.hits >= 1, 'mode=' + s4.mode + ' hits=' + s4.hits)
const s5 = memo.search('端口 18080')
check('multi-term same-line still works', s5.hits >= 1, 'mode=' + s5.mode + ' hits=' + s5.hits)

/* 5. project */
console.log('[5] project')
check('project 3.1', memo.project('3.1').section === '3.1')
check('project by title', memo.project('示例').section === '3.1')
check('unknown project -> ok:false', memo.project('zzz_not_a_project').ok === false)

/* 6. quick */
console.log('[6] quick')
for (const topic of ['machine', 'ports', 'interpreters', 'dirs', 'commands']) {
  check('quick ' + topic, memo.quick(topic).ok === true)
}
check('quick unknown -> ok:false', memo.quick('nope').ok === false)

/* 7. status */
console.log('[7] status')
check('status ok', memo.status().ok === true)

/* 8. playbook */
console.log('[8] playbook')
const pb = memo.playbook('download')
check('playbook download', pb.ok === true)
check('playbook content', has(pb.text, 'Download + verify'))
check('playbook unknown -> ok:false', memo.playbook('zzz').ok === false)

/* 9. guide */
console.log('[9] guide')
const g = memo.guide()
check('guide ok', g.ok === true, g.chars + ' chars')
check('guide has zones and workspaces', has(g.text, '大分类') && has(g.text, '多工作区'))

/* 10. append */
console.log('[10] append')
const before = memo.info()
const a1 = memo.append('end', '## 99 尾巴\n\nhello from selftest')
check('append end ok', a1.ok === true, a1.text)
check('append grew', memo.info().chars > before.chars)
check('content present', has(fs.readFileSync(fx.file, 'utf8'), 'hello from selftest'))
const a2 = memo.append('6', 'selftest-note-in-section-6')
check('append to §6 ok', a2.ok === true, a2.text)
const text2 = fs.readFileSync(fx.file, 'utf8')
check('inserted before §7', text2.indexOf('selftest-note-in-section-6') < text2.indexOf('## 7 专题'))
check('only one copy', (text2.split('selftest-note-in-section-6').length - 1) === 1)
const a3 = memo.append('3', 'should be rejected')
check('parent section rejected', a3.ok === false, (a3.text || '').slice(0, 40))
check('bad section rejected', memo.append('nope', 'x').ok === false)
const textAfterA2 = fs.readFileSync(fx.file, 'utf8')
check('default source marker present', textAfterA2.includes('> 来源：未标注 · '))
check('new section keeps source marker inside heading', textAfterA2.includes('## 99 尾巴\n> 来源：未标注 · '))

/* 10b. write quality gates + source marking */
console.log('[10b] write gates + source')
const fileBefore = fs.readFileSync(fx.file, 'utf8')
const dupExact = memo.append('6', 'selftest-note-in-section-6')
check('exact duplicate rejected', dupExact.ok === false && has(dupExact.text, '疑似重复'), (dupExact.text || '').slice(0, 60))
check('duplicate rejection leaves file untouched', fs.readFileSync(fx.file, 'utf8') === fileBefore)
const dupAcross = memo.append('0.1', 'selftest-note-in-section-6')
check('duplicate found across sections', dupAcross.ok === false && has(dupAcross.text, '§6'), (dupAcross.text || '').slice(0, 60))
const dupNear = memo.append('1.1', '踩坑：demo 下载超时，换镜像重试')
check('near duplicate rejected', dupNear.ok === false && has(dupNear.text, '相似度'), (dupNear.text || '').slice(0, 60))
const forced = memo.append('6', 'selftest-note-in-section-6', { allowDuplicate: true, source: 'user' })
check('allowDuplicate lets confirmed repeat through', forced.ok === true, (forced.text || '').slice(0, 60))
check('source marker written as user', fs.readFileSync(fx.file, 'utf8').includes('> 来源：用户明确表达 · '))
check('repeat now has two copies', fs.readFileSync(fx.file, 'utf8').split('selftest-note-in-section-6').length - 1 === 2)
const badSource = memo.append('6', 'bad-source-unique-note', { source: 'nope' })
check('unknown source rejected', badSource.ok === false && has(badSource.text, 'source'))

const secretCases = [
  ['OpenAI key', '导出变量 OPENAI_API_KEY=sk-proj-ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'],
  ['private key', '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA...\n-----END RSA PRIVATE KEY-----'],
  ['GitHub token', '仓库令牌 ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghij'],
  ['Chinese password', '数据库密码：Abc12345'],
  ['URL credential', '连接串 https://user:Passw0rd@example.com/path'],
  ['Bearer token', 'Authorization: Bearer abcdefghijklmnopqrstuvwxyz0123456789'],
]
for (const [label, secretText] of secretCases) {
  const r = memo.append('1.1', secretText)
  check('secret blocked: ' + label, r.ok === false && has(r.text, '敏感'), (r.text || '').slice(0, 50))
}
check('secret rejection never writes plaintext', !fs.readFileSync(fx.file, 'utf8').includes('Abc12345'))
const prose = memo.append('7', '密码学笔记：哈希算法不是加密，也不是口令。')
check('plain prose mentioning 密码/口令 not blocked', prose.ok === true, (prose.text || '').slice(0, 60))

const struct1 = memo.append('6', '## 1 环境与坑\n\n正文内容')
check('same-level heading inside section rejected', struct1.ok === false && has(struct1.text, '节结构'))
const struct2 = memo.append('end', '## 1 环境与坑\n\n正文内容')
check('duplicate section number rejected', struct2.ok === false && has(struct2.text, '重复节号'))
const struct3 = memo.append('end', '### 8.8 只有标题')
check('heading-only content rejected', struct3.ok === false && has(struct3.text, '没有正文'))

const tagged = memo.append('0.1', 'selftest-user-source-unique-note', { source: 'user' })
check('user-sourced note written', tagged.ok === true)
check('stored with user source marker', fs.readFileSync(fx.file, 'utf8').includes('> 来源：用户明确表达 · '))
const tagSearch = memo.search('selftest-user-source-unique-note')
check('search carries source label', has(tagSearch.text, '[来源：用户明确表达]'), (tagSearch.text || '').slice(0, 80))
check('guide documents source & gates', has(memo.guide().text, 'source') && has(memo.guide().text, 'allowDuplicate=true'))

/* 10c. stable block ids + update / delete */
console.log('[10c] block ids + update/delete')
const idOf = (r) => { const m = /id: (m-[0-9a-f]{8})/.exec(String(r && r.text)) ; return m ? m[1] : '' }
const u0 = memo.append('0.1', '记忆块更新测试：本机端口 18080 用于 demo 服务，修改前务必先备份。', { source: 'model' })
const uid = idOf(u0)
check('append returns block id', u0.ok === true && /^m-[0-9a-f]{8}$/.test(uid), uid || (u0.text || '').slice(0, 60))
check('block id stored on marker line', has(fs.readFileSync(fx.file, 'utf8'), '> 来源：模型推断 · ') && has(fs.readFileSync(fx.file, 'utf8'), '· id: ' + uid))
check('memo.blocks lists id', memo.blocks().some((b) => b.id === uid))
const u0tip = memo.search('记忆块更新测试')
check('search shows block id', has(u0tip.text, '[id: ' + uid + ']'), (u0tip.text || '').slice(0, 80))
const backupsBeforeEdit = fs.readdirSync(path.join(fx.dir, 'memo-backups')).length

const u1 = memo.updateBlock(uid, '记忆块更新测试：本机端口 18080 用于 demo 服务，修改前务必先备份并校验。')
check('update by id ok', u1.ok === true, (u1.text || '').slice(0, 70))
const afterU1 = fs.readFileSync(fx.file, 'utf8')
check('updated body present', has(afterU1, '备份并校验'))
check('old body gone', !has(afterU1, '修改前务必先备份。'))
check('update keeps id', memo.blocks().some((b) => b.id === uid) && has(afterU1, '· id: ' + uid))
check('update keeps source', has(afterU1, '> 来源：模型推断 · '))
check('update creates no backup file', fs.readdirSync(path.join(fx.dir, 'memo-backups')).length === backupsBeforeEdit)
check('update result mentions no backup', !u1.text.includes('备份'))
const u2 = memo.updateBlock(uid, '记忆块更新测试：本机端口 18080 用于 demo 服务，修改前务必先备份并校验。')
check('noop update rejected', u2.ok === false && has(u2.text, '无需更新'))
const u3 = memo.updateBlock(uid, 'OPENAI_API_KEY=sk-proj-ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')
check('update blocks secret', u3.ok === false && has(u3.text, '敏感'))
const u4 = memo.updateBlock(uid, '踩坑：demo 下载超时，换镜像重试')
check('update blocks duplicate with other blocks', u4.ok === false && has(u4.text, '重复'), (u4.text || '').slice(0, 60))
const u5 = memo.updateBlock(uid, '记忆块更新测试：端口 18080 已改由 update 管理，来源改为用户确认。', { source: 'user' })
check('update can change source', u5.ok === true && has(fs.readFileSync(fx.file, 'utf8'), '> 来源：用户明确表达 · '))
const u5tip = memo.search('已改由 update 管理')
check('updated search shows new source + id', has(u5tip.text, '[来源：用户明确表达]') && has(u5tip.text, '[id: ' + uid + ']'))
const uMissing = memo.updateBlock('m-00000000', 'some new content')
check('update missing id rejected', uMissing.ok === false && has(uMissing.text, '找不到块 id'))
const uBad = memo.updateBlock('not-a-block-id', 'some new content')
check('update malformed id rejected', uBad.ok === false && has(uBad.text, '格式不对'))

const d1 = memo.deleteBlock(uid)
check('delete by id ok', d1.ok === true, (d1.text || '').slice(0, 70))
const afterD1 = fs.readFileSync(fx.file, 'utf8')
check('deleted marker + body gone', !has(afterD1, '· id: ' + uid) && !has(afterD1, '已改由 update 管理'))
check('delete creates no backup file', fs.readdirSync(path.join(fx.dir, 'memo-backups')).length === backupsBeforeEdit)
check('delete result mentions no backup', !d1.text.includes('备份'))
const d2 = memo.deleteBlock(uid)
check('delete missing id rejected', d2.ok === false && has(d2.text, '找不到块 id'))

/* 11. CRLF kept */
console.log('[11] line endings')
const crlfFile = makeCrlfCopy(fx.dir)
const crlfMemo = createMemo(crlfFile)
const c1 = crlfMemo.append('end', 'CRLF-KEEP-TEST')
const raw = fs.readFileSync(crlfFile, 'utf8')
check('crlf append ok', c1.ok === true)
check('crlf preserved', /\r\n/.test(raw))
check('no lone LF', !/[^\r]\n/.test(raw.slice(0, -1)))
const cid = idOf(c1)
const cu = crlfMemo.updateBlock(cid, 'CRLF-UPDATED-TEST')
const rawU = fs.readFileSync(crlfFile, 'utf8')
check('crlf update ok', cu.ok === true, (cu.text || '').slice(0, 60))
check('crlf preserved after update', /\r\n/.test(rawU) && !/[^\r]\n/.test(rawU.slice(0, -1)))
const cd = crlfMemo.deleteBlock(cid)
const rawD = fs.readFileSync(crlfFile, 'utf8')
check('crlf delete ok', cd.ok === true, (cd.text || '').slice(0, 60))
check('crlf preserved after delete', /\r\n/.test(rawD) && !/[^\r]\n/.test(rawD.slice(0, -1)))

/* 12. missing file + init */
console.log('[12] missing file + init')
const ghostDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dshmemo-init-'))
const ghostFile = path.join(ghostDir, 'MEMO.md')
const ghost = createMemo(ghostFile)
let ghostErr = null
try { ghost.outline({ depth: 2 }) } catch (e) { ghostErr = e }
check('missing file throws MEMO_MISSING', ghostErr !== null && ghostErr.code === 'MEMO_MISSING', String(ghostErr && ghostErr.code))
const template = fs.readFileSync(new URL('../templates/MEMO.example.md', import.meta.url), 'utf8')
const init1 = ghost.init(template)
check('init creates file', init1.ok === true && fs.existsSync(ghostFile), String(init1.text).slice(0, 50))
check('init result parses', ghost.info().sections >= 4, String(ghost.info().sections))
const init2 = ghost.init(template)
check('init refuses overwrite', init2.ok === false, String(init2.text).slice(0, 40))
const init3 = ghost.init(template, { force: true })
check('init force works', init3.ok === true)
check('force leaves backup', fs.readdirSync(ghostDir).some((f) => f.includes('.bak-')))
fs.rmSync(ghostDir, { recursive: true, force: true })

cleanupFixture(fx.dir)

console.log('')
console.log('==============================================')
console.log('PASS ' + pass + ' / FAIL ' + fail)
console.log('==============================================')
if (fail > 0) process.exit(1)
