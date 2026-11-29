import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, statSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

const tgz = process.argv[2] || 'local-folia-ai-bridge-1.6.1.tgz'
const dir = mkdtempSync(join(tmpdir(), 'tgz-'))

try {
  execFileSync('tar', ['-xzf', tgz, '-C', dir])
  const root = join(dir, 'package')

  const walk = (path, out) => {
    for (const name of readdirSync(path)) {
      const full = join(path, name)
      const st = statSync(full)
      if (st.isDirectory()) walk(full, out)
      else out.push({ path: relative(root, full).split('\\').join('/'), size: st.size })
    }
    return out
  }

  const files = walk(root, [])
  console.log(`解包文件数: ${files.length}`)
  for (const f of files) console.log(`  ${f.path} (${f.size}B)`)

  // 关键文件校验
  const need = [
    'package.json', 'index.js', 'client.js', 'stats.js', 'usage-store.js', 'sync-store.js',
    'cordis.patch.yml', 'icon.svg', 'locale/zh.json', 'locale/en.json',
    'docs/DETAIL.md', 'docs/DETAIL.zh.md', 'docs/preview.svg',
  ]
  const have = new Set(files.map((f) => f.path))
  const missing = need.filter((p) => !have.has(p))
  console.log(missing.length === 0 ? '\n关键文件齐全' : `\n缺少: ${missing.join(', ')}`)

  // meta.detail 指向的文件必须真实存在，否则 DSH 详情页会报 invalid
  const { readFileSync } = await import('node:fs')
  for (const lang of ['zh', 'en']) {
    const meta = JSON.parse(readFileSync(join(root, `locale/${lang}.json`), 'utf8')).meta
    const ok = !meta.detail || have.has(meta.detail)
    console.log(`locale/${lang}.json meta.detail=${meta.detail || '(无)'} → ${ok ? '存在' : '缺失！'}`)
  }
  process.exitCode = missing.length === 0 ? 0 : 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
