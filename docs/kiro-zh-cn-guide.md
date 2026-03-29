# Kiro 简体中文语言包与增强补丁说明

这份文档写给两类人：

- 想直接把 Kiro 换成中文来用的人
- 准备继续维护这套汉化方案的人

先说结论。这个项目不是单一的“汉化包”，而是两部分一起工作：

- 一套标准语言包扩展
- 一套可选的增强补丁

之所以拆成这样，不是为了复杂，而是 Kiro 目前的文本来源本来就分成两层。能走标准机制的，尽量按标准机制来；标准机制碰不到的，再用补丁去补。

## 背景

Kiro 的底层还是 VS Code 这一套，因此 Workbench 和很多内建扩展的本地化机制也沿用了下来。对这部分内容，最稳妥的办法就是直接使用兼容的语言包。

问题在于，Kiro 自己的私有扩展和部分前端页面里，还有一些文本没有通过 `package.nls.json` 或 `vscode.l10n` 暴露出来。这些字符串普通语言包是碰不到的。它们通常直接写在：

- `package.json`
- 前端 webview 的打包产物
- 私有页面的前端 bundle

所以如果只做语言包，覆盖面会很大，但不会彻底；如果只靠直接改应用文件，又很难维护，也不利于跟版本走。

这个仓库的思路就是把两件事分开处理：

- 标准部分走扩展
- 私有缺口走补丁

## 这套方案到底覆盖了什么

### 语言包扩展负责的部分

这部分是“正常做法”，优先级最高。

主要覆盖：

- Kiro 底层 Workbench
- 兼容 VS Code 的内建扩展
- `kiro.kiroAgent` 中已经走 `package.nls.json` 的命令、视图、菜单、标题和欢迎文案

换句话说，只要一段文本已经被 Kiro 暴露给语言包机制，这一层就能接住。

### 增强补丁负责的部分

这部分是补位，不是主路径。

主要处理两类情况：

- `kiro.kiro-agent/package.json` 里没有外置出去的英文
- Kiro 私有前端 bundle 中直接写死的英文

例如欢迎页、Powers、Hooks、右侧会话面板这种页面，经常会出现“主程序已经中文了，但局部还留着几块英文”的情况。这些通常就是补丁层的工作。

## 为什么不能只靠语言包

原因很简单。标准语言包只会处理应用愿意交给它处理的字符串。

如果一段文案没有被外置出来，而是直接写死在前端代码里，那么语言包扩展是无能为力的。不是翻译没写，而是机制上根本进不去。

这也是为什么这个项目会同时提供：

- `npm run build`
- `npm run patch:app`

前者生成标准语言包，后者处理剩下那部分私有文本。

## 项目结构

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

几个关键文件的作用如下。

`src/kiro-package-translations.json`

- 存放 `kiro.kiroAgent/package.nls.json` 对应的中文翻译

`src/kiro-package-overrides.json`

- 存放 `kiro.kiro-agent/package.json` 里那些没有外置的文本覆盖规则

`src/webview-overrides.json`

- 存放私有前端 bundle 的精确替换规则

`scripts/build-language-pack.mjs`

- 读取当前本机 Kiro 版本
- 拉取适配的 `vscode-loc` 简体中文资源
- 生成 Kiro 可安装的语言包扩展目录

`scripts/package-extension.mjs`

- 在构建完成后调用 `vsce` 打包出 `.vsix`

`scripts/apply-kiro-enhancements.mjs`

- 对本机 Kiro 安装目录应用增强补丁
- 自动生成备份
- 输出补丁报告

## 工作方式

### 1. 构建语言包

执行：

```bash
npm run build
```

这一步会做几件事：

- 找到本机 Kiro 的 `resources/app`
- 读取 Kiro 当前版本和底层 `vsCodeVersion`
- 去 `microsoft/vscode-loc` 找最接近的简体中文资源
- 复制当前 Kiro 真正能用到的翻译文件
- 追加一份 `kiro.kiroAgent` 的中文翻译

输出目录在：

```text
build/kiro-language-pack-zh-cn
```

### 2. 打包 VSIX

执行：

```bash
npm run package
```

这一步会重新构建一次，然后调用 `@vscode/vsce` 打包，产出：

```text
dist/kiro-language-pack-zh-cn-<版本>.vsix
```

### 3. 安装语言包

在 Kiro 中从 VSIX 安装扩展，然后重启，最后把显示语言切到 `zh-cn`。

只做这一步，通常已经能覆盖绝大多数主界面内容。

### 4. 预览增强补丁

如果安装语言包后还有残留英文，先执行：

```bash
npm run patch:app:dry
```

这一步不会改文件，只会告诉你：

- 会改哪些文件
- 每个文件预计命中多少处

报告会写到：

