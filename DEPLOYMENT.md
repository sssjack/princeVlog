# PrinceVlog 部署文档

已有线上服务的常规更新请直接查看[第 7 节](#7-后续更新部署)。域名根路径还有其他服务，PrinceVlog 仅使用以下子路径。

- 前台：`https://www.clockwise.asia/princevlog/`
- 后台：`https://www.clockwise.asia/princevlog/admin`
- API：`https://www.clockwise.asia/princevlog/api`

> 安全提醒：不要把服务器密码、后台密码、`SESSION_SECRET` 或真实 `ADMIN_PASSWORD` 写入 Git 仓库。生产环境优先使用 `ADMIN_PASSWORD_HASH`。

## 1. 项目结构

```text
PrinceVlog/
|-- dist/              # Vite 构建后的前端静态文件（含 IslandScene 异步分包），生产启动前必须存在
|-- server/            # Express 服务端，负责 API、后台登录、上传、访问统计和 AI 问答
|-- src/               # React 前端源码（含 src/motion.js 与 src/island/ 3D 群岛模块）
|-- data/              # 本地开发数据，生产环境建议放到 /opt/princevlog/data
|-- package.json
|-- .env.example
`-- DEPLOYMENT.md
```

线上建议目录：

```text
/opt/princevlog/
|-- current -> releases/<version>/     # 当前运行版本，PM2 从这里启动
|-- releases/                          # 每次部署生成一个可回滚版本（如 frontend-<rev>）
|-- backups/                           # 每次变更或恢复前的时间戳备份
`-- data/                              # 生产数据和上传图片，部署更新时不要删除
    |-- data.json
    `-- uploads/
```

也可以使用 `/opt/princevlog/app` 单目录 Git 拉取部署；当前线上环境采用 `releases/<timestamp>` + `current` 软链方式，便于保留旧版本和快速回滚。

## 2. 本地开发与构建

在本地项目根目录执行：

```bash
cd /path/to/PrinceVlog
npm install
npm test
npm run build
npm start
```

本地默认访问：

- `http://127.0.0.1:4210/princevlog/`
- `http://127.0.0.1:4210/princevlog/admin`

功能修改应先运行本地相关测试并构建。测试文件仅保留本地，不提交；服务器发布包不包含测试。已有本地测试时可执行：

```bash
npm test
npm run build
```

## 3. 推送到 GitHub

```bash
git status
git add README.md DEPLOYMENT.md
git commit -m "update：完善项目与部署说明"
git push origin main
```

仓库地址：

```text
https://github.com/sssjack/princeVlog.git
```

## 4. 服务器首次部署

以下命令在服务器上执行。示例以 Ubuntu/Debian 系统为准。

### 4.1 安装基础环境

```bash
apt update
apt install -y git nginx curl

# 安装 Node.js，建议使用 适合构建的 Node.js 22.12+
node -v
npm -v

# 安装 PM2
npm install -g pm2
```

如果服务器还没有 Node.js，建议用 NodeSource、nvm 或系统包管理器安装 Node.js 22.12+。

### 4.2 拉取项目

```bash
mkdir -p /opt/princevlog
cd /opt/princevlog
git clone https://github.com/sssjack/princeVlog.git app
cd /opt/princevlog/app
git rev-parse HEAD > REVISION
```

### 4.3 安装依赖并构建

```bash
npm ci
npm run build
```

`dist/` 目录生成成功后，Express 才能正确返回前端页面。

### 4.4 配置生产环境变量

首次部署可在 `/opt/princevlog/app/.env` 中配置以下内容，替换示例里的密码哈希与随机会话密钥，并将文件权限设为 `600`。生产后台通过 HTTPS 访问。

```dotenv
BASE_PATH=/princevlog
PORT=4210
DATA_DIR=/opt/princevlog/data
UPLOAD_DIR=/opt/princevlog/data/uploads
ADMIN_USER=root
ADMIN_PASSWORD_HASH=<替换为下方生成的密码哈希>
SESSION_SECRET=<替换为随机密钥>
COOKIE_SECURE=true
APIYI_LLM_API_KEY=
APIYI_LLM_MODEL=gpt-5.6-luna
ASTRA_REVIEWS_ENABLED=false
APIYI_LLM_API_URL=https://api.apiyi.com/v1/chat/completions
```

在受信任的服务器终端生成密码哈希，明文密码通过标准输入传入。已有站点应保留原有认证配置。

```bash
cd /opt/princevlog/app
read -r -s -p "后台密码 " PV_PASSWORD
printf '\n'
printf '%s' "$PV_PASSWORD" | node --input-type=module -e "import { readFileSync } from 'node:fs'; import { hashPassword } from './server/auth.js'; const p=readFileSync(0,'utf8'); if(!p) process.exit(1); console.log(await hashPassword(p))"
unset PV_PASSWORD
openssl rand -hex 32
```

程序读取各版本根目录下的 `.env`，进程里已有的同名变量优先。仅在有意调整配置时更新进程环境。请勿将配置文件、PM2 环境转储或数据备份上传到仓库。

问答、年度总评和时间轴标题使用 `APIYI_LLM_MODEL`。文章评价单独请求 `gpt-6.3-astra`。设置有效网关密钥并启用 `ASTRA_REVIEWS_ENABLED=true` 后，启动时会将缺少有效评价的已发布公开文章逐篇排队。请求包含本篇标题、副标题、摘要和完整正文。设为 `false` 可停止生成，已有有效评价仍可阅读。旧书信格式不会作为评价展示。首次切换前备份数据并检查待生成数量。

### 4.5 创建数据目录

```bash
mkdir -p /opt/princevlog/data/uploads
```

生产数据默认保存在：

```text
/opt/princevlog/data/data.json
/opt/princevlog/data/uploads/
```

这两个路径是博客文章、分类、相册、评论、留言、访问统计和上传图片的核心数据，更新部署时必须保留。

### 4.6 使用 PM2 启动服务

```bash
# 仅首次创建 current 时运行
ln -s /opt/princevlog/app /opt/princevlog/current
pm2 start /opt/princevlog/current/server/index.js --cwd /opt/princevlog/current --name princevlog
pm2 save
pm2 startup
```

检查服务：

```bash
pm2 status
pm2 logs princevlog
curl -I http://127.0.0.1:4210/princevlog/
curl http://127.0.0.1:4210/princevlog/api/public/bootstrap
curl -X POST http://127.0.0.1:4210/princevlog/api/public/profile-chat \
  -H 'Content-Type: application/json' \
  -d '{"question":"Prince 这几年最大的变化是什么？"}'
```

## 5. Nginx 子路径代理

PrinceVlog 运行在 `/princevlog` 子路径下，Nginx 必须保留这个路径前缀转发给 Node 服务。

在站点配置中加入：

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

    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
    proxy_read_timeout 60s;
}
```

注意：`proxy_pass http://127.0.0.1:4210;` 后面不要加 `/`，否则可能会把 `/princevlog` 前缀重写掉。

