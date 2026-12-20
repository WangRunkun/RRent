# RRent 代码维护、架构与 Debug 手册（MAINTENANCE.md）

本手册面向项目维护者及后续协作的 AI Agent，涵盖**线上服务资产地图、代码架构、常见二次开发改法、高频故障排查（Debug）及发版回滚 SOP**。

---

## 一、线上服务与环境资产总览

> ⚠️ **安全原则**：本文档与 Git 仓库中**绝不存放**任何密钥、数据库密码或 Google OAuth Client Secret。

| 服务 | 标识 / 地址 | 用途说明 |
| :--- | :--- | :--- |
| **线上正式站** | https://rrent.vercel.app | 生产环境入口（移动端优先 Web App） |
| **GitHub 仓库** | https://github.com/WangRunkun/RRent | 源码托管，`main` 分支推送即触发 Vercel 自动部署 |
| **Vercel 项目** | `wang-ray/rrent`（https://vercel.com/wang-ray/rrent） | 托管 Next.js 应用；已配置 `Production` / `Preview` 环境变量 |
| **Vercel 流量统计** | https://vercel.com/wang-ray/rrent/analytics | 查看独立访客人数（Visitors/UV）、总浏览量（Page Views/PV）、热门房源与来源渠道（已接入 `@vercel/analytics`） |
| **Supabase 项目** | `rrent`（Ref: `tibpkmvaoveptswyrcmo`，节点：`ap-southeast-1` 新加坡） | PostgreSQL 数据库、RLS、Google OAuth 鉴权、Storage 云图床 |
| **Supabase 控制台** | https://supabase.com/dashboard/project/tibpkmvaoveptswyrcmo | 表数据查看、SQL Editor、Auth 配置、Logs 排错 |
| **Google OAuth 回调** | `https://tibpkmvaoveptswyrcmo.supabase.co/auth/v1/callback` | 填在 Google Cloud Console 的 Authorized redirect URIs |

