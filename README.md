# RRent · 马来西亚学生二手转租平台

专为马来西亚学生打造的中文二手房转租信息撮合平台（移动端优先响应式 Web App）。

## 核心特性（阶段一 MVP 已实现）

- **片区精准筛选**：支持按 **马大附近（UM）**、**Sunway 附近** 切换，并内置热门公寓快捷标签（South View、KL Gateway、Sunway Geo、Nadayu 28、D'Latour 等）。
- **租期红线硬校验**：仅面向 1 年内（≤ 365 天）学生二手转租，发布与编辑时前端实时校验，且在 [supabase/schema.sql](./supabase/schema.sql) 中预留数据库层 `CHECK` 约束。
- **方案 A 隐私保护与防中介**：
  - 浏览房源、查看照片、租期、月租与介绍**全程免登录**。
  - 房源公开表与联系方式隐私表严格分离。
  - 查看 **微信 / WhatsApp / 小红书** 联系方式需 Google 一键登录，每人每天最多解锁 **10 套** 不同房源（同一套重复查看不扣次数）。
  - 支持 WhatsApp 自动带入房源询问语一键跳转，微信与小红书号一键复制。
- **防僵尸房源机制**：
  - 支持「我的房源」管理、编辑、一键标记 **「已转出」**（标记后自动隐藏联系方式）。
  - 默认 **30 天** 自动过期下架，支持一键「擦亮续期」。

## 本地启动

```powershell
# 如果本机配置了旧的 npm.taobao.org 镜像，请指定新镜像源安装
npm.cmd install --registry=https://registry.npmmirror.com

# 启动开发服务器
npm.cmd run dev
```

启动后访问 `http://localhost:3000`。

## 阶段二接入 Supabase（已预置建表脚本）

1. 在 [Supabase](https://supabase.com) 创建免费项目，机房选择 **Singapore (`ap-southeast-1`)** 以保证马来西亚访问速度。
2. 在 Supabase SQL Editor 中运行 [supabase/schema.sql](./supabase/schema.sql)，自动创建 `listings`、`listing_contacts`、`contact_unlock_logs` 三张表、RLS 策略及 `unlock_listing_contact` 限流 RPC。
3. 在 Supabase Authentication 中开启 Google OAuth，并将项目推送至 GitHub 后部署到 Vercel。
