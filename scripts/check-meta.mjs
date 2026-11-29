// 模拟 DSH 读取插件元数据的过程，验证市场介绍栏会显示什么。
// 依据：dsh-plugin-detail 的 localeDetail / readPackageDocument 逻辑。
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const root = process.argv[2] || '.'
const langs = process.argv[3] ? process.argv[3].split(',') : ['zh-CN', 'zh', 'en']

/** DSH 的语言链：zh-CN → zh → en（取到第一个存在的 locale 文件）。 */
function languageChain(lang) {
  const parts = String(lang).split('-')
  const out = []
  for (let i = parts.length; i > 0; i -= 1) out.push(parts.slice(0, i).join('-'))
  if (!out.includes('en')) out.push('en')
  return out
}

function readLocale(lang) {
  for (const name of languageChain(lang)) {
    const path = join(root, 'locale', `${name}.json`)
    if (!existsSync(path)) continue
    const meta = JSON.parse(readFileSync(path, 'utf8')).meta
    return { name, meta }
  }
  return null
}

let failed = 0
const fail = (msg) => { console.log('  ✗ ' + msg); failed += 1 }
const pass = (msg) => console.log('  ✓ ' + msg)

for (const lang of langs) {
  console.log(`\n[语言 ${lang}]`)
  const found = readLocale(lang)
  if (!found) { fail('没有任何可用 locale'); continue }
  const { name, meta } = found

  // title
  if (typeof meta.title === 'string' && meta.title.trim()) pass(`标题: ${meta.title}（来自 ${name}.json）`)
  else fail('meta.title 缺失或为空')

  // description
  const desc = meta.description
  if (typeof desc === 'string' && desc.trim()) {
    pass(`介绍: ${desc.length} 字`)
    console.log('      开头: ' + desc.slice(0, 50) + '…')
    // 中文语言下不该出现纯英文介绍
    if (lang.startsWith('zh')) {
      const cjk = (desc.match(/[\u4e00-\u9fa5]/g) || []).length
      if (cjk / desc.length > 0.3) pass(`中文占比 ${Math.round((cjk / desc.length) * 100)}%（不是英文）`)
      else fail(`中文占比只有 ${Math.round((cjk / desc.length) * 100)}%，疑似英文介绍`)
    }
  } else fail('meta.description 缺失')

  // detail 文档：声明了就必须存在，否则 DSH 详情页报 invalid
  if (meta.detail !== undefined) {
    const detail = meta.detail
    const bad = []
    if (typeof detail !== 'string') bad.push('不是字符串')
    if (detail.includes('\\')) bad.push('用了反斜杠')
    if (detail.startsWith('/') || detail.split('/').includes('..')) bad.push('越出包根目录')
    if (!/\.(md|markdown)$/.test(detail)) bad.push('不是 .md 结尾')
    if (bad.length) fail(`meta.detail 不合规: ${bad.join('、')}`)
    else if (!existsSync(join(root, detail))) fail(`meta.detail 指向的 ${detail} 不存在（DSH 会报 invalid）`)
    else {
      const doc = readFileSync(join(root, detail), 'utf8')
      const images = [...doc.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)]
      pass(`详情文档 ${detail}（${doc.length}B）`)
      if (images.length === 1) {
        pass(`单图: ${images[0][2]}，替代文本 ${images[0][1].length} 字`)
        const imgPath = join(root, 'docs', images[0][2].replace(/^\.\//, ''))
        const altPath = join(root, images[0][2])
        if (!existsSync(imgPath) && !existsSync(altPath)) fail(`图 ${images[0][2]} 不存在`)
        else pass('图文件存在')
      } else if (images.length === 0) fail('详情文档没有图片')
      else fail(`详情文档有 ${images.length} 张图（规范只允许 0 或 1 张）`)
    }
  } else pass('未声明 meta.detail（回退 README）')
}

console.log(failed === 0 ? '\n元数据全部合规' : `\n${failed} 项不合规`)
process.exitCode = failed === 0 ? 0 : 1
