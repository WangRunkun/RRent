# RRent 项目协作与开发规范（agent.md）

本文档用于指导后续参与本仓库开发与维护的 AI Agent 和开发者，确保产品规则、代码架构、进度日志与 Git 版本历史保持清晰可回溯。

> 📖 详细的架构地图、二次开发改法、高频故障 Debug 与发版回滚操作请直接查阅：**[docs/MAINTENANCE.md](./docs/MAINTENANCE.md)**。

---

## 一、Git 版本管理与进度记录铁律（必须遵守）

1. **每次版本大更新后必须提交一次 `git commit`**：
   - 每完成一个完整阶段（如 v1.0 正式上线、阶段三推广增强）、新增一个核心模块，或进行一次较大范围的重构/改版后，**在验证构建通过后必须立即执行一次 `git commit` 并推送至 `origin/main`**，以防后期维护出错难以回滚。
2. **每次任务结束后必须更新本文件（`agent.md`）**：
   - 在第五节「任务进度日志与下一步计划」中，**总结本次已完成的工作**（含关键文件、配置变更、Git Commit ID），并**写清规划好的下一步计划**，确保跨对话协作不断档。
   - 若涉及架构调整、新增环境变量或新踩坑点，必须同步更新 `docs/MAINTENANCE.md`。
3. **提交前必做检查**：
   - 变更源码时，先停掉 `next dev` → 清理 `.next` → 执行 `npm.cmd run build` 确保 TypeScript 与 Next.js 构建零报错后再 commit。
   - 检查 `git status -s`，**严禁**将 `.env`、`.env.local`、`.vercel/`、密钥或临时调试文件提交进仓库。
4. **Commit Message 规范**：
   - `feat(v1.x): ...` 新增核心功能或里程碑版本
   - `fix: ...` 修复缺陷
   - `refactor: ...` 架构或代码重构
   - `style/copy: ...` 界面样式或文案微调
   - `docs: ...` 文档、进度日志、维护手册与数据库脚本更新

---

## 二、产品定位与核心业务红线（不可随意破坏）

- **项目名称**：`RRent`（马来西亚学生二手转租平台，中文版，移动端优先响应式 Web App）
- **正式线上地址**：`https://rrent.vercel.app`
- **覆盖片区**：支持 `UM 附近 (um)`、`Sunway 附近 (sunway)`、`UPM 附近 (upm)`、`UKM 附近 (ukm)`；架构保持在 `src/lib/constants.ts` 与数据库 `CHECK` 约束中可扩展。
- **作者与管理员配置**：
  - 联系作者页（`/contact`）公开展示作者小红书号 `26816585015`（一键复制）与免登录留言板（存入 `feedback_messages`）。
  - 管理员后台（`/admin`）通过数据库函数 `public.is_admin()` 严格校验 JWT 顶层邮箱 `runkunwangray1020@gmail.com`，支持全站房源管控、导出 CSV 与留言箱处理。
- **租期硬约束**：
  - 仅支持 **≤ 1 年（≤ 365 天）** 的学生二手转租。
  - 前端表单校验（`validateLeaseRange`）与 Supabase 数据库 `CHECK (end_date > start_date AND (end_date - start_date) <= 365)` 双重拦截。
- **沟通与隐私安全（方案 A）**：
  - **不建站内聊天通道**，仅支持 **微信 / WhatsApp / 小红书** 三种联系渠道（发布时至少填 1 项）。
  - **浏览免登录**；**发布房源**与**查看联系方式**必须 Google 一键登录。
  - 房源公开信息（`listings`）与隐私联系方式（`listing_contacts`）**严格分离**，匿名接口绝不返回明文联系方式。
  - 每个登录账号**每天最多解锁 10 套不同房源**的联系方式（同一套房源重复查看不扣次数，按马来西亚时区 `Asia/Kuala_Lumpur` 每日 0 点重置），防中介批量扒号。
- **防僵尸贴规则**：
  - 房源默认有效期 **30 天**，到期自动下架；卖家可一键「擦亮续期 (+30 天)」。
  - 卖家一键标记「已转出」或房源过期下架后，**必须立即隐藏/锁死联系方式**。

---

## 三、技术栈、线上资产与关键文件

