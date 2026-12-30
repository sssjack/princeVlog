# PrinceVlog · 人生群岛

[人生放映厅](https://www.clockwise.asia/princevlog/) · [老友信箱](https://www.clockwise.asia/princevlog/articles?view=letters) · [逛岛](https://www.clockwise.asia/princevlog/island) · [源代码](https://github.com/sssjack/princeVlog)

PrinceVlog 收着 Prince 的年记、照片和生活片段。首页是一台按年份选片的放映机，点选 2025 年，可以从一次二十二小时的登山开始读。

一篇年记有两位读者。先读[原有的智者评注](https://www.clockwise.asia/princevlog/article/my-2025-year-review#sage)，再往下就是 [GPT-6.3 Astra 回信](https://www.clockwise.asia/princevlog/article/my-2025-year-review#astra)。两篇都直接展开。2025 年的信从考完驾照发给哥哥的那句话，写到七月开车带爸妈兜风，最后回到十二月的副驾驶。点信中的引句会高亮原文，按 Esc 或点「回到 Astra 回信」即可返回。

## 读信

[老友信箱](https://www.clockwise.asia/princevlog/articles?view=letters) 先展示长文的来信，接着是短笺。也可以从这里开始读。

| 原文 | 回信 | 信里谈的事 |
| --- | --- | --- |
| 2018 | [你跟着妈妈上了一个多月的班](https://www.clockwise.asia/princevlog/article/zhe-yi-nian-wo-de-2018#astra) | 一个多月的三班倒，怎样改变了对母亲二十年工作的理解。 |
| 2021 | [三个电话和一条短信](https://www.clockwise.asia/princevlog/article/zhe-yi-nian-wo-de-2021#astra) | 会给难题找解法的年轻人，怎么开口说想念。 |
| 2023 | [教师节那句想念您](https://www.clockwise.asia/princevlog/article/zhe-yi-nian-wo-de-2023#astra) | 生日时被朋友惦记，教师节时把这份心意送给老师。 |
| 2025 | [太阳落山时，你坐在副驾驶](https://www.clockwise.asia/princevlog/article/my-2025-year-review#astra) | 握方向盘和把方向盘交给别人，都是值得记下来的日子。 |

## 参观路线

下表中的路径均相对于 `/princevlog/`。

| 页面 | 路径 | 可以做什么 |
| --- | --- | --- |
| 人生放映厅 | `/`、`/?frame=2024` | 用胶片、左右方向键或横滑选年。自动放映默认关闭，开启后移出视口或切到后台会暂停。链接中的年份优先于本机记忆。 |
| 逛岛 | `/island` | 点建筑、滑动展卡或按方向键浏览六处展览。可以切换轻量地图，设备会记住选择。 |
| 思想森林 | `/articles` | 按关键词、年份、分类或主题查找文章，切换到老友回信，查看最近阅读。 |
| 老友信箱 | `/articles?view=letters` | 按信件标题、引句及文章线索查找，点击信封直达文末。 |
| 文章 | `/article/:slug` | Markdown 正文、分级目录、字号、阅读进度、恢复位置、相关内容和评论。 |
| 原有评注 | `/article/:slug#sage` | 全文保留在 Astra 上方。沿用原评注的日期和署名。 |
| 老友回信 | `/article/:slug#astra` | 定位原句、返回信纸、复制回信链接、跳转相邻年记或全部回信。 |
| 此刻 | `/moments` | 文字、可选图片和日期，按月份归档；最新一条展示在首页 |
| 年度档案 | `/years`、`/year/:year` | 人生时间机器入口、当年统计条、年度主题、可展开的全部时间节点、关联文章、精选照片、“今天回看”与相邻年份跳转 |
| 时间轴（时间灯塔） | `/timeline` | 从年终总结提取时间节点，阅读原文及展开年度总评 |
| 相册（记忆海湾） | `/gallery` | 按相册或日期浏览；`?album=相册ID` 直接进入对应相册 |
| 作品 | `/projects` | 展示作品目的、个人贡献、结果与访问链接 |
| 旅行 | `/trips`、`/trip/:id` | 将游记、相册和文章中的时间节点关联起来 |
| 不正经集市 | `/bazaar` | 趣味展区，包含扭蛋语录机、互动小装置与真实生活趣事收藏 |
| 迷雾收藏岛 | `/vault` | 隐藏展区，集齐“寻找失踪的十件展品”寻宝进度后解锁，展示十件纪念勋章与馆藏全景航线 |
| 关于我（中央码头） | `/about` | 馆主个人档案、迁徙与成长卡片、社交入口和作品预览 |
| 后台 | `/admin` | 内容维护、访问统计、工作副本、历史版本与数据备份 |

- 阅读时可以从工具栏或长文目录分别跳到「智者评注」和「Astra 回信」。手机目录也能回到顶部。跳到评注或查看引文不会清掉正文书签。
- 手机点顶部搜索，桌面按 `Ctrl/⌘ + K`。输入「2023 回信」直达当年的信。信箱页还支持按年份、分类和主题筛选。
- 岛上可寻找 10 件展品，收集旅行印章，下载当天的纪念票。纪念编号在本机随机生成。找找岛上的小动物，或用 `Shift + R` 换一条广播。声音默认关闭。
- 相册支持原比例大图、键盘翻页、手机横滑和 Esc 退出。年份、字号、阅读位置、票根和收藏进度保存在当前浏览器中，清除站点数据会清除这些记录。

## 后台使用

### 发布文章与生活记录

1. 登录后台，在“文章管理”维护长文章、分类、归档年份与封面。
2. 在“生活内容”中选择“此刻短记”“年度档案”“作品与折腾”或“旅行故事”。
3. 添加真实内容，按需关联文章、相册或精选照片。
4. 确认需要对外展示时，将可见范围设为“公开”，状态设为“发布”，然后保存。

新建文章与生活记录默认是**私密草稿**，新相册默认私密。旧文章和相册保持升级前的公开状态。私密记录可在后台查看与编辑。

已有年终总结会自动生成年度入口。每年可以补充一份年度档案，填写主题、精选影像和新的回看感受。将该年度档案设为私密或草稿后，其年度档案页面不公开；关联文章和相册仍分别遵守各自的可见范围。

没有短记时，首页展示“一句话”格言。作品、短记与旅行等新增栏目需要自行添加内容，不自动填充示例记录。

### 自动保存与修改历史

- 编辑文章或生活记录，停顿约 0.9 秒后自动保存独立工作副本，**不会改变已发布内容**。
- 再次进入编辑器时，可以选择恢复未完成的工作副本。
- 文章每次明确保存修改时保留上一版本，最多保留 50 版。
- 点击“载入此版本”先恢复到编辑器，再点击保存才正式生效。
- 网络异常时编辑器会提示自动保存失败，请保留编辑页面并重试。

### 备份与恢复

后台“数据备份”下载 `.tar.gz`，包含：

- `data.json`：文章、分类、相册信息、短记、年度档案、作品、旅行、评论、私密内容、工作副本和文章修改历史等数据。
- `uploads/`：服务器本地上传的原始照片，包括子目录。

仅登录管理员可以导出备份。备份不包含 `.env` 环境密钥，也不会下载外部图片源站的文件。

恢复时先停止服务并备份当前数据，将导出的 `data.json` 放回 `DATA_DIR`，照片放回 `UPLOAD_DIR`，保留原有环境配置后重新启动。不要通过覆盖整个发布目录来替代数据恢复。

## 回信的生成与保存

回信使用 `gpt-6.3-astra`，署名依据服务端网关返回的模型标识。问答、时间轴和年度总评沿用 `APIYI_LLM_MODEL`。即使关闭生成，读者依然可以打开已保存的有效回信。

1. 仅对已发布、公开且有正文的文章写信。具备有效密钥并启用回信时，启动和发布会串行补齐缺少的信。网关收到这篇文章的标题、副标题、摘要和完整正文。启用前请确认这些内容可以交给所配置的网关处理。
2. 每封信从一件小事说起，联系作者当时的处境，给出有根据的看法。年记通常写 850 至 1200 字，欢迎页和预告只写短笺。本次更新逐篇核对了 8 篇完整年记和 2 篇短文。信件随站点数据保存，仓库不附带作者数据。
3. 后台概览可查看覆盖率、补齐空缺。文章管理可单篇重写，写信时显示进度。重写失败会保留与当前原文相符的上一封。已有有效版本不会仅因服务重启或提示词更新而重新生成。
4. 原评注保存在 `aiReview`，回信保存在 `astraReview`。旧版后台的生成入口也进入回信队列，避免覆盖原评注。单纯更换封面、分类或切换可见性会保留二者，私密和草稿状态下均不对外展示。标题、副标题、摘要或正文发生变化时，过期内容从前台撤下，公开发布后为新稿写信。
5. 写入时重新核对稿件摘要值和公开状态。模型标识错误、输出截断或引文无法在正文中逐字核实时，拒绝发布新信。公开列表只返回标题和引文。轮询 `GET /api/public/articles/:slug?fields=review` 不计入文章阅读量，路径须加站点前缀。

## 代码与性能

| 位置 | 职责 |
| --- | --- |
| `src/cinema/`、`src/assets/cinema/` | 放映控制、年度插画和缩略图、回信与信箱。新增定制年份时更新 `frames.js` 及对应 WebP，普通新年份可使用文章封面。 |
| `src/site.js`、`src/collection/` | 路由、可取消请求、搜索过滤、阅读和展览组件 |
| `src/island/`、`src/admin/` | 地图、展品、后台编辑器。3D 视口、场景、后台样式与工作台按需加载。 |
| `server/index.js`、`server/store.js` | Express 接口、鉴权与 JSON 串行写入。访客统计每 64 条或约 300 毫秒合并写入，后台接口不计访客。备份前先落盘。 |
| `server/astraReview.js`、`server/aiReview.js` | 回信校验与队列、兼容旧版评注的请求层 |
| `vite.config.js` | 首页仅预载 React 运行时。文章和编辑器共用按需加载的 Markdown 解析与清理模块。 |
| `public/assets/` | 图标、本地字体与 Barlow、Ma Shan Zheng 的 OFL 许可 |

## 本地运行

使用 Node.js 22.12+ 和 npm 安装锁定的依赖。

```bash
npm ci
```

在项目根目录创建 `.env`。本地示例使用相对数据路径，请填写自己的登录密码和会话密钥。

```dotenv
BASE_PATH=/princevlog
PORT=4210
DATA_DIR=./data
UPLOAD_DIR=./data/uploads
ADMIN_USER=root
ADMIN_PASSWORD=replace-with-your-local-password
SESSION_SECRET=replace-with-your-local-session-secret
COOKIE_SECURE=false
APIYI_LLM_API_KEY=
APIYI_LLM_MODEL=gpt-5.6-luna
ASTRA_REVIEWS_ENABLED=false
APIYI_LLM_API_URL=https://api.apiyi.com/v1/chat/completions
```

本地示例关闭自动回信。测试真实回信时，需同时提供网关密钥并设置 `ASTRA_REVIEWS_ENABLED=true`。构建后启动服务。

```bash
npm run build
npm start
```

访问 [本地前台](http://127.0.0.1:4210/princevlog/) 或 [本地后台](http://127.0.0.1:4210/princevlog/admin)。开发时保持后端运行，在另一个终端执行 `npm run dev`，通过 [Vite 开发页面](http://127.0.0.1:5177/princevlog/)访问；Vite 将 API 和上传请求代理到 `4210` 端口。

服务端读取 `BASE_PATH`，前端路径由 `vite.config.js` 的 `base` 决定。修改部署子路径时，必须同步修改前端 base、开发代理、服务端环境变量和 Nginx 配置，并重新构建。

## 生产部署

当前服务器沿用 Node 16.20.2 与 PM2。前端在本地构建，上传 `dist/`。JSON 存储使用单进程写入，保持一个 PM2 实例。

```text
/opt/princevlog/
├── current -> releases/<版本>/
├── releases/              # 独立发布目录，包含代码和 dist
├── backups/               # 上线前的数据、照片和配置备份
└── data/                  # 所有版本共用的持久化数据
    ├── data.json
    └── uploads/
```

生产环境使用 `DATA_DIR=/opt/princevlog/data`、`UPLOAD_DIR=/opt/princevlog/data/uploads` 和 `PORT=4210`。通过 PM2 环境变量或服务器私有 `.env` 配置 `ADMIN_PASSWORD_HASH`、`SESSION_SECRET` 和可选 AI 密钥，部署时沿用，不放入 Git 或公开发布包。生产后台请使用 HTTPS。根路径由其他服务使用，部署时保留现有子路径。

域名现有 server 块中的转发配置：

```nginx
location = /princevlog {
    return 301 /princevlog/;
}

location ^~ /princevlog/ {
    proxy_pass http://127.0.0.1:4210;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 300s;
}
```

发布流程：校验代码和构建 → 提交推送 → 备份数据与照片 → 上传独立发布目录 → 保留私有配置与持久化数据路径 → 切换 `current` → 重启 `princevlog` → 检查域名、API、图片和后台鉴权。验证失败时切回上一个发布目录。

详细配置及命令见 [DEPLOYMENT.md](./DEPLOYMENT.md)。

## 发布前验收

1. 执行 `npm run build`。本机有测试目录时运行 `npm test`，测试目录和本地数据均不随发布包上传。
2. 用桌面和窄屏检查换年、刷新记忆、信箱检索、引句跳转、返回回信、相邻年份和逛岛。确认原评注和新回信按顺序全文显示，无须展开。验证文章链接可直接刷新。读到长文中段后从信箱打开回信，点击引句并停留片刻，再返回信纸。重新打开文章时，“继续上次阅读”应保留原来的进度。
3. 确认公开列表的信件数与后台覆盖率吻合，未登录请求 `/princevlog/api/admin/overview` 返回 401。
4. 独立发布目录中保留 `REVISION`。校验线上 HTML 对应构建产物，保留切换前的数据备份与上一版目录，便于回滚。
