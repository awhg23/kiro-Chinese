# Kiro 汉化扩展与增强补丁讲解

## 1. 你会得到什么

这个项目不是单纯塞给你一份翻译文件，而是把 Kiro 汉化拆成了两层能力：

1. 标准语言包扩展
2. 可选增强补丁

这样做的原因很直接：Kiro 继承了 VS Code 的语言包机制，但它自己的私有扩展里仍然有一部分界面文案没有完全走这个机制。如果只做普通扩展，能覆盖大部分界面，但做不到你要的“尽量完整”；如果只改应用文件，又会很难跟版本同步。所以这里采用“双层方案”。

## 2. 原理讲清楚

### 2.1 Kiro 为什么能吃 VS Code 语言包

我直接检查了本机安装的 Kiro：

- Kiro 的 `product.json` 指向的是 Open VSX 扩展体系
- Kiro 的 `vsCodeVersion` 当前是 `1.107.1`
- 它的大多数内置扩展 ID 仍然是 `vscode.*`
- 它自己的核心 Agent 扩展 ID 是 `kiro.kiroAgent`

这意味着：

- VS Code 官方简体中文语言包里的大部分翻译资源，Kiro 可以直接复用
- 我们只需要额外给 `kiro.kiroAgent` 补一份中文翻译

### 2.2 标准语言包能覆盖哪些东西

标准语言包擅长翻译两类内容：

1. Workbench 主程序字符串
2. 扩展里通过 `package.nls.json` 或 `vscode.l10n` 暴露出来的字符串

在这个项目里，`npm run build` 会做几件事：

1. 读取本机 Kiro 版本与 `vsCodeVersion`
2. 去 `microsoft/vscode-loc` 找最接近当前 Kiro 基座版本的简体中文资源
3. 只复制当前 Kiro 真正会用到的翻译文件
4. 追加一份 `kiro.kiroAgent.i18n.json`
5. 生成一个新的、可安装的 Kiro 简中语言包扩展

### 2.3 为什么还要有增强补丁

因为 Kiro 私有扩展里还有两类字符串不会被普通语言包覆盖：

1. `package.json` 中直接写死的英文标题、欢迎文案、命令文本
2. webview 前端 bundle 里直接写死的英文文案

比如：

- `Focus Chat Input`
- `Start new chat session`
- `Add Custom Power`
- `Third-party powers disclaimer`

这些字符串如果没有外置到 `package.nls.json` 或 `l10n bundle`，普通语言包扩展根本碰不到。

所以这个项目提供了 `npm run patch:app`：

- 它会先给 Kiro 原文件做备份
- 再对 `kiro.kiro-agent/package.json` 做结构化改写
- 再对几个关键 webview bundle 做精确字符串替换

这就是“为什么要双层”的核心原因。

## 3. 项目结构

```text
.
├── docs/
│   └── kiro-zh-cn-guide.md
├── scripts/
│   ├── apply-kiro-enhancements.mjs
│   ├── build-language-pack.mjs
│   ├── lib.mjs
│   └── package-extension.mjs
├── src/
│   ├── kiro-package-overrides.json
│   ├── kiro-package-translations.json
│   └── webview-overrides.json
├── DISCLAIMER.md
├── NOTICE.md
├── README.md
└── package.json
```

关键文件说明：

- `src/kiro-package-translations.json`
  负责 `kiro.kiroAgent/package.nls.json` 那一层的标准翻译。

- `src/kiro-package-overrides.json`
  负责 Kiro 私有扩展 `package.json` 里没有外置的英文文本。

- `src/webview-overrides.json`
  负责当前已经定位到的私有前端英文文案替换。

- `scripts/build-language-pack.mjs`
  负责生成真正的语言包扩展目录。

- `scripts/package-extension.mjs`
  负责把生成目录打包成 `.vsix`。

- `scripts/apply-kiro-enhancements.mjs`
  负责对 Kiro 安装目录应用可选增强补丁。

