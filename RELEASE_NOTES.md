## Folia AI 桥接 v1.6.2

这是一个**修复版本**，处理了两个自查中发现的真实缺陷。功能与 v1.6.1 一致。

### 修复的问题

**1. 插件禁用/热重载时 SQLite 句柄泄漏**

`stats.close()` 方法写好了却从未被调用。结果是每次重载插件，用量历史数据库的句柄都留在进程里不释放。现在已和同步库一起，在插件卸载的清理函数里显式关闭。

验证：禁用插件后，数据库文件可被独占打开（修复前会报「正由另一进程使用」）。

**2. 自测会污染真实用量历史**

`selftest.mjs` 与 `bench.mjs` 走的是真实的 `apply()`，而插件默认把用量写进 `~/.dsh/folia-sync/usage-history.db`。所以跑一次测试，假数据就混进了你的真实历史记录（实测混入 610 条模型名为 `m` 的假记录）。

现在自测会先把 `DSH_HOME` 指向临时目录，并传 `historyEnabled: false`，跑测试不再影响真实数据。

> 如果你之前跑过旧版的自测或 bench，历史里可能有模型名为 `m` 的假记录。可以运行 `node scripts/clean-test-data.mjs <库路径> --apply` 清掉（默认只预览不删除）。

### 新增的校验脚本

| 脚本 | 作用 |
| --- | --- |
| `scripts/check-meta.mjs` | 模拟 DSH 读取 locale 元数据，校验标题/介绍/详情文档/单图合规 |
| `scripts/check-detail.mjs` | 校验预览图符合规范（尺寸、无文字、无脚本、无外部引用） |
| `scripts/verify-package.mjs` | 解包校验 tgz 完整性，确认 `meta.detail` 指向的文件真实存在 |
| `scripts/edge-check.mjs` | 14 项边界与鉴权检查（非法参数、跨站拒绝、BOM、超大分页等） |
| `scripts/clean-test-data.mjs` | 清理测试假数据，默认仅预览 |

### 功能回顾

- **AI 主题**：把 DSH 模型暴露成 OpenAI 兼容接口，Folia 用「自定义兼容接口」接入。
- **外观同步**：内置 Folia 同步协议，主题与视觉设置跨设备同步。
- **用量历史**：本机 SQLite 持久化，DSH 重启不丢；时间维度切换、按模型对比、趋势图、明细表、CSV 导出、二次确认清空。

### 安装

1. 下载 `local-folia-ai-bridge-1.6.2.tgz` 解压，或 `git clone https://github.com/songdongze/folia-ai-bridge.git`
2. DSH → **插件** → **添加插件** → 选择插件目录

### 验证情况

- 三套离线自测全过（主接口 35 项、同步 33 项、用量历史 34 项）
- 14 项边界与鉴权检查全过
- 打包 16 个文件齐全，`meta.detail` 指向文件存在
- 隐私检查全绿，无真实密钥或个人路径

### 许可

MIT
