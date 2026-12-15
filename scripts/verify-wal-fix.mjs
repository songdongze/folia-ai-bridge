// 验证优化效果：打开库时 WAL 被截断。
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, copyFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openUsageStore } from '../usage-store.js'

const prod = 'C:/Users/songd/.dsh/folia-sync/usage-history.db'
const dir = mkdtempSync(join(tmpdir(), 'opt-verify-'))
const p = join(dir, 'u.db')
for (const s of ['', '-wal', '-shm']) {
  try { copyFileSync(prod + s, p + s) } catch { /* 忽略 */ }
}
const walSize = () => { try { return statSync(p + '-wal').size } catch { return 0 } }
console.log('优化前 WAL:', (walSize() / 1024).toFixed(0), 'KB')

const store = openUsageStore(p)
console.log('打开后 WAL:', (walSize() / 1024).toFixed(0), 'KB')

// 写满 500 条触发一次 trim+checkpoint
const before = walSize()
for (let i = 0; i < 500; i += 1) {
  store.record({ provider: 'p', model: 'm', input: 1, output: 1, ok: true, ms: 1 })
}
console.log('写 500 条后 WAL:', (walSize() / 1024).toFixed(0), 'KB（触发点前', (before / 1024).toFixed(0), 'KB）')
console.log('记录数:', store.totals('all').calls)
store.close()
console.log('关闭后 WAL:', (walSize() / 1024).toFixed(0), 'KB')
