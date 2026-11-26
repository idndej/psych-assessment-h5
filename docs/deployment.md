# H5 打包与静态部署

截至 2026-11-26，仓库已具备可重复的打包和静态部署配置。**公网部署为可选交付，不作为本次 H5 前端验收的前置条件**；当前交付以源码、构建包和本地同源代理验收为准。只有课程要求可访问 URL 时，才需要目标服务器、域名或静态托管账号，并按本文上线。

部署对象仅为 H5 静态文件，不包含微信小程序、原生 App、PC 管理端或后端服务。

## 推荐拓扑

```text
手机浏览器
  └─ HTTPS 静态站点 / Nginx
       ├─ /             dist/build/h5 静态文件
       └─ /api/         反向代理到 http://161.35.127.13:8080
```

采用同源反向代理的原因：

- 组员后端当前是 HTTP。HTTPS 页面直接请求 HTTP 接口会被浏览器按混合内容拦截。
- 同源 `/api` 不触发浏览器跨域预检；后端若仍按 `Origin` 拒绝请求，可在 Nginx 剥离 `Origin` 或让后端放行正式域名。
- 静态资源和接口共用一个域名，部署和排障更简单。

不建议把 `http://161.35.127.13:8080/api` 直接写进 HTTPS 页面；如果必须使用纯静态托管且没有反向代理，只能部署在 HTTP 内网，或先让后端提供 HTTPS。

当前构建使用根路径 `/`，应部署在独立域名或子域名根目录。不要直接放到 `/h5/` 这类子路径；如必须使用子路径，需要同时调整 Vite `base`、静态资源路径和 `/api` 代理前缀后重新构建。

## 打包

在项目根目录执行：

```powershell
npm ci
pwsh -NoProfile -File scripts/package-h5.ps1
```

默认生成真实接口版，接口根地址为同源 `/api`，并先运行全部自动化测试。产物位于 `release/`：

```text
psych-assessment-h5-v0.1.0-real-<时间>.zip
psych-assessment-h5-v0.1.0-real-<时间>.zip.sha256
```

可选参数：

```powershell
# 跳过测试（只在已单独跑过测试时使用）
pwsh -NoProfile -File scripts/package-h5.ps1 -SkipTests

# 生成可直接访问 HTTP 后端的版本，用于内网静态托管
pwsh -NoProfile -File scripts/package-h5.ps1 -ApiBaseUrl 'http://161.35.127.13:8080/api'

# 生成独立演示版
pwsh -NoProfile -File scripts/package-h5.ps1 -Demo
```

包内包含：

- `index.html`、`assets/`：H5 静态文件。
- `BUILD-INFO.json`：版本、构建时间、Git 提交、接口根地址和构建机版本。
- `SHA256SUMS.txt`：包内文件校验和。
- `nginx.conf.example`：同源代理配置模板。
- `DEPLOYMENT.md`：本说明。
- `device-acceptance.md`：移动端 UA/视口验收矩阵、已知限制和真机复验清单。

`dist/`、`release/`、`.env*`、`node_modules/` 均不进入 Git。不要把测试账号、密码或令牌写入包内文件。

## Nginx 部署

1. 将 zip 解压到服务器目录，例如 `/var/www/psych-assessment-h5`，确保 `index.html` 位于该目录根部。
2. 复制 `nginx.conf.example` 到 `/etc/nginx/conf.d/psych-assessment-h5.conf`。
3. 修改 `server_name`、`root` 和 `proxy_pass` 为实际域名、目录和后端地址。`map` 与 `server` 都放在 Nginx 的 `http` 块范围内。
4. 检查并重载：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

5. 使用 Certbot 或学校证书配置 HTTPS。不要把 8080 端口直接暴露到公网。
6. 如果后端 CORS 只允许开发地址，先让后端放行正式域名；也可以在确认同源代理安全后启用配置中的 `proxy_set_header Origin "";`（去掉行首注释）。

部署后检查：

```bash
curl -I https://psych.example.edu.cn/
curl -i https://psych.example.edu.cn/api/app/activities
```

第二条请求在未登录时应返回 HTTP `401` 和 JSON 错误体，说明反向代理路径正确。随后用普通测试账号完成登录、活动、问卷、记录、报告和资料页检查。

## 纯静态托管

Netlify、Vercel、对象存储或 Gitee Pages 只能托管静态文件。使用前必须满足以下任一条件：

- 平台支持把 `/api/*` 反向代理到后端，并把代理目标配置为 `http://161.35.127.13:8080/api/*`；或
- 后端已提供 HTTPS 接口，且允许正式站点跨域，再用 `-ApiBaseUrl` 构建。

当前项目使用 hash 路由，静态托管只需保证根路径返回 `index.html`，不需要为每个前端路由配置 SPA 回退。Gitee Pages 不能直接读取本仓库被忽略的 `dist/`；若要使用，需要单独构建并发布产物，仍应遵守“不提交 dist”的约束。

## 缓存与回滚

- `index.html` 使用 `no-store`，确保发布后立即拿到新入口。
- `/assets/` 文件名带内容哈希，使用一年 immutable 缓存。
- 回滚时同时恢复旧 `index.html` 和旧 `assets/`，避免入口引用了不存在的资源。
- 建议保留最近 2–3 个 zip 和对应 SHA256，发布前先解压到临时目录再原子切换。

## 本地验证同源代理

先生成使用 `/api` 的构建，再启动带代理的预览服务：

```powershell
npm run build:h5
$env:API_TARGET = 'http://161.35.127.13:8080'
npm run preview:h5
```

打开 `http://127.0.0.1:4173/`。预览服务会把 `/api/*` 转发到 `API_TARGET`，与 Nginx 的生产拓扑一致。默认端口为 4173，可用 `--port` 修改。

## 上线验收清单

- 包内没有 `.env`、`node_modules`、`dist`、源码映射、账号或令牌。
- `SHA256SUMS.txt` 与解压后的文件一致，zip 的 `.sha256` 已核对。
- 未登录访问接口返回 `401`，错误密码提示不泄露内部信息。
- 活动列表、动态问卷、提交、重复提交 `409`、记录、报告和资料修改均可用。
- 报告生成中、失败和成功三种显示均检查；报告轮询停止后不继续请求。
- 390 × 844 视口下活动、问卷、记录、报告和资料页无横向溢出。
- 移动端 UA/视口模拟结果见[移动端 UA/视口兼容验收](device-acceptance.md)；上线后仍需按该文清单在实体 iPhone、Android 和微信内置浏览器复验。
- HTTPS 证书有效，`/api` 不产生混合内容或 CORS 错误。
