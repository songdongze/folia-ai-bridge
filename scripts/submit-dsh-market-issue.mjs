// 向 polang233/dsh-plugin-index（开放插件市场 dshopen.org）提交插件收录 issue。
// 加 --submit 才真正提交；否则只预览。
import { execFileSync } from 'node:child_process'

const gh = 'C:\\Program Files\\GitHub CLI\\gh.exe'
const repo = 'polang233/dsh-plugin-index'

// 探测表单是否声明了默认 label
let label = null
try {
  const tpl = execFileSync(gh, ['api', `repos/${repo}/contents/.github/ISSUE_TEMPLATE/plugin-add.yml`,
    '-H', 'Accept: application/vnd.github.raw+json'], { encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 })
  const m = /^labels:\s*(.+)$/m.exec(tpl)
  if (m) {
    const first = /["']([^"']+)["']/.exec(m[1])
    label = first ? first[1] : m[1].trim().split(/[,\]]/)[0].trim().replace(/^\[/, '')
  }
} catch { /* 拿不到就不加 label */ }

const title = '[plugin-add] Folia AI 桥接'

const body = `### 插件地址 / Plugin link

https://github.com/songdongze/folia-ai-bridge

### 简短说明 / Summary

把 DSH 里已配置好的模型暴露成 OpenAI 兼容接口（/v1/chat/completions），让 Folia 用「自定义兼容接口」直接生成 AI 歌词主题，不必另配 API 密钥；同时内置协议兼容的 Folia 外观同步服务，并提供本机持久化的用量统计（按模型对比、近 7 天趋势、明细表、CSV 导出）。装一个 DSH bundle 即可，设置页里所有要填到 Folia 的地址、模型名、密钥都能一键复制。

### 插件实际效果 / Plugin screenshots

设置页截图（左：AI 主题连接信息；右：用量统计与同步服务）：
https://raw.githubusercontent.com/songdongze/folia-ai-bridge/main/docs/screenshots/settings-sync.png

### 补充信息 / Additional details

- 许可证：MIT
- 类型：Host + Client bundle，package.json 已声明 \`dsh.bundle.patch\`
- 已在 DSH 桌面端实测：selfcheck 的 AI 接口与同步服务均通过，35+33+34 项离线自测全绿
- 隐私：不收集或上传用户数据；用量明细只存本机 SQLite，不保存提示词与回答内容
- 截图与发布包均不含任何真实密钥或个人路径`

if (!process.argv.includes('--submit')) {
  console.log('仅预览（加 --submit 才会真正提交）')
  console.log('目标仓库:', repo)
  console.log('默认标签:', label || '(无)')
  console.log('标题:', title)
  console.log('\n正文:\n' + body)
  process.exit(0)
}

const args = ['issue', 'create', '-R', repo, '-t', title, '-b', body]
if (label) args.push('-l', label)
const out = execFileSync(gh, args, { encoding: 'utf8' })
console.log('已提交:', out.trim())