### 必需环境变量（仅 2 个公开配置）
本地存放在 `.env.local`（已被 `.gitignore` 忽略），线上存放在 Vercel Environment Variables：
- `NEXT_PUBLIC_SUPABASE_URL`：Supabase 项目 API URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`：Supabase Publishable Key（`sb_publishable_...`）

---

## 二、代码架构与核心链路地图

### 1. 目录职责速查

```text
d:\RRent
├── src/
│   ├── app/
│   │   ├── layout.tsx                # 全局布局、Metadata、Navbar、MobileTabBar、LoginModal、Vercel Analytics
│   │   ├── globals.css               # Tailwind v4 样式与品牌色变量
│   │   ├── page.tsx                  # 首页找房大厅（马大/Sunway 片区切换 + 多维筛选 + 热门公寓）
│   │   ├── listings/[id]/page.tsx    # 房源详情页（多图相册/灯箱 + 避坑卡 + 方案 A 联系方式解锁）
│   │   ├── post/page.tsx             # 发布/编辑房源（≤365 天实时校验 + 图片压缩上传 + 联系方式表单）
│   │   ├── my-listings/page.tsx      # 我的房源管理（标记已转出、擦亮续期 +30 天、重新上架、编辑、删除）
│   │   ├── contact/page.tsx          # 联系作者与在线留言板（作者小红书 26816585015 一键复制）
│   │   ├── admin/page.tsx            # 站长管理员后台（仅 runkunwangray1020@gmail.com 可访问）
│   │   ├── privacy/page.tsx          # 隐私政策页（满足 Google OAuth 生产发布合规要求）
│   │   └── auth/callback/route.ts    # Google OAuth 登录回调：用 code 换取 Supabase Session Cookie
│   ├── components/
│   │   ├── Navbar.tsx                # 顶部导航栏、账号菜单、今日剩余解锁额度展示
│   │   ├── MobileTabBar.tsx          # 手机端底部 3 Tab 导航
│   │   ├── LoginModal.tsx            # Google 一键登录弹窗（自动适配生产/演示模式）
│   │   └── ListingCard.tsx           # 房源列表卡片组件
│   ├── context/
│   │   └── RRentContext.tsx          # 全局状态中心：双模式切换、房源 CRUD、图片压缩上传、方案 A 限流解锁
│   ├── lib/
│   │   ├── types.ts                  # TypeScript 领域类型定义（Listing 与 ListingContact 严格分离）
│   │   ├── constants.ts              # 业务规则常量、学校/公寓配置、租期校验、WhatsApp 话术链接生成
│   │   ├── mockData.ts               # 本地演示模式内置房源与测试账号
│   │   └── supabase/
│   │       ├── client.ts             # 浏览器端 Supabase Client（@supabase/ssr）
│   │       └── server.ts             # 服务端 Supabase Client（Route Handler / RSC）
│   └── middleware.ts                 # 每次请求刷新 Supabase Auth Session Cookie
├── supabase/
│   └── schema.sql                    # 完整数据库 DDL、RLS 策略、限流 RPC、Storage Bucket 策略
├── docs/
│   ├── DEPLOY_STAGE2.md              # 阶段二从零接入与部署步骤指南
│   └── MAINTENANCE.md                # 本文档：维护、扩展与排错手册
├── agent.md                          # AI Agent 协作规范、业务红线与阶段进度日志
└── README.md                         # 项目介绍与快速启动文档
```

### 2. 双模式运行机制
`src/lib/supabase/client.ts` 中的 `isSupabaseConfigured()` 检查两个环境变量：
- **生产模式（`backendMode === "supabase"`）**：环境变量存在时自动连接线上 Supabase（Google OAuth、PostgreSQL、Storage）。
- **演示模式（`backendMode === "demo"`）**：环境变量缺失时自动降级为 `localStorage` + 本地模拟学生账号，确保新拉代码的开发者零配置也能立刻跑起界面。

### 3. 方案 A 隐私保护与联系方式解锁链路
1. **数据隔离**：`public.listings` 仅存公开信息（只标记 `has_wechat / has_whatsapp / has_xiaohongshu` 布尔值）；真实账号存在 `public.listing_contacts`，RLS 仅允许房主本人直读，禁止匿名或他人直查。
2. **安全解锁**：登录用户点击「查看联系方式」→ 前端调用 `supabase.rpc('unlock_listing_contact', { p_listing_id })` → Postgres `SECURITY DEFINER` 函数（仅授予 `authenticated` 角色执行权，已收回 `anon`/`PUBLIC` 权限）：
   - 校验 `auth.uid()` 非空；
   - 若为房主本人，直接返回且不扣次数；
   - 校验房源为 `active` 且 `expires_at > NOW()`（已转出或过期直接抛 `LISTING_UNAVAILABLE`）；
   - 按马来西亚日期 `(NOW() AT TIME ZONE 'Asia/Kuala_Lumpur')::DATE` 统计 `contact_unlock_logs` 今日条数；
   - 若已解锁过该房源，直接返回不扣次数；若未解锁且今日已达 **10 套**，抛 `DAILY_LIMIT_REACHED`；否则写入日志、`unlock_count + 1` 并返回明文联系方式。

---

## 三、常见功能扩展与二次开发指南

### 1. 新增大学片区（当前已支持 `um` / `sunway` / `upm` / `ukm`，后续如再加 APU / UCSI）
必须**同时修改前端与数据库约束**：
1. **前端**：
   - `src/lib/types.ts`：在 `SchoolArea` 联合类型中追加新代号（如 `"apu"`）。
   - `src/lib/constants.ts`：在 `SCHOOL_AREA_KEYS` 与 `SCHOOL_AREAS` 中添加新片区与热门公寓列表（首页与发帖页已动态读取 `SCHOOL_AREA_KEYS`，无需改页面循环）。
2. **数据库（Supabase SQL Editor 或迁移）**：
   ```sql
   ALTER TABLE public.listings DROP CONSTRAINT IF EXISTS listings_school_area_check;
   ALTER TABLE public.listings
     ADD CONSTRAINT listings_school_area_check
     CHECK (school_area IN ('um', 'sunway', 'upm', 'ukm', 'apu', 'ucsi'));
   ```

### 2. 调整核心业务参数（限流次数 / 过期天数 / 最大租期）
| 参数 | 当前值 | 前端修改处 | 数据库修改处 |
| :--- | :--- | :--- | :--- |
| 每日解锁上限 | `10` 套 | `src/lib/constants.ts` → `DAILY_CONTACT_UNLOCK_LIMIT` | `unlock_listing_contact` 函数内 `>= 10` 与 `10 - v_today_count` |
| 自动下架周期 | `30` 天 | `src/lib/constants.ts` → `LISTING_EXPIRE_DAYS` | `listings.expires_at` 默认值 `INTERVAL '30 days'` |
| 最大转租租期 | `365` 天 | `src/lib/constants.ts` → `MAX_LEASE_DAYS` | `listings` 表约束 `lease_within_one_year` (`<= 365`) |

### 3. 修改或移除“高校邮箱标签”
- 逻辑位于 `src/context/RRentContext.tsx` 中的 `deriveSchoolTagFromEmail()`。
- 若希望取消标签显示，可将 `authorSchoolTag` 置为 `undefined`，并删除 `src/components/LoginModal.tsx` 中的对应提示文案。

### 4. 绑定 `.com` 自定义域名
1. 在 Vercel 项目 **Settings → Domains** 添加你的 `.com` 域名并按提示配置 DNS（推荐 Cloudflare）。
2. 在 Supabase **Authentication → URL Configuration**：
   - 将 **Site URL** 改为 `https://你的域名.com`；
   - 在 **Redirect URLs** 新增 `https://你的域名.com/auth/callback`（保留旧的 `rrent.vercel.app` 和 `localhost:3000` 以免影响测试）。

---

## 四、高频故障排查与 Debug 手册

