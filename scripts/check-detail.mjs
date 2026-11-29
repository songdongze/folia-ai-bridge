import { readFileSync } from 'node:fs'

const s = readFileSync('docs/preview.svg', 'utf8')
const checks = [
  ['width=640', s.includes('width="640"')],
  ['height=300', s.includes('height="300"')],
  ['viewBox', s.includes('viewBox="0 0 640 300"')],
  ['无 <text>', !/<text/i.test(s)],
  ['无 foreignObject', !/foreignObject/i.test(s)],
  ['无 script', !/<script/i.test(s)],
  ['无事件处理器', !/\son\w+\s*=/i.test(s)],
  // xmlns 是命名空间声明，不是外部资源加载，先剔除再判断
  ['无外部引用', !/https?:\/\//i.test(s.replace(/xmlns(:\w+)?="[^"]*"/g, ''))],
  ['无 style 标签', !/<style/i.test(s)],
]
let bad = 0
for (const [label, pass] of checks) {
  console.log((pass ? '  ✓ ' : '  ✗ ') + label)
  if (!pass) bad += 1
}
console.log(bad === 0 ? '\n预览图符合规范' : `\n${bad} 项不符合`)
process.exitCode = bad === 0 ? 0 : 1
