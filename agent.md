# RRent 项目协作与开发规范（agent.md）

本文档用于指导后续参与本仓库开发与维护的 AI Agent 和开发者，确保产品规则、代码架构、进度日志与 Git 版本历史保持清晰可回溯。

---

## 一、Git 版本管理与进度记录铁律（必须遵守）

1. **每次版本大更新后必须提交一次 `git commit`**：
   - 每完成一个完整阶段（如阶段一 MVP、阶段二接入 Supabase、阶段三上线推广功能）、新增一个核心模块，或进行一次较大范围的重构/改版后，**在验证构建通过后必须立即执行一次 `git commit`**，以防后期维护出错难以回滚。
2. **每次任务结束后必须更新本文件（`agent.md`）**：
   - 在第五节「任务进度日志与下一步计划」中，**总结本次已完成的工作**（含关键文件、配置变更、Git Commit ID），并**写清规划好的下一步计划**，确保跨对话协作不断档。
3. **提交前必做检查**：
   - 执行 `npm.cmd run build` 确保 TypeScript 类型检查与 Next.js 构建零报错后再 commit（注意避开与 `next dev` 并发冲突）。
   - 检查 `git status`，**严禁**将 `.env`、`.env.local`、密钥或临时调试文件提交进仓库。
4. **Commit Message 规范**（简洁清晰，标明版本或改动类型）：
   - `feat(v0.x): ...` 新增核心功能或完成大阶段
   - `fix: ...` 修复缺陷
   - `refactor: ...` 架构或代码重构
   - `style/copy: ...` 界面样式或文案微调
   - `docs: ...` 文档、进度日志与数据库脚本更新

---

## 二、产品定位与核心业务红线（不可随意破坏）

- **项目名称**：`RRent`（马来西亚学生二手转租平台，中文版，移动端优先响应式 Web App）
- **覆盖片区**：首批支持 `马大附近 (um)`、`Sunway 附近 (sunway)`；架构保持在 `src/lib/constants.ts` 中可配置扩展。
- **租期硬约束**：
  - 仅支持 **≤ 1 年（≤ 365 天）** 的学生二手转租。
  - 前端表单校验（`validateLeaseRange`）与 Supabase 数据库 `CHECK (end_date > start_date AND (end_date - start_date) <= 365)` 双重拦截。
- **沟通与隐私安全（方案 A）**：
  - **不建站内聊天通道**，仅支持 **微信 / WhatsApp / 小红书** 三种联系渠道（发布时至少填 1 项）。
  - **浏览免登录**；**发布房源**与**查看联系方式**必须 Google 一键登录。
  - 房源公开信息（`listings`）与隐私联系方式（`listing_contacts`）**严格分离**，未登录接口绝不返回明文联系方式。
  - 每个登录账号**每天最多解锁 10 套不同房源**的联系方式（同一套房源重复查看不扣次数，按马来西亚时区 `Asia/Kuala_Lumpur` 每日 0 点重置），防中介批量扒号。
- **防僵尸贴规则**：
  - 房源默认有效期 **30 天**，到期自动下架；卖家可一键「擦亮续期 (+30 天)」。
  - 卖家一键标记「已转出」或房源过期下架后，**必须立即隐藏/锁死联系方式**。

---

## 三、技术栈与目录结构

- **框架**：Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + `lucide-react`
- **后端与云服务**：
  - **Supabase**（新加坡节点 `ap-southeast-1`，项目 `rrent`，Ref: `tibpkmvaoveptswyrcmo`）：PostgreSQL + RLS + Google OAuth + Storage `listing-images`
  - **Vercel**（项目 `wang-ray/rrent`，正式生产网址 **`https://rrent.vercel.app`**，已注入 Production & Preview 环境变量，已关联 GitHub `WangRunkun/RRent` `main` 分支开启自动部署）
- **双模式兼容**：读取 `.env.local`（或 Vercel 环境变量）时自动运行真实 Supabase 生产模式；缺失密钥时自动降级回本地演示模式。
- **关键目录**：
  - `src/app/page.tsx`：首页找房大厅（马大/Sunway 片区切换、多维筛选）
  - `src/app/listings/[id]/page.tsx`：房源详情页与方案 A 联系方式解锁（含一键复制微信/小红书、WhatsApp 预设话术跳转）
  - `src/app/post/page.tsx`：发布 / 编辑房源（含 ≤ 365 天实时校验、前端压缩上传至 Supabase Storage）
  - `src/app/my-listings/page.tsx`：我的房源管理（已转出、30 天擦亮续期、编辑、删除）
  - `src/app/auth/callback/route.ts`：Supabase Google OAuth 登录回调路由
  - `src/middleware.ts`：Supabase 会话 Cookie 刷新中间件
  - `src/context/RRentContext.tsx`：全局状态、双模式数据读写与方案 A 限流解锁逻辑
  - `src/lib/constants.ts`：业务常量（10 次限额、30 天过期、365 天校验、WhatsApp 链接生成）
  - `supabase/schema.sql`：完整建表、RLS 策略、限流 RPC 与云图床权限脚本
  - `docs/DEPLOY_STAGE2.md`：阶段二配置与上线操作清单

---

## 四、本地 Windows 开发注意事项

- 本机 PowerShell 执行策略禁止运行 `npm.ps1` / `vercel.ps1`，命令行统一使用 **`npm.cmd`**、**`vercel.cmd`**。
- 若安装新依赖遇到旧淘宝镜像 `CERT_HAS_EXPIRED` 报错，显式指定新镜像源：
  `npm.cmd install --registry=https://registry.npmmirror.com`
