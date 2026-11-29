// 清理测试写入的假数据（模型名 'm'，来自 bench/自测），保留真实请求记录。
import { DatabaseSync } from 'node:sqlite'

const path = process.argv[2] || 'C:/Users/songd/.dsh/folia-sync/usage-history.db'
const db = new DatabaseSync(path)

const before = db.prepare('SELECT COUNT(*) AS n FROM usage_records').get().n
const fake = db.prepare("SELECT COUNT(*) AS n FROM usage_records WHERE model = 'm'").get().n
console.log(`清理前 ${before} 条，其中测试假数据(model='m') ${fake} 条`)

if (process.argv.includes('--apply')) {
  db.prepare("DELETE FROM usage_records WHERE model = 'm'").run()
  db.exec('VACUUM')
  const after = db.prepare('SELECT COUNT(*) AS n FROM usage_records').get().n
  console.log(`已删除，剩余 ${after} 条`)
} else {
  console.log('（未加 --apply，仅预览）')
}

db.close()