### 问题 1：本地 `localhost:3000` 页面样式全丢、变成无样式裸 HTML
- **原因**：在 `next dev` 运行期间并发执行了 `next build`，两者共用 `.next` 目录导致 dev 服务器的 CSS chunk 被覆盖 404。
- **解决**：
  1. 停止当前运行的 `next dev` 进程；
  2. 删除 `.next` 目录：`Remove-Item -Recurse -Force d:\RRent\.next`；
  3. 重新启动：`npm.cmd run dev`，浏览器按 `Ctrl + Shift + R` 强制刷新。

### 问题 2：Windows PowerShell 提示“无法加载文件 `npm.ps1` / `vercel.ps1`，禁止运行脚本”
- **原因**：Windows 默认 PowerShell ExecutionPolicy 限制执行 `.ps1` 包装脚本。
- **解决**：一律使用 `.cmd` 后缀命令执行：
  - `npm.cmd install` / `npm.cmd run dev` / `npm.cmd run build`
  - `vercel.cmd whoami` / `vercel.cmd deploy --prod` / `vercel.cmd logs`

### 问题 3：`npm.cmd install` 卡住或报 `CERT_HAS_EXPIRED`
- **原因**：本机全局 `.npmrc` 曾配置过已废弃的旧淘宝镜像 `registry.npm.taobao.org`（证书已过期）。
- **解决**：安装依赖时显式指定新镜像源：
  ```powershell
  npm.cmd install --registry=https://registry.npmmirror.com
  ```

### 问题 4：点击 Google 登录跳回首页报错 `?auth_error=1` 或 Google 页面报 `redirect_uri_mismatch`
- **排查清单**：
  1. 检查 Google Cloud Console → Credentials → OAuth Client ID 的 **已获授权的重定向 URI** 是否严格等于 `https://tibpkmvaoveptswyrcmo.supabase.co/auth/v1/callback`（末尾不能有多余空格或斜杠）。
  2. 检查 Supabase → Authentication → URL Configuration 的 **Redirect URLs** 是否同时包含 `https://rrent.vercel.app/auth/callback` 和 `http://localhost:3000/auth/callback`。
  3. 检查 Google Cloud → OAuth Consent Screen 是否已发布（Publishing status 为 **In production**，否则只有手动添加的测试邮箱能登录）。

### 问题 5：别人打开 `https://rrent.vercel.app` 被要求登录 Vercel 账号
- **原因**：Vercel 项目的 Deployment Protection 开启了 Vercel Authentication。
- **解决**：打开 https://vercel.com/wang-ray/rrent/settings/deployment-protection ，确认生产环境（Production）未开启强制登录拦截（或设为仅保护 Preview 部署）。

### 问题 6：上传房源照片失败 / 提示 `new row violates row-level security policy`
- **排查清单**：
  1. 确认用户已登录（Storage 策略要求上传路径第一层目录必须等于 `auth.uid()`，代码位于 `RRentContext.tsx` 的 `uploadListingImage`）。
  2. 确认图片压缩后未超过 5MB，且类型为 `image/jpeg`、`image/png` 或 `image/webp`。
  3. 若发布房源报数据库 `check constraint` 错误：检查租期是否超过 365 天、月租是否在 `100 ~ 20000` 之间、或是否至少填写了一种联系方式。

### 问题 7：线上接口报错如何查日志？
- **查看前端/服务端 Next.js 日志**：
  ```powershell
  vercel.cmd logs https://rrent.vercel.app
  ```
- **查看 Supabase 数据库 / Auth / Storage 日志**：
  进入 Supabase Dashboard → **Logs**（支持按 Auth / Postgres / API / Storage 分类过滤），或在 Antigravity 中直接调用 Supabase MCP 工具 `query_logs` / `get_advisors`。

---

## 五、标准发版、验证与回滚 SOP

### 日常迭代标准流程
1. **本地开发与预览**：`npm.cmd run dev`（验证功能与移动端响应式布局）。
2. **构建验证（必做）**：先停掉 `next dev` → 清理 `.next` → 运行 `npm.cmd run build`，确保 TypeScript 与 Next.js 构建零报错。
3. **文档同步（铁律）**：更新 `agent.md` 的「任务进度日志与下一步计划」；如有架构/排错变更，同步更新本手册。
4. **安全检查**：运行 `git status -s`，确认 `.env.local` 与 `.vercel/` 不在暂存列表中。
5. **提交并自动上线**：
   ```powershell
   git add .
   git commit -m "feat(v1.x): 清晰描述本次改动"
   git push origin main
   ```
   推送后 Vercel 会自动拉取 `main` 分支并在约 1 分钟内更新 https://rrent.vercel.app 。

### 紧急回滚方法
- **方式 A（最快，10 秒恢复线上）**：打开 https://vercel.com/wang-ray/rrent/deployments → 找到上一个正常版本 → 点击右侧菜单 **Promote to Production** 瞬间切回。
- **方式 B（代码级回滚）**：
  ```powershell
  git log --oneline -n 10
  git revert <有问题的commit_id>
  git push origin main
  ```
  （如需彻底回退到 v1.0.0 初始上线版，可参考 Git Tag `v1.0.0`。）