```text
build/enhancement-report.json
```

### 5. 应用增强补丁

确认没问题之后再执行：

```bash
npm run patch:app
```

脚本会先备份，再写入修改。备份目录在：

```text
backups/
```

## 推荐使用顺序

实际使用里，建议按下面的顺序来：

1. `npm run build`
2. `npm run package`
3. 在 Kiro 里安装 VSIX
4. 重启并切换到 `zh-cn`
5. 如果还有明显英文，再执行 `npm run patch:app:dry`
6. 确认后再执行 `npm run patch:app`

这么做的好处是，先吃到稳定的标准机制，再决定要不要改安装目录里的私有文件。

## 当前覆盖到什么程度

以当前维护的版本为准，这个项目已经补到了下面这些范围：

- `kiro.kiroAgent` 的 `package.nls` 文本
- `package.json` 中一部分未外置的标题和欢迎文案
- Powers 相关页面
- Hooks 编辑器
- 欢迎页
- 右侧会话选择面板

这意味着日常使用里最容易看到的英文残留，大多已经被纳入了规则。

## 为什么文档里不写“100% 完整汉化”

因为这句话说出来不负责。

更现实的说法应该是：

- 对当前已适配的 Kiro 版本，这套方案已经覆盖了绝大部分用户可见界面
- 只要 Kiro 后续升级并新增私有字符串，就还需要继续补规则

问题不在翻译能力，而在于上游产品本身还在变，而且其中一部分页面没有把文本外置出来。

所以这个项目追求的是“可维护地尽量完整”，而不是一次性拍胸口说永远 100%。

## 升级 Kiro 后怎么维护

一般就是下面这个流程：

1. 升级 Kiro
2. 重新执行 `npm run build`
3. 安装新的语言包，看看还有哪些英文残留
4. 如果是标准机制里的缺口，补 `src/kiro-package-translations.json`
5. 如果是 `package.json` 里的文本，补 `src/kiro-package-overrides.json`
6. 如果是私有前端 bundle，补 `src/webview-overrides.json`

建议新增 webview 替换规则时尽量保持“精确字符串替换”，不要做过宽的关键词替换。之前已经踩过一次坑，像 `Install` 这种通用词，如果直接全局替换，很容易把变量名一起改坏。

## 平台说明

目前更准确的说法如下。

语言包构建和 VSIX 打包：

- macOS 可用
- Windows 可用
- Linux 理论可用，前提是你的 Kiro 安装结构符合脚本预期

增强补丁：

- macOS 已验证
- Windows 已补充默认路径与进程检测逻辑，但还没有完整实机回归
- Linux 是否可用，取决于你的安装路径和文件权限

Windows 常见安装路径可以手动指定：

```powershell
$env:KIRO_APP_ROOT="C:\Users\<你的用户名>\AppData\Local\Programs\Kiro\resources\app"
```

如果不设置，脚本会先尝试常见默认路径。

## 风险和边界

### 语言包层

这部分风险很低，因为它本质上就是 Kiro 能识别的扩展。

### 增强补丁层

这部分需要额外注意，因为它会直接改本机安装目录里的文件。

你需要知道：

- Kiro 升级后补丁可能失效
- 重新安装 Kiro 后通常需要重新补一次
- 某些平台可能会对运行中的应用文件加锁
- 个别平台上修改应用包体可能影响签名或完整性校验

所以补丁层一直都应该被看作“可选增强”，而不是默认必做步骤。

## 常见问题

### 找不到 Kiro 安装目录

请手动指定 `KIRO_APP_ROOT`，它应该指向 Kiro 的 `resources/app` 目录。

macOS 例子：

```bash
export KIRO_APP_ROOT="/Applications/Kiro.app/Contents/Resources/app"
```

Windows 例子：

```powershell
$env:KIRO_APP_ROOT="C:\Users\<你的用户名>\AppData\Local\Programs\Kiro\resources\app"
```

### 打包失败

`npm run package` 依赖 `npx` 拉起 `@vscode/vsce`。常见原因通常不是脚本本身，而是环境问题，比如：

- Node 版本过低
- 无法访问 npm
- 无法访问 GitHub 上的 `microsoft/vscode-loc`

### 安装后还是有英文

优先按这个顺序排查：

1. VSIX 是否真的安装成功
2. Kiro 是否已经重启
3. 显示语言是否已经切到 `zh-cn`
4. 剩余英文是否集中在私有页面

如果英文主要出现在欢迎页、Powers、Hooks、右侧会话面板之类的位置，通常就该看增强补丁这一层了。

### Kiro 正在运行，补丁打不上

先完全退出 Kiro，再执行：

```bash
npm run patch:app
```

如果程序还在运行，操作系统可能会拒绝写入正在使用的前端 bundle。