## 4. 使用方式

### 4.0 平台支持说明

当前更准确的说法是：

- 语言包构建与 VSIX 打包：macOS、Windows、Linux 都可以使用
- 增强补丁：macOS 已验证；Windows 已加入默认路径与进程检测支持，但仍建议先 dry-run，再在真实环境中验证；Linux 取决于你的 Kiro 安装方式

如果你在 Windows 上使用，常见安装路径可以通过下面的环境变量显式指定：

```powershell
$env:KIRO_APP_ROOT="C:\Users\<你的用户名>\AppData\Local\Programs\Kiro\resources\app"
```

### 4.1 构建语言包目录

```bash
npm run build
```

这一步会输出：

- `build/kiro-language-pack-zh-cn/package.json`
- `build/kiro-language-pack-zh-cn/translations/...`
- `build/kiro-language-pack-zh-cn/build-report.json`

如果构建成功，说明语言包扩展骨架已经可用。

### 4.2 打包成 VSIX

```bash
npm run package
```

这一步会自动：

1. 重新构建
2. 用 `@vscode/vsce` 打包
3. 产出 `dist/kiro-language-pack-zh-cn-<版本>.vsix`

### 4.3 在 Kiro 里安装

你可以在 Kiro 中使用“从 VSIX 安装扩展”的方式安装：

1. 打开 Kiro
2. 打开扩展视图
3. 选择“Install from VSIX...”或对应的本地安装入口
4. 选择 `dist/kiro-language-pack-zh-cn-<版本>.vsix`
5. 安装完成后重启 Kiro
6. 使用 `Configure Display Language` 或显示语言相关入口切到 `zh-cn`

如果你的 Kiro 已经自动识别到新语言包，重启后通常就能看到中文界面。

### 4.4 预览增强补丁

```bash
npm run patch:app:dry
```

它不会改文件，只会输出：

- 将要改哪些文件
- 每个文件会替换多少处
- 报告写到 `build/enhancement-report.json`

### 4.5 应用增强补丁

```bash
npm run patch:app
```

这一步会：

1. 在 `backups/` 下创建备份
2. 修改 Kiro 安装目录中的私有扩展文件
3. 输出补丁报告

建议顺序是：

1. 先安装语言包扩展
2. 再决定是否应用增强补丁

## 5. 两层方案分别覆盖什么

### 5.1 语言包扩展覆盖

- 主程序 Workbench 中文
- VS Code 兼容内置扩展中文
- Kiro 私有扩展中通过 `package.nls.json` 暴露的：
  - 命令名
  - 视图名
  - 标签名
  - MCP 欢迎文案
  - 规格导航按钮
  - 钩子、Steering、Powers 等入口标题

### 5.2 增强补丁覆盖

- Kiro 私有扩展 `package.json` 中写死的命令标题
- `viewsWelcome` 中写死的欢迎文案
- Powers webview 中写死的按钮和说明文本

## 6. 当前版本已经补到哪一层

当前项目已经补上的重点包括：

- `kiro.kiroAgent` 的 `package.nls` 键全量中文
- MCP、Spec、Steering、Hooks、Powers 相关主入口中文
- Powers 面板里“添加自定义能力包”“检查更新”“第三方免责声明”等关键文案中文
- 空工作区与 Spec/Steering/Hooks 欢迎区中文

## 7. 为什么我说“尽量完整”而不是口头承诺 100%

这里我需要非常坦诚。

从扩展机制上说，只要某段英文没有被 Kiro 公开到语言包接口里，纯扩展就无法百分之百替换。这个项目已经把“官方可覆盖层”和“可安全补丁层”都做进去了，但仍然可能存在以下残余：

- 新版 Kiro 新增的私有 webview 文案
- 被打包压缩后、暂时还没建立替换映射的前端字符串
- Agent 内部工作流提示词、模板文本中并非面向最终界面的英语

