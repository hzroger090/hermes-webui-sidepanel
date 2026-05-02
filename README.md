# Hermes WebUI 技能侧边栏

> 为 [Hermes Agent](https://github.com/NousResearch/hermes-agent) 的 nesquena WebUI 添加右侧可折叠命令与技能侧边栏。

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

## 功能

- **内置命令** — 31 个 Hermes 内置命令（/new, /stop, /model, /compress…），按分类分组
- **技能列表** — 全部已安装技能（100+），按 22 个分类分组
- **实时搜索** — 搜索命令名、技能名、描述
- **一键调用** — 点击 → 自动填入聊天框
- **参数表单** — 支持 string/select/bool 三种控件的技能参数表单
- **全部中文化** — 分类名、命令描述、技能描述全覆盖
- **快捷键** — `Ctrl+Shift+S` 切换，`ESC` 关闭
- **宽度拖拽** — 左侧边缘拖拽调整（220–420px）

## 截图

```
┌─────────────────────────────┬──┐
│  Hermes 聊天区              │⚡│ 命令与技能
│                             │  │ ┌──────────────────┐
│                             │  │ │ 搜索命令和技能…  │
│                             │  │ ├──────────────────┤
│                             │  │ │ 命令 (31)        │
│                             │  │ │ ▶ 会话控制  15   │
│                             │  │ │   · new          │
│                             │  │ │   · stop         │
│                             │  │ │ ▶ 配置      7    │
│                             │  │ ├──────────────────┤
│                             │  │ │ 技能 (117)       │
│                             │  │ │ ▶ AI自主代理 5  │
│                             │  │ │   · claude-code  │
└─────────────────────────────┴──┘
```

## 快速开始

```bash
git clone https://github.com/roger/workspace1/hermes-webui-sidepanel.git
cd hermes-webui-sidepanel
python3 install-sidepanel.py
```

安装脚本自动完成：
1. 写入 `sidepanel.js` / `sidepanel.css` 到 WebUI 目录
2. 注入 `index.html` 引用
3. 注入 `routes.py` 的 params 提取函数
4. 重启 WebUI 并健康检查

详见 [INSTALL.md](INSTALL.md)。

## 目录结构

```
hermes-webui-sidepanel/
├── install-sidepanel.py          # 一键安装/卸载脚本
├── reapply-sidepanel-patches.py  # WebUI 升级后恢复脚本
├── sidepanel.js                  # 主逻辑（742 行）
├── sidepanel.css                 # 样式（361 行）
├── INSTALL.md                    # 详细安装文档
└── README.md                     # 本文件
```

## 给技能添加参数表单

在 SKILL.md 的 YAML frontmatter 中添加 `params:`：

```yaml
params:
  - name: model
    type: select
    options: [sonnet, opus, haiku]
    description: "Claude model"
    default: sonnet
  - name: max_turns
    type: string
    description: "Maximum turns"
    default: "10"
  - name: skip_permissions
    type: bool
    description: "Skip prompts"
    default: false
```

## 升级恢复

WebUI 升级（`git pull`）会还原 `index.html` 和 `routes.py`，导致侧边栏失效。

```bash
python3 reapply-sidepanel-patches.py
```

## 兼容性

- Hermes Agent v0.x+
- nesquena/hermes-webui
- Chrome / Edge / Firefox

## License

MIT