- **禁止在 `next dev` 运行期间并发执行 `next build`**：两者共用 `.next` 目录，执行 `next build` 会覆写开发服务器的 CSS/JS 静态资源导致页面样式丢失；如已执行构建校验，务必先停掉并清理 `.next` 后再重启 `npm.cmd run dev`。

---

## 五、任务进度日志与下一步计划（每次任务后更新）

### 已完成记录

#### 2026-12-19 · 阶段一 MVP 搭建与初始化（Commit `912a938`）
- 完成产品方案、业务流程图、隐私安全时序图及数据库 ER 设计。
- 搭建 Next.js 15 + Tailwind CSS v4 移动端优先中文版原型，涵盖找房大厅、详情页、发布/编辑页、我的房源管理页 4 大核心页面与 4 张马来西亚公寓实景示例图。
- 落地核心业务红线：马大附近 / Sunway 附近筛选、租期 ≤ 365 天强校验、方案 A 每日 10 次解锁限流、30 天过期自动下架与「已转出」隐藏联系方式。
- 统一全站文案为「学生专属」，初始化 Git 仓库（`main` 分支）并编写 `agent.md`。

#### 2026-12-19 · 阶段二真实后端接入、云端建库与 Vercel CLI 就绪（Commits `d90d6ed`、`10ea3ad`）
- 安装 `@supabase/supabase-js`、`@supabase/ssr`，完成真实 Supabase 数据读写、Google OAuth 回调（`/auth/callback`）、前端图片压缩直传 `listing-images` 云图床、方案 A 服务端限流 RPC 接入，并通过 `npm.cmd run build` 零报错校验。
- 通过 Supabase 插件在 `WangRunkun's Org`（Free 套餐）下创建新加坡节点（`ap-southeast-1`）项目 `rrent`（Ref：`tibpkmvaoveptswyrcmo`），自动执行建表迁移与安全加固（显式收回 `anon` 对 `SECURITY DEFINER` RPC 的调用权、合并重复 SELECT RLS 策略），并通过安全/性能 Advisors 复检。
- 已自动写入本地 `.env.local`（已被 `.gitignore` 忽略，不入库）并重启本地开发服 `http://localhost:3000` 连通线上数据库。
- 全局安装 Vercel CLI `69.5.1` 并完成账号 `2092206586-6960` 的登录授权验证（尚未关联项目或执行部署）。

#### 2026-12-19 · GitHub 远程仓库关联与首次推送
- 已将本地仓库关联至 GitHub 远端 `https://github.com/WangRunkun/RRent.git` 并成功推送 `main` 分支（已核验 `.env.local`、`.next/`、`node_modules/` 均未上传）。

#### 2026-12-19 · Vercel 生产环境首次上线（`https://rrent.vercel.app`）
- 已在 `.gitignore` 中补充忽略 `.vercel` 目录。
- 创建并关联 Vercel 项目 `wang-ray/rrent`，注入 `NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 至 `Production` 和 `Preview` 环境。
- 完成首次生产环境部署（`dpl_8gUuMMnHRMV2PpQorCWFxEAozFRm`，状态 `READY`），正式访问地址：**`https://rrent.vercel.app`**。
- 因 Vercel 账号尚未绑定 GitHub Login Connection，自动触发 GitHub 关联暂待用户授权后执行 `vercel.cmd git connect`。

#### 2026-12-19 · Vercel ↔ GitHub 自动部署打通
- 已在 Vercel 关联 GitHub 仓库 `WangRunkun/RRent`（Production Branch：`main`），并通过 `vercel project inspect` 验证成功；后续每次 `git push origin main` 将自动构建并更新 `https://rrent.vercel.app`。

#### 2026-12-19 · 新增隐私政策页（满足 Google OAuth 生产发布要求）
- 新增 `src/app/privacy/page.tsx`（线上路径 `https://rrent.vercel.app/privacy`），并在全局页脚（`src/app/layout.tsx`）添加「隐私政策」入口，用于完成 Google Auth Platform「品牌塑造」配置并解锁「发布应用」。

### 规划好的下一步（待推进）

1. **配置 Google OAuth（开启真实 Google 一键登录，上线前最后一步）**
   - 在 Google Cloud Console 创建 Web OAuth Client ID，回调 URL 填 `https://tibpkmvaoveptswyrcmo.supabase.co/auth/v1/callback`。
   - 将 Client ID 与 Client Secret 填入 Supabase Dashboard（Authentication → Providers → Google）并启用。
   - 在 Supabase Authentication → URL Configuration 中将 `Site URL` 设为 `https://rrent.vercel.app`，在 `Redirect URLs` 中添加 `https://rrent.vercel.app/auth/callback` 与 `http://localhost:3000/auth/callback`。
2. **线上全流程实测验证**
   - 在 `https://rrent.vercel.app` 用真实 Google 账号实测：登录 → 发布房源（含真实拍照上传云图床、验证 > 1 年租期被拦截）→ 换号测试解锁微信/WhatsApp/小红书与每日 10 次额度扣减 → 测试「标记已转出」后隐藏联系方式。
3. **阶段三按需增强（冷启动推广）**
   - 绑定正式 `.com` 自定义域名；增加「一键生成小红书/微信群转租长图海报」引流工具；按需扩展 APU / UPM / UCSI 等更多大马学校片区。
