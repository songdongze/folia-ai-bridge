// 边界与健壮性检查：验证异常输入不会打崩插件或产生脏数据。
const base = 'http://127.0.0.1:12695'
const results = []
const check = (label, pass, extra = '') => results.push({ label, pass, extra })

const get = async (path) => {
  const res = await fetch(base + path)
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* 非 JSON */ }
  return { status: res.status, json, text }
}

// 1. 非法 range 应回落到默认值而不是报错
{
  const r = await get('/folia-ai/history?range=../../etc/passwd')
  check('非法 range 不报错且回落', r.status === 200 && r.json && r.json.range === '7d', `status=${r.status} range=${r.json?.range}`)
}

// 2. 超长 limit 应被截断
{
  const r = await get('/folia-ai/history/page?range=all&limit=99999')
  check('超大 limit 被限制', r.status === 200 && Array.isArray(r.json?.records) && r.json.records.length <= 500, `records=${r.json?.records?.length}`)
}

// 3. 负 offset 不应报错
{
  const r = await get('/folia-ai/history/page?range=7d&limit=5&offset=-10')
  check('负 offset 不报错', r.status === 200 && Array.isArray(r.json?.records), `status=${r.status}`)
}

// 4. 非数字 limit
{
  const r = await get('/folia-ai/history/page?range=7d&limit=abc')
  check('非数字 limit 不报错', r.status === 200, `status=${r.status}`)
}

// 5. CSV 导出的 Content-Disposition 文件名合法
{
  const res = await fetch(base + '/folia-ai/history/export?range=7d', { headers: { origin: base } })
  const cd = res.headers.get('content-disposition') || ''
  check('CSV 文件名含 range', res.status === 200 && cd.includes('7d'), cd)
  // 用原始字节判断：res.text() 会按 UTF-8 解码并吃掉 BOM
  const buf = Buffer.from(await res.arrayBuffer())
  check('CSV 带 BOM', buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF,
    [...buf.slice(0, 3)].map((b) => '0x' + b.toString(16)).join(' '))
}

// 6. 非法 range 的导出也应可用
{
  const res = await fetch(base + '/folia-ai/history/export?range=bogus', { headers: { origin: base } })
  check('非法 range 导出回落', res.status === 200, `status=${res.status}`)
}

// 7. 跨站 POST 一律拒绝
for (const path of ['/folia-ai/history/clear', '/folia-ai/stats/reset']) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
    body: '{}',
  })
  check(`跨站拒绝 ${path}`, res.status === 403, `status=${res.status}`)
}

// 8. GET 调 POST 接口应 405
{
  const res = await fetch(base + '/folia-ai/history/clear')
  check('GET 清空接口 405', res.status === 405, `status=${res.status}`)
}

// 9. 模型列表可用
{
  const r = await get('/v1/models')
  check('模型列表可用', r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length > 0, `models=${r.json?.data?.length}`)
}

// 10. 非法 JSON body 应 400 而非崩溃
{
  const res = await fetch(base + '/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{not json',
  })
  check('非法 JSON 返回 400', res.status === 400, `status=${res.status}`)
}

// 11. 空 messages 应 400
{
  const res = await fetch(base + '/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages: [] }),
  })
  check('空 messages 返回 400', res.status === 400, `status=${res.status}`)
}

// 12. 不存在的模型名应回落而不是 500
{
  const res = await fetch(base + '/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'no-such-model-xyz', messages: [{ role: 'user', content: 'hi' }], max_tokens: 8 }),
  })
  check('未知模型不返回 5xx', res.status < 500, `status=${res.status}`)
}

let failed = 0
for (const r of results) {
  console.log(`${r.pass ? '  ✓' : '  ✗'} ${r.label}${r.extra ? ' — ' + r.extra : ''}`)
  if (!r.pass) failed += 1
}
console.log(failed === 0 ? `\n全部 ${results.length} 项通过` : `\n${failed}/${results.length} 项失败`)
process.exitCode = failed === 0 ? 0 : 1
