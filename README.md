# RRent · 马来西亚学生二手转租平台

> **正式线上地址**：https://rrent.vercel.app  
> **GitHub 仓库**：https://github.com/WangRunkun/RRent  
> **当前版本**：`v1.1.0`（支持 UM/Sunway/UPM/UKM、联系作者留言板与站长管理后台）

专为马来西亚学生打造的中文二手房转租信息撮合平台（移动端优先响应式 Web App），聚焦 **1 年内短租/转租**，无站内冗余聊天，采用**方案 A 隐私保护直连**。

---

## 核心功能特性

- **按学校片区精准筛选**：
  - 覆盖 **UM 附近**、**Sunway 附近**、**UPM 附近**、**UKM 附近** 四大高校片区，内置各校热门公寓快捷标签。
  - 支持按 **房型**、**租期长度（1~3月 / 3~6月 / 6~12月）**、**月租区间（RM）**、**性别要求** 与 **排序方式** 组合筛选。
- **联系作者与管理员后台**：
  - 独立「联系作者」页（`/contact`）：展示作者小红书号并支持免登录在线留言。
  - 独立「管理员后台」（`/admin`）：仅限管理员邮箱登录访问，支持数据看板、全站房源管控、一键导出 CSV（Excel 友好）与作者留言箱管理。
- **租期红线双重校验（≤ 1 年）**：
  - 严格限制仅允许发布 **≤ 365 天** 的学生二手转租；前端表单实时校验 + PostgreSQL `CHECK` 约束双重拦截。
- **方案 A 隐私保护与防中介扒号**：
  - **浏览免登录**：任何人点开链接即可直接浏览图片、租金、租期、房东同意情况与介绍。
  - **隐私独立拆表 + RLS**：联系方式独立存于 `listing_contacts` 表，匿名请求绝不返回明文。
  - **Google 一键登录解锁 + 每日 10 次限流**：查看 **微信 / WhatsApp / 小红书** 需 Google 一键登录，每人每天（按马来西亚时间 0 点重置）最多解锁 **10 套** 不同房源（同一套重复查看不扣次数）。
  - **高转化直连**：WhatsApp 一键跳转并自动预填询问话术，微信号与小红书号一键复制。
- **防僵尸房源机制**：
  - 支持「我的房源」管理、编辑、一键 **「标记已转出」**（自动从首页下架并**立即锁死联系方式**）。
  - 默认 **30 天** 自动过期下架，支持卖家一键 **「擦亮续期 (+30 天)」**。
- **真实云图床压缩上传**：
  - 手机选图前端自动 Canvas 压缩后直传 Supabase Storage（`listing-images`），节省流量且加载极快。

---

## 技术栈

- **前端 & 全栈框架**：Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + `lucide-react`
- **后端 & 云服务**：
  - **Supabase**（Singapore `ap-southeast-1` 节点）：PostgreSQL + Row Level Security + Google OAuth + Storage
  - **Vercel**：生产托管 + 绑定 GitHub `main` 分支自动构建部署

---

## 本地快速启动

```powershell
# 1. 安装依赖（如本机存在旧淘宝镜像证书过期问题，请指定 npmmirror）
npm.cmd install --registry=https://registry.npmmirror.com

# 2. （可选）配置环境变量连接真实 Supabase；不配置则自动运行在本地演示模式
Copy-Item .env.example .env.local
# 编辑 .env.local 填入 NEXT_PUBLIC_SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_ANON_KEY

# 3. 启动本地开发服务器
npm.cmd run dev
```

打开 http://localhost:3000 即可访问。

> ⚠️ **Windows 开发提示**：本机 PowerShell 执行策略禁止 `.ps1` 脚本时，请统一使用 `npm.cmd`、`vercel.cmd`；且切勿在 `next dev` 运行时并发执行 `next build`（详见维护手册）。

---

## 项目文档索引

- **[agent.md](./agent.md)**：AI Agent 与开发者协作规范、Git 提交铁律、核心业务红线与阶段进度日志。
- **[docs/MAINTENANCE.md](./docs/MAINTENANCE.md)**：完整的代码维护、架构地图、功能扩展、高频故障 Debug 与发版回滚手册。
- **[docs/DEPLOY_STAGE2.md](./docs/DEPLOY_STAGE2.md)**：Supabase、Google OAuth 与 Vercel 从零部署配置清单。
- **[supabase/schema.sql](./supabase/schema.sql)**：数据库建表、RLS 策略、每日 10 次限流 RPC 与云图床权限一键脚本。
