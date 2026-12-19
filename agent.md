# RRent 项目协作与开发规范（agent.md）

本文档用于指导后续参与本仓库开发与维护的 AI Agent 和开发者，确保产品规则、代码架构与 Git 版本历史保持清晰可回溯。

---

## 一、Git 版本管理铁律（必须遵守）

1. **每次版本大更新后必须提交一次 `git commit`**：
   - 每完成一个完整阶段（如阶段一 MVP、阶段二接入 Supabase、阶段三上线推广功能）、新增一个核心模块，或进行一次较大范围的重构/改版后，**在验证构建通过后必须立即执行一次 `git commit`**，以防后期维护出错难以回滚。
2. **提交前必做检查**：
   - 执行 `npm.cmd run build` 确保 TypeScript 类型检查与 Next.js 构建零报错后再 commit。
   - 检查 `git status`，禁止将 `.env`、`.env.local`、密钥或临时调试文件提交进仓库。
3. **Commit Message 规范**（简洁清晰，标明版本或改动类型）：
   - `feat(v0.1): ...` 新增核心功能或完成大阶段
   - `fix: ...` 修复缺陷
   - `refactor: ...` 架构或代码重构
   - `style/copy: ...` 界面样式或文案微调
   - `docs: ...` 文档与数据库脚本更新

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
  - 每个登录账号**每天最多解锁 10 套不同房源**的联系方式（同一套房源重复查看不扣次数），防中介批量扒号。
- **防僵尸贴规则**：
  - 房源默认有效期 **30 天**，到期自动下架；卖家可一键「擦亮续期 (+30 天)」。
  - 卖家一键标记「已转出」或房源过期下架后，**必须立即隐藏/锁死联系方式**。

---

## 三、技术栈与目录结构

- **框架**：Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + `lucide-react`
- **阶段一（当前）**：本地状态持久化（`localStorage`）+ 模拟 Google 一键登录 + 内置真实感模拟数据与本地公寓图片，便于快速体验交互。
- **阶段二（已完成代码接入，待填入密钥上线）**：已接入 `@supabase/supabase-js` + `@supabase/ssr`，支持真实 Google OAuth 登录回调（`/auth/callback`）、Supabase 数据库增删改查、Storage `listing-images` 云图床上传及 `unlock_listing_contact` 服务端限流 RPC；未配置 `.env.local` 时自动降级回本地演示模式。上线操作见 `docs/DEPLOY_STAGE2.md`。
- **关键目录**：
  - `src/app/page.tsx`：首页找房大厅（片区切换、多维筛选）
  - `src/app/listings/[id]/page.tsx`：房源详情页与方案 A 联系方式解锁
  - `src/app/post/page.tsx`：发布 / 编辑房源（含 ≤ 365 天校验、前端图片压缩上传）
  - `src/app/my-listings/page.tsx`：我的房源管理（已转出、擦亮续期、编辑、删除）
  - `src/context/RRentContext.tsx`：状态管理与方案 A 解锁限流逻辑
  - `src/lib/constants.ts`：业务常量（10 次限额、30 天过期、365 天租期校验、WhatsApp 预设话术链接生成）
  - `supabase/schema.sql`：阶段二完整数据库建表、RLS 策略与 `unlock_listing_contact` 安全 RPC

---

## 四、本地 Windows 开发注意事项

- 本机 PowerShell 执行策略禁止运行 `npm.ps1`，命令行统一使用 **`npm.cmd`**（如 `npm.cmd run dev`、`npm.cmd run build`）。
- 若安装新依赖遇到旧淘宝镜像 `CERT_HAS_EXPIRED` 报错，显式指定新镜像源：
  `npm.cmd install --registry=https://registry.npmmirror.com`
- **禁止在 `next dev` 运行期间并发执行 `next build`**：两者共用 `.next` 目录，执行 `next build` 会覆写开发服务器的 CSS/JS 静态资源导致页面样式丢失；如已执行构建校验，务必先停掉并清理 `.next` 后再重启 `npm.cmd run dev`。
