// 检查所有会调用 apply() 的脚本是否已隔离真实数据库。
// 教训：selftest/bench 曾把 610 条假数据写进用户真实用量历史。
import { readFileSync, readdirSync } from 'node:fs'

const candidates = readdirSync('.').filter((f) => f.endsWith('.mjs'))

let failed = 0
for (const file of candidates) {
  const src = readFileSync(file, 'utf8')
  // 只关心真正加载 index.js 并调用 apply 的脚本
  if (!/from '\.\/index\.js'|import\('\.\/index\.js'\)/.test(src)) continue
  if (!/\bapply\(/.test(src)) continue

  const isolated = /process\.env\.DSH_HOME\s*=/.test(src)
  const persistedOff = /historyEnabled:\s*false/.test(src)
  // 静态 import index.js 会在设置 DSH_HOME 之前就执行模块顶层，隔离无效
  const dynamicImport = /await import\('\.\/index\.js'\)/.test(src)

  const problems = []
  if (!isolated) problems.push('未设置 DSH_HOME 到临时目录')
  if (!persistedOff) problems.push('未传 historyEnabled:false')
  if (isolated && !dynamicImport) problems.push('用了静态 import，DSH_HOME 会晚于模块加载')

  if (problems.length === 0) {
    console.log(`  ✓ ${file}`)
  } else {
    console.log(`  ✗ ${file} — ${problems.join('；')}`)
    failed += 1
  }
}

console.log(failed === 0 ? '\n所有测试脚本已隔离，不会污染真实用量历史' : `\n${failed} 个脚本会污染真实数据`)
process.exitCode = failed === 0 ? 0 : 1
