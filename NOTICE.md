本项目是一个面向 Kiro 的非官方社区汉化构建器。

## 第三方资源

本项目在构建语言包时会拉取并重组微软开源仓库 `microsoft/vscode-loc` 中的 VS Code 简体中文本地化资源。

- 来源仓库：[microsoft/vscode-loc](https://github.com/microsoft/vscode-loc)
- 许可证：MIT

本项目自身新增内容包括：

- Kiro 专属翻译映射
- 语言包构建脚本
- VSIX 打包脚本
- 增强补丁脚本
- 配套文档

上述新增内容按本仓库的 MIT 许可发布。

## 分发边界

本仓库不包含、也不授权分发以下内容：

- Kiro 应用安装包
- Kiro 私有前端 bundle 的再打包副本
- 已经修改完成的 Kiro 程序文件

如果你要公开分享本项目，请分享本仓库源码、脚本和说明文档，而不是分享修改后的 Kiro 安装目录。
