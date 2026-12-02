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

/* 11. CRLF kept */
console.log('[11] line endings')
const crlfFile = makeCrlfCopy(fx.dir)
const crlfMemo = createMemo(crlfFile)
const c1 = crlfMemo.append('end', 'CRLF-KEEP-TEST')
const raw = fs.readFileSync(crlfFile, 'utf8')
check('crlf append ok', c1.ok === true)
check('crlf preserved', /\r\n/.test(raw))
check('no lone LF', !/[^\r]\n/.test(raw.slice(0, -1)))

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
