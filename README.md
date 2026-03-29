# Kiro Chinese (Simplified) Language Pack Builder

一个面向 Kiro 的非官方简体中文社区项目。

这个仓库提供两层能力：

- 标准语言包扩展：用 Kiro 可识别的扩展机制完成大部分界面中文化
- 可选增强补丁：补上 Kiro 私有前端中没有走标准语言包机制的英文文案

这不是 Kiro 官方项目，也不附带、也不分发修改后的 Kiro 应用本体。

## 项目定位

适合公开分发和复用的内容：

- 语言包构建脚本
- VSIX 打包脚本
- Kiro 专属中文映射
- 面向本地安装目录执行的增强补丁规则
- 文档、说明和维护方法

不在本仓库分发范围内的内容：

- Kiro 安装包
- 从 Kiro 安装目录中提取出来的私有 bundle
- 已经打好补丁的 Kiro 成品程序

## 功能概览

标准语言包层负责：

- Kiro 底层 VS Code Workbench 中文化
- 兼容 VS Code 的内建扩展中文化
- `kiro.kiroAgent` 中通过 `package.nls.json` 暴露的命令、菜单、视图、标签中文化

增强补丁层负责：

- `kiro.kiro-agent/package.json` 中未外置的英文文本
- Kiro 私有 webview bundle 中写死的英文文案
- 欢迎页、会话面板、Powers、Hooks 等界面的补充汉化

## 平台支持

当前状态：

- `npm run build`：支持 macOS、Windows、Linux
- `npm run package`：支持 macOS、Windows、Linux
- `npm run patch:app`：macOS 已验证；Windows 已补充路径与进程检测逻辑，但尚未在真实 Windows 环境完成实机验证；Linux 取决于你的 Kiro 安装形态

Windows 说明：

- 如果你只需要语言包扩展，Windows 可以用
- 如果你还要用增强补丁，建议先执行 `npm run patch:app:dry`
- 若 Kiro 不在默认路径，请设置 `KIRO_APP_ROOT`
- Windows 常见路径示例：

```powershell
$env:KIRO_APP_ROOT="C:\Users\<你的用户名>\AppData\Local\Programs\Kiro\resources\app"
```

## 快速开始

1. 安装依赖并构建语言包目录

```bash
npm run build
```

2. 打包成可安装的 VSIX

```bash
npm run package
```

3. 可选，预览增强补丁

```bash
npm run patch:app:dry
```

4. 可选，应用增强补丁

```bash
npm run patch:app
```

## 输出目录

- 构建目录：`build/kiro-language-pack-zh-cn`
- VSIX 包：`dist/kiro-language-pack-zh-cn-<版本>.vsix`
- 补丁报告：`build/enhancement-report.json`
- 原文件备份：`backups/`

## 安装与使用

1. 在 Kiro 中安装 `dist/` 下生成的 `.vsix`
2. 重启 Kiro
3. 将显示语言切换为 `zh-cn`
4. 如果仍有残留英文，再考虑执行增强补丁

建议顺序：

1. 先安装语言包
2. 再决定是否应用增强补丁

## 开源与许可

本仓库自身代码和补充翻译按 MIT 许可发布，详见：

- [LICENSE.md](./LICENSE.md)
- [NOTICE.md](./NOTICE.md)
- [DISCLAIMER.md](./DISCLAIMER.md)

额外说明：

- 本项目构建时会复用微软 `microsoft/vscode-loc` 中的简体中文本地化资源，该仓库采用 MIT 许可
- 本项目不声称拥有 Kiro 本体及其私有资源的分发权
- 请不要把修改后的 Kiro 安装目录文件直接打包再分发

## 免责声明

- 本项目为非官方社区汉化方案，与 Kiro 或 AWS 无隶属、无背书关系
- 增强补丁会直接修改本机 Kiro 安装目录中的文件，请先确认风险并保留备份
- Kiro 升级后，部分补丁可能需要重新适配
- 如需对外发布，请优先发布本仓库和脚本，不要发布修改后的 Kiro 程序文件

## 维护原则

当 Kiro 升级后出现新的英文残留，通常只需要：

1. 重新执行 `npm run build`
2. 重新定位新字符串
3. 更新 `src/kiro-package-overrides.json` 或 `src/webview-overrides.json`
4. 再次打包或重新应用补丁

## 文档

完整原理、实现方式、排障和维护说明见：

- [docs/kiro-zh-cn-guide.md](./docs/kiro-zh-cn-guide.md)