- **框架**：Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + `lucide-react`
- **云端基础设施（均已跑通上线）**：
  - **GitHub**：`https://github.com/WangRunkun/RRent`（`main` 分支）
  - **Supabase**：项目 `rrent`（Ref: `tibpkmvaoveptswyrcmo`，节点：`ap-southeast-1` 新加坡）— PostgreSQL + RLS + Google OAuth + Storage `listing-images`
  - **Vercel**：项目 `wang-ray/rrent`，正式网址 **`https://rrent.vercel.app`**，已关联 GitHub `main` 分支自动部署，已注入 `Production` & `Preview` 环境变量，已接入 `@vercel/analytics`（流量看板：`https://vercel.com/wang-ray/rrent/analytics`）
- **双模式兼容**：读取 `.env.local`（或 Vercel 环境变量）时运行真实 Supabase 生产模式；缺失密钥时自动降级回本地演示模式。
- **核心文件导航**：
  - `src/app/page.tsx`：首页找房大厅（片区切换、多维筛选）
  - `src/app/listings/[id]/page.tsx`：房源详情页与方案 A 联系方式解锁
  - `src/app/post/page.tsx`：发布 / 编辑房源（含 ≤ 365 天校验、前端压缩上传云图床）
  - `src/app/my-listings/page.tsx`：我的房源管理（已转出、30 天擦亮续期、编辑、删除）
  - `src/app/contact/page.tsx`：联系作者与留言反馈页（小红书 `26816585015` 一键复制 + 免登录留言）
  - `src/app/admin/page.tsx`：站长管理员后台（仅 `runkunwangray1020@gmail.com` 可进，数据看板 + 房源管控 + CSV 导出 + 留言箱）
  - `src/app/privacy/page.tsx`：隐私政策页（`/privacy`，满足 Google OAuth 生产发布要求）
  - `src/app/auth/callback/route.ts` & `src/middleware.ts`：Google OAuth 回调与会话刷新
  - `src/context/RRentContext.tsx`：状态中心、双模式数据读写与方案 A 限流解锁
  - `src/lib/constants.ts`：业务常量（10 次限额、30 天过期、365 天校验、WhatsApp 预设话术链接）
  - `supabase/schema.sql`：完整建表、RLS 安全加固策略、限流 RPC 与云图床权限脚本
  - `docs/MAINTENANCE.md`：架构详解、功能扩展指南、高频 Debug 与发版回滚手册

---

## 四、本地 Windows 开发注意事项（快速避坑）

- 命令行统一使用 **`npm.cmd`**、**`vercel.cmd`**（规避 PowerShell 禁止 `.ps1` 执行策略）。
- 安装依赖显式指定新镜像源：`npm.cmd install --registry=https://registry.npmmirror.com`（规避旧淘宝源过期证书）。
- **禁止在 `next dev` 运行期间并发执行 `next build`**：共用 `.next` 目录会导致开发服 CSS 404；构建后务必清理 `.next` 再重启 `npm.cmd run dev`。
- 更多排查步骤见 `docs/MAINTENANCE.md` 第四节。

---

## 五、任务进度日志与下一步计划（每次任务后更新）

### 已完成记录

#### 2026-12-19 · v0.1 阶段一 MVP 原型与规范建立（Commit `912a938`）
- 完成产品方案、业务流程图、隐私安全时序图及数据库 ER 设计。
- 搭建 Next.js 15 + Tailwind CSS v4 移动端优先中文版 4 大核心页面与 4 张马来西亚公寓实景图，统一全站文案为「学生专属」。
- 初始化 Git 仓库（`main` 分支）并编写 `agent.md`。

#### 2026-12-19 · v0.2 阶段二真实后端接入与安全加固（Commits `d90d6ed`、`10ea3ad`）
- 接入 `@supabase/supabase-js` + `@supabase/ssr`，完成真实 Supabase 数据读写、Google OAuth 回调、前端压缩直传 `listing-images` 云图床与服务端每日 10 次限流 RPC。
- 在 `WangRunkun's Org` 创建新加坡节点 Supabase 项目 `rrent`（`tibpkmvaoveptswyrcmo`），完成建表迁移、RLS 加固（收回 `anon` RPC 权限、合并重复策略）并通过 Advisors 复检。

#### 2026-12-19 · v1.0.0 正式上线、自动部署打通与维护手册完稿（Commits `6b4dcee`、`92b26e3`、`0de1398`、`e060b93`、`daa5d3a` → Tag `v1.0.0`）
- 关联并推送代码至 GitHub `https://github.com/WangRunkun/RRent.git`。
- 配置 Vercel CLI、注入 `Production`/`Preview` 环境变量、关联 `WangRunkun/RRent` `main` 分支开启自动部署，正式上线 **`https://rrent.vercel.app`**。
- 新增隐私政策页 `/privacy`（`src/app/privacy/page.tsx`，Commit `daa5d3a`），完成 Google Cloud OAuth（Public 模式）与 Supabase Auth / URL Configuration 配置，**线上全链路实测跑通**。
- 编写完整维护与 Debug 手册 `docs/MAINTENANCE.md`，全面更新 `README.md` 与 `agent.md`，并打上 `v1.0.0` 正式版本基线标签。