所以更准确的说法是：

- 对当前本机 Kiro `0.11.107` / VS Code `1.107.1`，这个项目已经覆盖了绝大多数用户可见界面
- 若 Kiro 后续升级，新字符串需要再补一次映射

## 8. 版本升级后怎么维护

维护思路也很简单：

1. 升级 Kiro
2. 重新运行 `npm run build`
3. 查看 `build-report.json`
4. 如果发现 Kiro 私有扩展新增了未外置字符串：
   - 加到 `src/kiro-package-overrides.json`
   - 或加到 `src/webview-overrides.json`
5. 重新打包

如果以后 Kiro 把更多字符串迁移进 `package.nls.json` 或 `l10n bundle`，维护成本会进一步下降。

## 9. 风险与注意事项

### 9.1 语言包扩展基本安全

标准语言包扩展本质上是 Kiro 正常识别的扩展形态，风险低，推荐优先使用。

### 9.2 增强补丁是“有收益也有代价”的方案

增强补丁的代价在于它会直接修改 Kiro 安装目录中的文件，因此你需要注意：

- Kiro 更新后补丁可能失效
- 某些平台下修改应用包体可能影响签名或完整性校验
- 如果 Kiro 重新安装，通常需要重新应用补丁
- Windows 上若 Kiro 正在运行，系统可能会锁定正在使用的前端 bundle 文件

所以我建议你把增强补丁视为：

- 为了更完整汉化而启用的可选能力
- 先 dry-run，再决定是否正式应用

## 10. 常见问题

### 10.1 提示找不到 Kiro 安装目录

设置环境变量：

```bash
export KIRO_APP_ROOT="/Applications/Kiro.app/Contents/Resources/app"
```

然后再执行命令。

### 10.2 打包失败

`npm run package` 会通过 `npx` 拉起 `@vscode/vsce`。如果网络受限，你可以先确认：

- Node 版本不低于 20
- 能访问 npm
- 能访问 GitHub 的 `microsoft/vscode-loc`

### 10.3 安装后还是英文

按下面顺序排查：

1. 是否真的安装了生成出来的 `.vsix`
2. 是否重启了 Kiro
3. 是否把显示语言切到了 `zh-cn`
4. 若剩余英文集中在 Powers 或若干私有界面，考虑再应用增强补丁

### 10.4 Kiro 升级后部分中文失效

这是正常现象，通常是 Kiro 私有扩展新增了字符串。处理方式：

1. 重新运行 `npm run build`
2. 重新检查新版本资源
3. 补充 `src/kiro-package-overrides.json` 或 `src/webview-overrides.json`

### 10.5 这个仓库能不能公开发布

可以公开发布，但建议只公开：

- 仓库源码
- 构建脚本
- 补丁规则
- 文档与许可证说明

不建议直接公开分发：

- Kiro 安装包
- 从 Kiro 安装目录拷贝出来的私有 bundle
- 已经打好补丁的 Kiro 程序文件

更稳妥的做法是把这个项目作为“非官方社区汉化构建器”发布，而不是把它包装成 Kiro 官方资源。

## 11. 给使用者的推荐操作顺序

最稳的顺序是：

1. `npm run build`
2. `npm run package`
3. 在 Kiro 中安装 VSIX
4. 重启并切换到 `zh-cn`
5. 如果还想继续把私有界面补齐，再执行 `npm run patch:app:dry`
6. 确认没问题后再执行 `npm run patch:app`

## 12. 总结

这个项目解决的不是“翻几个菜单名”，而是把 Kiro 汉化拆成一个可维护工程：

- 标准层用官方兼容机制，稳
- 增强层补 Kiro 私有缺口，全
- 文稿把原理、构建、安装、维护路线都讲清楚，方便后续接手

如果你后面要继续把更多 Kiro 私有页面彻底补完，最省力的路径就是继续沿用这里的双层结构，而不是回到手工改散文件的方式。
