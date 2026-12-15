## Folia AI 桥接 v1.6.3

资源占用优化版。功能不变，修掉两处浪费，实测有明确收益。

### 优化内容

**1. WAL 常驻 4MB → 0KB**

用量库的 SQLite 连接长期开着，node:sqlite 的自动 checkpoint 在连接不关闭时不会回收 WAL，导致 `usage-history.db-wal` 长期卡在 4MB。

- 打开库时先 `wal_checkpoint(TRUNCATE)` 一次，清掉上次残留
- 之后复用已有的 500 次写入计数触发点，随归档一起 checkpoint
- **不引入任何定时器**，空闲仍然零开销；单次 checkpoint 中位 1.9ms，均摊约 0.004ms/条

实测：WAL **4048KB → 0KB**，写入 500 条后仍为 0KB。

**2. 设置页少一次重复请求**

打开设置页时 `/history?range=7d` 会被请求两次（初始化一次、data 到位后再一次），每次都要跑 totals / byModel / byDay / list 四个 SQL 聚合。现在只在 data 到位后取一次，切换范围时再取。

### 未改动

排查过但收益太小、不值得改的：
- SQL prepare 每次编译 vs 预编译复用：1000 次查询只差 21ms（626 → 605），历史查询不是热路径
- 30 天归档策略：当前明细 5246 条、约 0.8MB，还没到需要改归档触发方式的规模

### 验证

- 三套离线自测全过（主接口 35、同步 33、用量历史 34）
- 非流式 0.122ms/call、流式 0.157ms/call，与上一版持平
- WAL 优化独立验证脚本：`scripts/verify-wal-fix.mjs`
- 隐私检查全绿

### 安装

下载 `local-folia-ai-bridge-1.6.3.tgz` 解压，或 `git clone https://github.com/songdongze/folia-ai-bridge.git`，然后在 DSH → **插件** → **添加插件** 选择目录。

### 许可

MIT