检查并重载 Nginx：

```bash
nginx -t
systemctl reload nginx
```

## 6. 上线验证

部署完成后依次检查：

```bash
curl -I https://www.clockwise.asia/princevlog/
curl -I https://www.clockwise.asia/princevlog/admin
curl https://www.clockwise.asia/princevlog/api/public/bootstrap
curl -X POST https://www.clockwise.asia/princevlog/api/public/profile-chat \
  -H 'Content-Type: application/json' \
  -d '{"question":"Prince 这几年最大的变化是什么？"}'
```

浏览器访问：

- `https://www.clockwise.asia/princevlog/`
- `https://www.clockwise.asia/princevlog/admin`
- [Astra 评价列表](https://www.clockwise.asia/princevlog/articles?view=reviews)、[2025 年智者评注](https://www.clockwise.asia/princevlog/article/my-2025-year-review#sage) 和 [2025 年评价](https://www.clockwise.asia/princevlog/article/my-2025-year-review#astra)。原评注全文在前，评价在后。两者上方都没有折叠开关。

批量验收时先通过 `GET /princevlog/api/public/articles` 获取公开文章标识，再请求 `GET /princevlog/api/public/articles/:slug?fields=review` 核对评价。此查询只读取评价状态和内容，不增加文章阅读次数。前端交互回归请使用独立数据副本，核对引文高亮、返回评价和恢复原阅读进度。

后台登录后检查：

- 文章管理是否能新增、编辑、删除
- 分类管理是否正常
- 相册上传和照片墙是否正常
- 评论、留言回复是否正常
- 访问统计是否记录请求量、访客 IP、省份和时间
- 首页 Ask Prince AI 是否能显示思考动效、逐字输出，并给出文章来源

## 7. 后续更新部署

线上 Node.js 为 16.20.2，前端在本地构建。生产服务通过 `/opt/princevlog/current` 软链接指向当前发布目录，PM2 保持单实例运行，数据存放在发布目录之外。每次仅更新 PrinceVlog。

1. 检查工作区、远端版本与服务器 `REVISION`，确认没有尚未合并的其他发布。运行本地测试和 `npm run build`，仅提交需要发布的文件并推送到 `origin main`。
2. 按 Git 提交打包 `server/`、`src/`、`public/`、依赖清单、构建配置和文档，附上同一版本的 `dist/` 与包含完整提交号的 `REVISION`。不要包含测试、数据、照片、私有配置或本地临时文件。
3. 上传后验证 SHA-256，解压到新的 `/opt/princevlog/releases/<版本>`。保留旧版本和私有配置，先按第 8 节做备份。仅当依赖锁文件与运行时环境一致时，才能复用现有 `node_modules`。如依赖有变，先在独立目录准备好与服务器兼容的生产依赖。
4. 用隔离的数据副本和独立监听端口验证文章、原评注、评价、静态资源和权限。演练时禁用真实模型和其他外部写入，勿同时启动两个连接正式数据的进程。
5. 仅切换代码时，可以参考以下 Bash 命令。`REL` 为本次已解压的绝对路径，`REV` 为本次提交号。若需变更数据，先按第 8 节停服并核对数据后再切换。

```bash
set -eu
ROOT=/opt/princevlog
OLD=$(readlink -f "$ROOT/current")
test -n "${REV:?}"
test "$(cat "${REL:?}/REVISION")" = "$REV"
test -s "$REL/dist/index.html"
cmp "$OLD/package-lock.json" "$REL/package-lock.json"
install -m 600 "$OLD/.env" "$REL/.env"
ln -s "$(readlink -f "$OLD/node_modules")" "$REL/node_modules"
ln -s "$REL" "$ROOT/next-$REV"
mv -Tf "$ROOT/next-$REV" "$ROOT/current"
pm2 restart princevlog
test "$(readlink -f /proc/$(pm2 pid princevlog)/cwd)" = "$REL"
# 系统自带的 curl 版本较旧，先等待本地进程就绪，再验证域名。
for attempt in 1 2 3 4 5; do
  if curl -fsS --max-time 4 http://127.0.0.1:4210/princevlog/ -o /dev/null; then break; fi
  sleep 1
done
curl -fsS --max-time 8 https://www.clockwise.asia/princevlog/ | cmp - "$REL/dist/index.html"
```

检查第 6 节列出的路径和后台鉴权。若新版本不可用，重新用临时软链接指向 `OLD`，原子替换 `current` 并重启同一进程。旧版本应保留对应依赖。切回代码时保留最新数据，避免丢失发布后的留言、草稿和编辑。

## 8. 数据备份与恢复

```bash
umask 077
BACKUP=/opt/princevlog/backups/$(date +%Y%m%d-%H%M%S)
mkdir -p "$BACKUP"
readlink -f /opt/princevlog/current > "$BACKUP/previous-release"
tar -czf "$BACKUP/data.tar.gz" -C /opt/princevlog data
tar -tzf "$BACKUP/data.tar.gz" > /dev/null
```

每次部署先备份 `data.json` 和 `uploads/`。恢复或离线修改 JSON 前先执行 `pm2 stop princevlog`，确认进程已停止，再复制最新文件并核对。存储层在内存中维护数据，在线覆盖文件会导致写入冲突。

只更新评价时，应按文章 ID 与原文摘要值核对，验证网关模型和原文引句，逐条替换 `astraReview`。确保 `aiReview`、文章正文、评论、统计、照片与年度数据保持不变。通过同一文件系统内的临时文件原子替换，重启后复核。完整恢复时先将备份解压到独立目录，核实内容和时间范围后再操作。

## 9. 常用维护命令

```bash
# 查看进程
pm2 status

# 查看日志
pm2 logs princevlog

# 使用现有环境重启单个服务
pm2 restart princevlog

# 停止服务
pm2 stop princevlog

# 查看 Nginx 状态
systemctl status nginx

# 检查 Nginx 配置
nginx -t

# 重载 Nginx
systemctl reload nginx
```

## 10. 常见问题

### 页面返回 404 或前端空白

确认 `npm run build` 已生成 `dist/`，并检查 PM2 日志：

```bash
ls -la /opt/princevlog/current/dist
pm2 logs princevlog
```

### `/princevlog/api` 不通

确认 Node 服务正在监听 `4210`：

```bash
pm2 status
curl http://127.0.0.1:4210/princevlog/api/public/bootstrap
```

如果本机能访问、域名不能访问，重点检查 Nginx 的 `location ^~ /princevlog/` 配置。

### 后台无法登录

检查 `.env` 中：

- `ADMIN_USER`
- `ADMIN_PASSWORD_HASH` 或 `ADMIN_PASSWORD`
- `SESSION_SECRET`
- `COOKIE_SECURE`

线上通过 HTTPS 登录。若本地使用 HTTP 开发，设置本地 `COOKIE_SECURE=false`。

### 上传图片后不显示

确认上传目录存在且服务有写入权限：

```bash
mkdir -p /opt/princevlog/data/uploads
ls -la /opt/princevlog/data/uploads
```

同时确认 Nginx 没有拦截 `/princevlog/uploads/`，该路径应转发到 Node 服务。

### Ask Prince AI 返回配置错误

如果问题能命中文章知识，但接口返回模型配置相关错误，检查 PM2 启动环境里是否存在：

```bash
node --input-type=module -e "import { loadEnvFile } from './server/env.js'; import { getAiConfig } from './server/aiConfig.js'; loadEnvFile('.env'); const { apiUrl, model } = getAiConfig(); console.log({ apiUrl, model, configured: true });"
```

确认 `.env` 或 PM2 环境中配置了：

- `APIYI_LLM_API_KEY`
- `APIYI_LLM_MODEL`
- `APIYI_LLM_API_URL`

修改后需要重新导入环境变量并重启：

```bash
cd /opt/princevlog/current
set -a
. ./.env
set +a
pm2 restart princevlog --update-env
```

### Ask Prince AI 对宽泛问题回答“不知道”

宽泛问题例如“最大的变化是什么”“经历过哪些转折”依赖年度总结和复盘类内容。排查顺序：

```bash
curl http://127.0.0.1:4210/princevlog/api/public/bootstrap
curl -X POST http://127.0.0.1:4210/princevlog/api/public/profile-chat \
  -H 'Content-Type: application/json' \
  -d '{"question":"Prince 这几年最大的变化是什么？"}'
```

确认相关年度总结文章是 `published` 状态，且正文、摘要或 AI 复盘中包含足够的个人经历信息。草稿文章不会进入公开知识库。
