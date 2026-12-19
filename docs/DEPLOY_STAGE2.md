# RRent 阶段二：真实后端接入与免费上线操作清单

代码层的 Supabase 接入、Google OAuth 登录回调、图片云存储上传、方案 A 每日 10 次解锁限流均已开发完成。  
你只需按下面 **4 步** 完成账号申请与密钥配置（全程免费，约 15~20 分钟），即可正式上线给马来西亚学生使用！

---

## 第 1 步：创建 Supabase 项目并一键建表（免费）

1. 打开 [https://supabase.com](https://supabase.com)，使用 GitHub 或 Google 账号登录。
2. 点击 **New Project**：
   * Project name：`rrent`
   * Database Password：设一个强密码自己记好
   * **Region（重要）**：选择 **Southeast Asia (Singapore) `ap-southeast-1`**（离马来西亚最近，打开速度极快）
3. 等待 1~2 分钟项目初始化完成后，进入左侧菜单 **SQL Editor** → **New query**。
4. 把项目里的 `supabase/schema.sql` 全部内容复制粘贴进去，点击 **Run**（看到 `Success` 即一次性建好三张表、RLS 隐私策略、10 次限流 RPC 和图片云存储桶 `listing-images`）。
5. 进入左侧 **Project Settings** → **API**，复制两项备用：
   * `Project URL`（对应 `NEXT_PUBLIC_SUPABASE_URL`）
   * `anon public` key（对应 `NEXT_PUBLIC_SUPABASE_ANON_KEY`）

---

## 第 2 步：申请 Google OAuth 凭证（开启 Google 一键登录）

1. 打开 [Google Cloud Console](https://console.cloud.google.com/)，新建一个项目（如 `RRent`）。
2. 左侧菜单进入 **APIs & Services** → **OAuth consent screen（或 Google Auth Platform）**：
   * User Type 选 **External**，应用名称填 `RRent`，支持邮箱填你的 Gmail，保存即可。
3. 进入 **Credentials** → **Create Credentials** → **OAuth client ID**：
   * Application type 选 **Web application**
   * Name 填 `RRent Web`
   * **Authorized redirect URIs** 填入你的 Supabase 回调地址（在 Supabase → Authentication → Providers → Google 页面能直接一键复制）：
     `https://<你的项目ref>.supabase.co/auth/v1/callback`
4. 创建后复制 **Client ID** 和 **Client Secret**。
5. 回到 Supabase → **Authentication** → **Providers** → **Google**：
   * 打开 Enable 开关，粘贴刚才的 Client ID 和 Client Secret 并保存。
6. 在 Supabase → **Authentication** → **URL Configuration**：
   * **Site URL**：本地测试阶段填 `http://localhost:3000`；部署到 Vercel 后改成你的 Vercel 网址（如 `https://rrent.vercel.app` 或你的 `.com` 域名）。
   * **Redirect URLs** 里添加：
     * `http://localhost:3000/auth/callback`
     * `https://*.vercel.app/auth/callback`
     * （如以后买了域名，再加 `https://你的域名.com/auth/callback`）

---

## 第 3 步：本地联调测试（可选，推荐先试一次）

1. 在 `d:\RRent` 目录复制 `.env.example` 为 `.env.local`，填入第 1 步的两个密钥。
2. 重启本地服务（`npm.cmd run dev`），打开 `http://localhost:3000`：
   * 点击「登录」会直接跳转真实 Google 登录页；
   * 发布一套房源、上传真实图片、再退出/换号解锁联系方式，确认数据已进入 Supabase 的 `listings` / `listing_contacts` 表。

---

## 第 4 步：推送到 GitHub 并免费部署到 Vercel

1. 在 [GitHub](https://github.com/new) 新建一个仓库（例如 `rrent`，Private 或 Public 均可）。
2. 在本地 `d:\RRent` 目录关联远程并推送（把 `<你的用户名>` 换成你的 GitHub 用户名）：
   ```powershell
   git remote add origin https://github.com/<你的用户名>/rrent.git
   git push -u origin main
   ```
3. 打开 [https://vercel.com](https://vercel.com)，用 GitHub 登录 → **Add New Project** → 导入 `rrent` 仓库。
4. 在 **Environment Variables** 中添加两个环境变量：
   * `NEXT_PUBLIC_SUPABASE_URL`
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. 点击 **Deploy**，约 1 分钟后即可拿到你的免费 HTTPS 网址（`https://xxx.vercel.app`），直接发到微信群 / WhatsApp / 小红书测试！
6. （可选）回到第 2 步第 6 点，把 Supabase 的 **Site URL** 改成你的 Vercel 线上网址，这样线上 Google 登录就能顺利跳回网站。