#### 2026-12-19 · 接入 Vercel Web Analytics 网站流量统计
- 安装官方 `@vercel/analytics` 并在 `src/app/layout.tsx` 挂载 `<Analytics />`。
- 线上可在 `https://vercel.com/wang-ray/rrent/analytics` 实时查看独立访客数（Visitors / UV）、页面浏览量（Page Views / PV）、热门房源路径与流量来源。

#### 2026-12-19 · 移动端片区标签精简与全站 UM 文案统一
- 首页片区切换 Tab 改为紧凑单行设计，缩小手机端字号（`text-xs sm:text-sm`），移除「全部房源」上方重复的「全部片区」及各 Tab 冗余小字，移动端排版更清爽。
- 全站所有页面与配置中的「马大」统一替换为 `UM`（`UM 附近`、`UM / Sunway` 等）。

#### 2026-12-19 · 排查中国大陆微信打开被拦截问题并梳理后台查看入口
- 线上库实测核验已有 2 位真实注册用户，整理了 Supabase 数据表/用户/图床与 Vercel Analytics 后台直达查看入口。
- 定位中国用户反馈在微信内打开 `rrent.vercel.app` 出现「微信团队：申请恢复以下网页」的原因：`*.vercel.app` 公共免费域名后缀被微信安全系统大面积连坐风控，且国内网络直连 `*.vercel.app` 与 Google OAuth 登录受限。

#### 2026-12-20 · v1.1.0 升级：新增 UPM/UKM、联系作者留言页与管理员后台
- **学校片区扩展**：在 Supabase（迁移 `v1_1_upm_ukm_feedback_admin`）与前端同步新增 **`UPM 附近`**、**`UKM 附近`** 及其热门公寓列表，首页片区栏改为紧凑自适应折行布局，支持 `UM / Sunway / UPM / UKM` 四校筛选。
- **联系作者（`/contact`）**：新增独立页面，展示作者小红书号 `26816585015`（一键复制）与免登录在线留言板，数据直存 Supabase 新表 `public.feedback_messages`，并在顶部导航、手机底部导航与页脚新增入口。
- **管理员后台（`/admin`）**：基于 Supabase `public.is_admin()`（校验 JWT 顶层邮箱 `runkunwangray1020@gmail.com`）与合并 RLS 策略实现前后端双重鉴权；支持全站数据看板、各校分布、全站房源下架/续期/删除、查看房源联系方式、一键导出 UTF-8 BOM CSV 及留言箱已读/删除管理。

### 规划好的下一步（阶段三：解决国内访问、打磨体验与冷启动推广）

1. **优先解决中国大陆与微信内访问（最影响推广转化）**
   - **购买并绑定独立 `.com` 自定义域名**到 Vercel（约 RM 50/年），彻底摆脱 `*.vercel.app` 被微信风控连坐拦截与国内 DNS 污染；如需微信站长申诉，将验证 `.txt` 放入 `public/` 目录即可通过。
   - **补充「邮箱验证码登录（Email OTP）」**：与 Google 一键登录并存，支持 QQ 邮箱、163 邮箱及学校邮箱，让尚在中国国内且未开代理的准留学生也能正常登录发帖与解锁联系方式。
2. **细节微调（按你体验反馈优先级执行）**
   - 确认是否精简移除登录弹窗与卡片上的「高校邮箱认证标签」（目前普通 Gmail 也可正常登录，但会显示“Google 已登录”标签）。
   - 核查线上 Vercel Deployment Protection 设置，确保外部陌生同学手机点开 `https://rrent.vercel.app` 不会被要求登录 Vercel。
2. **冷启动推广利器（高性价比增长功能）**
   - 在房源详情页增加 **「一键生成小红书/微信群转租海报图」**（自动排版封面图、月租、租期、马大/Sunway 位置与网站二维码），帮转租同学顺手把房源发群，同时给 RRent 带自然流量。
   - 视需要增加「求租板」或更多大马高校片区（如 Taylor's 独立标签、Monash、APU、UPM、UCSI）。
3. **品牌正式化（可选）**
   - 试运营验证有稳定同学发布与找房后，购买 `.com` 域名（约 RM 50/年）并按 `docs/MAINTENANCE.md` 第三节指引绑定到 Vercel 与 Supabase。
