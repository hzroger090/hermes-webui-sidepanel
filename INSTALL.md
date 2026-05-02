# Hermes WebUI 技能侧边栏 — 安装文档

> 为 Hermes Agent 的 nesquena WebUI 添加右侧可折叠侧边栏，集成 31 个内置命令 + 全部技能，支持搜索、分类浏览、一键调用和参数化表单，全部中文化。

## 预览

```
┌─────────────────────────────┬──┐
│  Hermes 聊天区              │⚡│ 命令与技能    🔄 ✕
│                             │  │ ┌──────────────────┐
│  有什么可以帮您？           │  │ │ 搜索命令和技能…  │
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
│                             │  │ │   · codex        │
│                             │  │ │ ▶ 创意设计 20   │
└─────────────────────────────┴──┘
```

## 功能

| 功能 | 说明 |
|------|------|
| 内置命令 | 31 个（/new、/stop、/model、/compress…），按分类分组 |
| 技能列表 | 全部已安装技能，按 22 个分类分组 |
| 实时搜索 | 搜索命令名、技能名、描述 |
| 一键调用 | 点击命令/技能 → 自动填入聊天框 |
| 参数表单 | 17 个已标注技能支持 string/select/bool 表单 |
| 全部中文化 | 分类名、命令描述、技能描述 148/148 全覆盖 |
| 快捷键 | Ctrl+Shift+S 切换侧边栏，ESC 关闭 |
| 宽度拖拽 | 左侧边缘拖拽调整宽度（220-420px） |

## 快速安装

```bash
# 一键安装
python3 ~/workspace1/storage/scripts/install-sidepanel.py

# 预览（不修改文件）
python3 ~/workspace1/storage/scripts/install-sidepanel.py --dry-run

# 卸载
python3 ~/workspace1/storage/scripts/install-sidepanel.py --uninstall
```

## 手动安装

如果脚本不可用，按以下步骤手动操作：

### 1. 放置文件

将 `sidepanel.js` 和 `sidepanel.css` 复制到 WebUI 静态目录：

```bash
cp sidepanel.js ~/hermes-webui-nesquena/static/
cp sidepanel.css ~/hermes-webui-nesquena/static/
```

### 2. 修改 index.html

在 `~/hermes-webui-nesquena/static/index.html` 中添加两行：

**CSS 引用**（插入在 xterm CSS 之后）：
```html
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/xterm@5.3.0/css/xterm.css" ...>
  <link rel="stylesheet" href="static/sidepanel.css">
```

**JS 引用**（插入在 panels.js 之后）：
```html
<script src="static/panels.js?v=__WEBUI_VERSION__" defer></script>
<script src="static/sidepanel.js?v=__WEBUI_VERSION__" defer></script>
<script src="static/onboarding.js?v=__WEBUI_VERSION__" defer></script>
```

### 3. 修改 routes.py

在 `~/hermes-webui-nesquena/api/routes.py` 中：

**A. 在 `# ── Skills API (GET) ──` 之前插入函数**：

```python
    # ── Skills helpers ──

    def _inject_params_from_content(data):
        # Extract params list from YAML frontmatter in data['content'].
        # Re-parses raw content to recover params field dropped by skill_view().
        content_ = data.get("content")
        if not content_ or not content_.startswith("---"):
            return
        try:
            parts = content_.split("---", 2)
            if len(parts) < 3:
                return
            import yaml as _yaml
            fm = _yaml.safe_load(parts[1])
            if isinstance(fm, dict) and "params" in fm:
                data["params"] = fm["params"]
        except Exception:
            pass

    # ── Skills API (GET) ──
```

**B. 在 skills/content 端点中调用**（找到 `data["linked_files"] = {}`）：

```python
        if not isinstance(data.get("linked_files"), dict):
            data["linked_files"] = {}
        _inject_params_from_content(data)   # ← 新增
        return j(handler, data)
```

### 4. 重启 WebUI

```bash
systemctl --user restart hermes-web-ui
```

### 5. 验证

```bash
# 检查 API 透出 params
curl -s http://127.0.0.1:8787/api/skills/content?name=claude-code | python3 -c "import sys,json; print(bool(json.load(sys.stdin).get('params')))"
# 应输出: True

# 打开浏览器
# http://127.0.0.1:8787
# 右上角应出现 "⚡ 命令与技能" 侧边栏
```

## 给技能添加参数表单

在 SKILL.md 的 YAML frontmatter 中添加 `params:` 字段：

```yaml
---
name: your-skill
description: "Your skill description"
params:
  - name: param_name
    type: string        # string | select | bool
    description: "参数说明"
    default: "默认值"    # 可选
    required: true      # 可选，默认 false
  - name: choice
    type: select
    options: [选项A, 选项B, 选项C]
    default: 选项A
  - name: flag
    type: bool
    description: "开关选项"
    default: false
---
```

支持三种控件：

| type | 控件 | 示例 |
|------|------|------|
| `string` | 文本输入框 | `model`, `query`, `topic` |
| `select` | 下拉选择框 | `model: [sonnet, opus, haiku]` |
| `bool` | 复选框 | `dangerously_skip_permissions` |

## WebUI 升级后的恢复

每次 `hermes-webui` 升级（`git pull`）会还原 `index.html` 和 `routes.py`，导致侧边栏失效。

**恢复方法**：

```bash
# 方法 1：重新运行安装脚本（推荐）
python3 ~/workspace1/storage/scripts/install-sidepanel.py

# 方法 2：仅修复 index.html 和 routes.py（已有文件不变）
python3 ~/workspace1/storage/scripts/reapply-sidepanel-patches.py
```

## 文件清单

| 文件 | 位置 | 说明 |
|------|------|------|
| `sidepanel.js` | `~/hermes-webui-nesquena/static/` | 主逻辑（742行） |
| `sidepanel.css` | `~/hermes-webui-nesquena/static/` | 样式（361行） |
| `install-sidepanel.py` | `~/workspace1/storage/scripts/` | 安装/卸载脚本 |
| `reapply-sidepanel-patches.py` | `~/workspace1/storage/scripts/` | 升级后恢复脚本 |

## 常见问题

**Q: 侧边栏不显示？**
A: 检查是否运行了安装脚本/手动步骤，确认 `index.html` 中有 `sidepanel.js` 引用，然后刷新浏览器（Ctrl+Shift+R）。

**Q: 参数表单点击后没反应？**
A: 检查 `routes.py` 是否注入了 `_inject_params_from_content` 函数，重启 WebUI 后重试。

**Q: 翻译不完整？**
A: 在 `sidepanel.js` 的 `_ZH` 数组中添加 `[英文前缀, 中文]` 条目即可。新增条目会自动排序。

**Q: 如何重置侧边栏状态？**
A: 在浏览器控制台执行：
```javascript
localStorage.removeItem('hermes-skills-sidebar-visible')
localStorage.removeItem('hermes-skills-sidebar-width')
location.reload()
```
