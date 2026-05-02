/**
 * Hermes Skills Sidebar — one-click skill invocation panel.
 *
 * Adds a floating left sidebar that:
 *   1. Lists all skills grouped by category (fetched from /api/skills).
 *   2. Search / filter in real time.
 *   3. Click → inject /skillname  into the chat composer.
 *   4. Collapsible + resizable + persistent toggle.
 *
 * Designed as an independent module — no changes to core UI logic.
 * Compatible with hermes-webui (nesquena) v0.x+, survives git stash-pop upgrades.
 */
(function () {
  'use strict';

  // ── constants ────────────────────────────────────────────────
  const MIN_WIDTH = 220, MAX_WIDTH = 420, DEFAULT_WIDTH = 280;
  const LS_KEY = 'hermes-skills-sidebar';
  const LS_VISIBLE = LS_KEY + '-visible';
  const LS_WIDTH = LS_KEY + '-width';

  // ── Chinese translations ──────────────────────────────────────
  // Map of [english_prefix, chinese]. Sorted by prefix length desc
  // so longer prefixes match first. Covers commands + skills + categories.
  const _ZH = [
    // -- Categories --
    ["Tools & Skills","工具与技能"], ["Configuration","配置"], ["Session","会话控制"],
    ["Info","信息"], ["autonomous-ai-agents","AI自主代理"], ["creative","创意设计"],
    ["data-science","数据科学"], ["devops","运维部署"], ["email","邮件"],
    ["gaming","游戏"], ["github","GitHub"], ["mcp","MCP协议"], ["media","媒体处理"],
    ["mlops","机器学习"], ["note-taking","笔记"], ["productivity","效率工具"],
    ["red-teaming","红队测试"], ["research","学术研究"], ["smart-home","智能家居"],
    ["social-media","社交媒体"], ["software-development","软件开发"], ["general","通用"],
    // -- Commands --
    ["Toggle fast mode","切换快速模式"],
    ["Toggle gateway runtime-metadata footer on final replies","切换回复底部运行时信息"],
    ["Switch model for this session","切换会话模型"],
    ["Set a predefined personality","设置预设人格"],
    ["Manage reasoning effort and display","管理推理深度与显示"],
    ["Toggle voice mode","切换语音模式"],
    ["Toggle YOLO mode (skip all dangerous command approvals)","切换YOLO模式"],
    ["Upload debug report (system info + logs) and get shareable links","上传调试报告"],
    ["Show available commands","显示可用命令"],
    ["Show usage insights and analytics","显示用量统计"],
    ["Show active profile name and home directory","显示当前配置文件"],
    ["Show token usage and rate limits for the current session","显示Token用量"],
    ["Show active agents and running tasks","显示活跃Agent和任务"],
    ["Run a prompt in the background","后台运行提示"],
    ["Branch the current session (explore a different path)","分支当前会话"],
    ["Manually compress conversation context","手动压缩对话上下文"],
    ["Set a standing goal Hermes works on across turns until achieved","设定持续目标"],
    ["Start a new session (fresh session ID + history)","开启新会话"],
    ["Queue a prompt for the next turn (doesn't interrupt)","排队提示到下一轮"],
    ["Resume a previously-named session","恢复已命名会话"],
    ["Retry the last message (resend to agent)","重试上一条消息"],
    ["List or restore filesystem checkpoints","文件系统检查点"],
    ["Show session info","显示会话信息"],
    ["Inject a message after the next tool call without interrupting","工具调用后注入消息"],
    ["Kill all running background processes","终止所有后台进程"],
    ["Set a title for the current session","设置会话标题"],
    ["Remove the last user/assistant exchange","撤销最后一轮对话"],
    ["Background skill maintenance (status, run, pin, archive)","技能维护"],
    ["Multi-profile collaboration board (tasks, links, comments)","看板协作"],
    ["Reload MCP servers from config","重载MCP服务器"],
    ["Re-scan ~/.hermes/skills/ for newly installed or removed skills","重新扫描技能"],
    // -- Skills --
    ["Exploratory QA of web apps","Web应用探索测试"],
    ["End-of-session knowledge cleanup with OCD-level rigor","会话结束知识清理"],
    ["将当前对话归档到 Obsidian Vault","归档对话到Obsidian"],
    ["Yuanbao (元宝) groups","元宝群组管理"],
    ["Build and operate pipelines for AI agents to autonomously","AI接单流水线"],
    ["Delegate coding to Claude Code CLI","委托Claude Code编码"],
    ["Delegate coding to OpenAI Codex CLI","委托Codex编码"],
    ["Complete guide to using and extending Hermes Agent","Hermes完整指南"],
    ["Delegate coding to OpenCode CLI","委托OpenCode编码"],
    ["Dark-themed SVG architecture/cloud/infra diagrams as HTML","SVG架构图"],
    ["ASCII art: pyfiglet, cowsay, boxes","ASCII艺术"],
    ["ASCII video: convert video/audio to colored ASCII","ASCII视频"],
    ["Knowledge comics (知识漫画)","知识漫画"],
    ["Infographics: 21 layouts x 21 styles","信息图"],
    ["Design one-off HTML artifacts","一次性HTML设计"],
    ["Generate images, video, and audio with ComfyUI","ComfyUI生成"],
    ["Author/validate/export Google's DESIGN.md token spec files","DESIGN.md规范"],
    ["Hand-drawn Excalidraw JSON diagrams","手绘Excalidraw图表"],
    ["花叔Design","花叔Design高保真原型"],
    ["Humanize text: strip AI-isms and add real voice","文本人性化"],
    ["Generate project ideas via creative constraints","创意灵感生成"],
    ["Manim CE animations: 3Blue1Brown math/algo videos","Manim数学动画"],
    ["p5.js sketches: gen art, shaders","p5.js创意编程"],
    ["Pixel art w/ era palettes","像素艺术"],
    ["54 real design systems","设计系统合集"],
    ["Use when building creative browser demos with @chenglou/pretext","pretext创意Demo"],
    ["Throwaway HTML mockups","快速HTML原型"],
    ["Songwriting craft and Suno AI music prompts","歌曲创作"],
    ["Control a running TouchDesigner instance","TouchDesigner控制"],
    ["Iterative Python via live Jupyter kernel","Jupyter实时内核"],
    ["Decomposition playbook + specialist-roster conventions","任务分解手册"],
    ["Pitfalls, examples, and edge cases for Hermes Kanban workers","Kanban工人指南"],
    ["Upgrade, repair, audit, and clean up an OpenClaw installation","OpenClaw维护"],
    ["Systematically diagnose an AI agent gateway's connection health","网关连接诊断"],
    ["Install and configure RTK (Rust Token Killer)","RTK Token压缩"],
    ["Audit and migrate daemon processes from root/system-level","systemd权限加固"],
    ["Manage Telegram bot settings, permissions, commands","Telegram Bot管理"],
    ["Track token usage and costs across AI coding agents","Token成本追踪"],
    ["Webhook subscriptions: event-driven agent runs","Webhook订阅"],
    ["Himalaya CLI: IMAP/SMTP email from terminal","Himalaya终端邮件"],
    ["Host modded Minecraft servers","Minecraft服务器"],
    ["Play Pokemon via headless emulator","宝可梦模拟器"],
    ["Inspect codebases w/ pygount","代码库统计"],
    ["GitHub auth setup: HTTPS tokens","GitHub认证"],
    ["Review PRs: diffs, inline comments","PR审查"],
    ["Create, triage, label, assign GitHub issues","Issue管理"],
    ["GitHub PR lifecycle: branch, commit","PR全流程"],
    ["Clone, create, fork, configure, and manage GitHub repositories","仓库管理"],
    ["MCP client: connect servers, register tools","MCP客户端"],
    ["Search/download GIFs from Tenor","GIF搜索"],
    ["HeartMuLa: Suno-like song generation","HeartMuLa歌曲生成"],
    ["Audio spectrograms/features","音频特征提取"],
    ["Spotify: play, search, queue","Spotify控制"],
    ["YouTube transcripts to summaries","YouTube字幕"],
    ["AudioCraft: MusicGen text-to-music","AudioCraft生成"],
    ["Axolotl: YAML LLM fine-tuning","Axolotl微调"],
    ["DSPy: declarative LM programs","DSPy声明式编程"],
    ["lm-eval-harness: benchmark LLMs","LLM基准评测"],
    ["TRL: SFT, DPO, PPO, GRPO","TRL强化学习"],
    ["HuggingFace hf CLI: search/download/upload","HuggingFace CLI"],
    ["llama.cpp local GGUF inference","llama.cpp推理"],
    ["OBLITERATUS: abliterate LLM refusals","OBLITERATUS"],
    ["Outlines: structured JSON/regex/Pydantic","Outlines结构化"],
    ["SAM: zero-shot image segmentation","SAM分割"],
    ["vLLM: high-throughput LLM serving","vLLM服务"],
    ["Unsloth: 2-5x faster LoRA/QLoRA fine-tuning","Unsloth加速"],
    ["W&B: log ML experiments","W&B实验追踪"],
    ["Read, search, and create notes in the Obsidian vault","Obsidian笔记"],
    ["Airtable REST API via curl","Airtable API"],
    ["Gmail, Calendar, Drive, Docs, Sheets via gws CLI","Google Workspace"],
    ["Linear: manage issues, projects, teams","Linear管理"],
    ["Geocode, POIs, routes, timezones","地图服务"],
    ["Ultra-compressed communication mode","超压缩通信"],
    ["Edit and improve written content","编辑改进文章"],
    ["Get relentlessly interviewed about a plan or design","方案深度拷问"],
    ["Work with Obsidian vaults","Obsidian管理"],
    ["Create new agent skills with proper structure","创建Agent技能"],
    ["Edit PDF text/typos/titles via nano-pdf CLI","PDF编辑"],
    ["Notion API via curl","Notion API"],
    ["Extract text from PDFs/scans","PDF OCR提取"],
    ["Create, read, edit .pptx decks","PowerPoint编辑"],
    ["Jailbreak LLMs: Parseltongue, GODMODE","LLM越狱"],
    ["Search arXiv papers by keyword","arXiv论文搜索"],
    ["Monitor blogs and RSS/Atom feeds","博客监控"],
    ["Karpathy's LLM Wiki","LLM Wiki"],
    ["Query Polymarket: markets, prices","Polymarket"],
    ["Write ML papers for NeurIPS/ICML/ICLR","ML论文写作"],
    ["Control Philips Hue lights","Philips Hue灯控"],
    ["X/Twitter via xurl CLI","X/Twitter操作"],
    ["Evaluate whether an LLM-based conversational agent (OpenClaw","Agent框架评估"],
    ["网站逆向克隆——输入一个 URL","网站逆向克隆"],
    ["Analyze whether an existing system is feature-complete","功能缺口分析"],
    ["Debug and fix Dash/Plotly web dashboard UI issues","Dash UI调试"],
    ["Debug Hermes TUI slash commands","Hermes TUI命令调试"],
    ["Author in-repo SKILL.md","SKILL.md编写"],
    ["Download historical OHLCV data for crypto/stock pairs","OHLCV数据下载"],
    ["Disciplined diagnosis loop for hard bugs","系统诊断循环"],
    ["Grilling session that challenges your plan","方案挑战评审"],
    ["Find deepening opportunities in a codebase","代码架构深化"],
    ["Set up Husky pre-commit hooks with lint-staged","Pre-commit钩子"],
    ["Scaffold per-repo config","仓库配置脚手架"],
    ["Test-driven development with red-green-refactor loop","TDD开发(Matt风格)"],
    ["Break any plan, spec, or PRD into independently-grabbable","计划分解为Issue"],
    ["Turn the current conversation context into a PRD","对话转PRD"],
    ["Triage issues through a state machine","Issue分类"],
    ["Tell the agent to zoom out and give broader context","拉远视角"],
    ["Debug Node.js via --inspect","Node.js调试"],
    ["Plan mode: write markdown plan to .hermes/plans/","计划模式"],
    ["Systematically audit and repair a broken or inherited Python","项目健康检查"],
    ["Debug Python: pdb REPL + debugpy remote","Python调试"],
    ["Systematic backtest methodology for quant trading strategies","量化回测方法论"],
    ["Pre-commit review: security scan, quality gates","提交前审查"],
    ["Throwaway experiments to validate an idea before build","快速验证实验"],
    ["Execute implementation plans via subagent dispatch","子Agent执行"],
    ["4-phase root cause debugging","根因调试"],
    ["TDD: enforce RED-GREEN-REFACTOR","TDD强制执行"],
    ["Write implementation plans: bite-sized tasks","实现计划编写"],
  ];

  // Sort by prefix length descending so longer prefixes match first
  _ZH.sort(function (a, b) { return b[0].length - a[0].length; });

  // Lookup: returns Chinese translation if available, else the original
  function _zh(text) {
    if (!text) return text;
    for (var i = 0; i < _ZH.length; i++) {
      if (text.indexOf(_ZH[i][0]) === 0) return _ZH[i][1];
    }
    return text;
  }

  // ── state ────────────────────────────────────────────────────
  let _skills = [];               // raw skill list from API
  let _commands = [];             // built-in slash commands from /api/commands
  let _visible = _loadBool(LS_VISIBLE, true);
  let _width = _loadNum(LS_WIDTH, DEFAULT_WIDTH);
  let _collapsedCats = new Set();
  let _paramsCache = {};          // {skillName: params[] | null}  lazy-loaded param metadata
  let _activeOverlay = null;      // currently open param form overlay

  // ── DOM refs (created in init) ───────────────────────────────
  let _root, _header, _searchInput, _list, _toggleBtn, _resizeHandle;

  // ── main entry ───────────────────────────────────────────────
  function main() {
    if (document.getElementById('hermes-skills-sidebar')) return; // already mounted
    _buildDom();
    _loadSkills();
    document.addEventListener('keydown', _onGlobalKey);
  }

  // ── build DOM ────────────────────────────────────────────────
  function _buildDom() {
    _root = document.createElement('aside');
    _root.id = 'hermes-skills-sidebar';
    _root.className = 'skills-sidebar' + (_visible ? '' : ' collapsed');
    _root.style.setProperty('--sidebar-width', _width + 'px');

    // header
    _header = document.createElement('div');
    _header.className = 'skills-sidebar-header';
    _header.innerHTML = '<span class="ss-title">⚡ 命令与技能</span>' +
      '<button class="ss-btn" title="刷新" id="ssRefresh">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>' +
      '</button>' +
      '<button class="ss-btn" title="收起侧边栏 (Esc)" id="ssCollapse">' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>' +
      '</button>';
    _header.querySelector('#ssRefresh').onclick = () => { _skills = []; _loadSkills(); };
    _header.querySelector('#ssCollapse').onclick = _toggleVisibility;
    _root.appendChild(_header);

    // search
    const searchWrap = document.createElement('div');
    searchWrap.className = 'skills-sidebar-search';
    _searchInput = document.createElement('input');
    _searchInput.type = 'text';
    _searchInput.placeholder = '搜索命令和技能…';
    _searchInput.oninput = _renderList;
    searchWrap.appendChild(_searchInput);
    _root.appendChild(searchWrap);

    // list
    _list = document.createElement('div');
    _list.className = 'skills-sidebar-list';
    _root.appendChild(_list);

    // resize handle
    _resizeHandle = document.createElement('div');
    _resizeHandle.className = 'skills-sidebar-resize';
    _resizeHandle.addEventListener('mousedown', _startResize);
    _root.appendChild(_resizeHandle);

    // toggle button
    _toggleBtn = document.createElement('button');
    _toggleBtn.className = 'skills-sidebar-toggle';
    _toggleBtn.title = '显示侧边栏';
    _toggleBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>';
    _toggleBtn.onclick = _toggleVisibility;

    document.body.appendChild(_root);
    document.body.appendChild(_toggleBtn);
    _syncToggleBtn();

    // adjust layout margin when sidebar is visible
    _adjustLayout();
  }

  // ── data loading ─────────────────────────────────────────────
  async function _loadSkills() {
    _list.innerHTML = '<div class="ss-hint">加载中…</div>';
    try {
      // Fetch skills and commands in parallel
      const [skillsResp, cmdResp] = await Promise.all([
        fetch('/api/skills', { credentials: 'same-origin' }),
        fetch('/api/commands', { credentials: 'same-origin' })
      ]);
      const skillsData = await skillsResp.json();
      const cmdData = await cmdResp.json();

      _skills = (skillsData.skills || []).filter(function (s) { return s.status !== 'disabled'; });
      _commands = (cmdData.commands || []).filter(function (c) { return !c.cli_only; });
      _renderList();
    } catch (e) {
      _list.innerHTML = '<div class="ss-hint" style="color:var(--accent)">加载失败</div>';
    }
  }

  // ── render ───────────────────────────────────────────────────
  function _renderList() {
    var q = (_searchInput.value || '').toLowerCase();

    _list.innerHTML = '';

    // ── Commands section ──
    var cmdFiltered = q
      ? _commands.filter(function (c) {
          return (c.name || '').toLowerCase().indexOf(q) !== -1 ||
                 (c.description || '').toLowerCase().indexOf(q) !== -1 ||
                 (c.category || '').toLowerCase().indexOf(q) !== -1;
        })
      : _commands;

    if (cmdFiltered.length) {
      _list.appendChild(_renderSectionHeader('命令', cmdFiltered.length));
      _renderGroupedItems(cmdFiltered, 'category', true);
    }

    // ── Skills section ──
    var skillFiltered = q
      ? _skills.filter(function (s) {
          return (s.name || '').toLowerCase().indexOf(q) !== -1 ||
                 (s.description || '').toLowerCase().indexOf(q) !== -1 ||
                 (s.category || '').toLowerCase().indexOf(q) !== -1;
        })
      : _skills;

    if (skillFiltered.length) {
      _list.appendChild(_renderSectionHeader('技能', skillFiltered.length));
      _renderGroupedItems(skillFiltered, 'category', false);
    }

    if (!cmdFiltered.length && !skillFiltered.length) {
      _list.innerHTML = '<div class="ss-hint">没有找到匹配的命令或技能</div>';
    }
  }

  function _renderSectionHeader(title, count) {
    var hdr = document.createElement('div');
    hdr.className = 'ss-section-header';
    hdr.textContent = title + ' (' + count + ')';
    return hdr;
  }

  function _renderGroupedItems(items, groupKey, isCommand) {
    var cats = {};
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var c = item[groupKey] || (isCommand ? 'General' : 'general');
      if (!cats[c]) cats[c] = [];
      cats[c].push(item);
    }

    var catNames = Object.keys(cats).sort();

    for (var ci = 0; ci < catNames.length; ci++) {
      var cat = catNames[ci];
      var catItems = cats[cat];
      var collapsed = _collapsedCats.has(cat);
      var catDiv = document.createElement('div');
      catDiv.className = 'ss-cat';

      // Category header
      var hdr = document.createElement('div');
      hdr.className = 'ss-cat-header';
      var prefix = isCommand ? '' : '';
      hdr.innerHTML = '<span class="cat-chevron" style="' +
        (collapsed ? '' : 'transform:rotate(90deg)') + '">▶</span> ' +
        esc(_zh(cat)) + ' <span class="cat-count">' + catItems.length + '</span>';

      (function (c) {
        hdr.onclick = function () {
          if (_collapsedCats.has(c)) _collapsedCats.delete(c);
          else _collapsedCats.add(c);
          _renderList();
        };
      })(cat);

      catDiv.appendChild(hdr);

      if (!collapsed) {
        var sorted = catItems.sort(function (a, b) { return a.name.localeCompare(b.name); });
        for (var si = 0; si < sorted.length; si++) {
          var item = sorted[si];
          var el = document.createElement('div');
          el.className = 'ss-item';
          var dotClass = isCommand ? 'cmd-dot' : 'skill-dot';
          el.innerHTML = '<span class="' + dotClass + '"></span><span class="skill-name">' +
            esc(item.name) + '</span>';
          el.title = _zh(item.description) || item.name;
          if (isCommand) {
            (function (cmd) {
              el.onclick = function () { _insertCommand('/' + cmd.name); };
            })(item);
          } else {
            (function (skill) {
              el.onclick = function () { _invokeSkill(skill); };
            })(item);
          }
          catDiv.appendChild(el);
        }
      }
      _list.appendChild(catDiv);
    }
  }

  // ── invocation ───────────────────────────────────────────────
  async function _invokeSkill(skill) {
    const params = await _getSkillParams(skill.name);
    if (params && params.length > 0) {
      _showParamForm(skill, params);
    } else {
      _insertCommand('/' + skill.name);
    }
  }

  /**
   * Fetch skill params from /api/skills/content. Cached per skill name.
   * Returns params array or null (no params / fetch failed).
   */
  async function _getSkillParams(name) {
    if (name in _paramsCache) return _paramsCache[name];
    try {
      const resp = await fetch('/api/skills/content?name=' + encodeURIComponent(name),
        { credentials: 'same-origin' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      const params = (data.params && Array.isArray(data.params)) ? data.params : null;
      _paramsCache[name] = params;
      return params;
    } catch (e) {
      _paramsCache[name] = null;
      return null;
    }
  }

  // ── parameter form ───────────────────────────────────────────

  function _showParamForm(skill, params) {
    _closeOverlay();

    const overlay = document.createElement('div');
    overlay.className = 'skills-param-overlay';

    const form = document.createElement('div');
    form.className = 'skills-param-form';

    // header
    let html = '<h3>⚡ /' + esc(skill.name) + '</h3>';
    if (skill.description) html += '<p class="form-desc">' + esc(_zh(skill.description)) + '</p>';
    form.innerHTML = html;

    // fields
    for (const param of params) {
      form.appendChild(_buildFormField(param));
    }

    // command preview
    const preview = document.createElement('div');
    preview.className = 'skills-cmd-preview';
    preview.textContent = _buildCommand(skill.name, params, {});
    form.appendChild(preview);

    // actions
    const actions = document.createElement('div');
    actions.className = 'skills-form-actions';
    actions.innerHTML =
      '<button class="btn-secondary" data-action="cancel">Cancel</button>' +
      '<button class="btn-secondary" data-action="copy">Copy Command</button>' +
      '<button class="btn-primary" data-action="exec">Execute</button>';
    form.appendChild(actions);

    overlay.appendChild(form);
    document.body.appendChild(overlay);
    _activeOverlay = overlay;

    // update preview on any input change
    form.addEventListener('input', function () {
      preview.textContent = _buildCommand(skill.name, params, _collectFormValues(form));
    });

    // close on overlay click (not form click)
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) _closeOverlay();
    });

    // button handlers
    form.querySelector('[data-action="cancel"]').onclick = _closeOverlay;
    form.querySelector('[data-action="copy"]').onclick = function () {
      var cmd = _buildCommand(skill.name, params, _collectFormValues(form));
      navigator.clipboard.writeText(cmd).catch(function () {});
    };
    form.querySelector('[data-action="exec"]').onclick = function () {
      var cmd = _buildCommand(skill.name, params, _collectFormValues(form));
      _insertCommand(cmd);
      _closeOverlay();
    };

    // focus first input
    var first = form.querySelector('input, select, textarea');
    if (first) first.focus();

    document.addEventListener('keydown', _onFormKey);
  }

  function _buildFormField(param) {
    var div = document.createElement('div');
    div.className = 'skills-param-field';

    var label = document.createElement('label');
    label.textContent = param.name;
    if (param.required) {
      var hint = document.createElement('span');
      hint.className = 'field-hint';
      hint.textContent = '(required)';
      label.appendChild(hint);
    }
    if (param.description) label.title = param.description;
    div.appendChild(label);

    var dv = (param.default !== undefined && param.default !== null) ? param.default : '';

    switch (param.type) {
      case 'select':
        var sel = document.createElement('select');
        sel.name = param.name;
        (param.options || []).forEach(function (opt) {
          var o = document.createElement('option');
          o.value = opt;
          o.textContent = opt;
          if (opt === dv) o.selected = true;
          sel.appendChild(o);
        });
        div.appendChild(sel);
        break;

      case 'bool':
        var wrap = document.createElement('label');
        wrap.className = 'ss-toggle';
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.name = param.name;
        cb.checked = !!dv;
        var span = document.createElement('span');
        span.className = 'ss-toggle-label';
        span.textContent = dv ? 'Yes' : 'No';
        cb.addEventListener('change', function () {
          span.textContent = cb.checked ? 'Yes' : 'No';
        });
        wrap.appendChild(cb);
        wrap.appendChild(span);
        div.appendChild(wrap);
        break;

      case 'string':
      default:
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.name = param.name;
        inp.placeholder = param.description || param.name;
        inp.value = String(dv);
        div.appendChild(inp);
        break;
    }

    return div;
  }

  function _buildCommand(name, params, values) {
    var parts = ['/' + name];
    for (var i = 0; i < params.length; i++) {
      var p = params[i];
      var v = values[p.name];
      if (v === undefined || v === null || v === '') continue;
      if (p.type === 'bool') {
        if (v === true || v === 'true') parts.push('--' + p.name);
      } else {
        parts.push('--' + p.name + ' ' + v);
      }
    }
    return parts.join(' ');
  }

  function _collectFormValues(form) {
    var vals = {};
    var els = form.querySelectorAll('input, select, textarea');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.type === 'checkbox') vals[el.name] = el.checked;
      else vals[el.name] = el.value;
    }
    return vals;
  }

  function _closeOverlay() {
    if (_activeOverlay) {
      _activeOverlay.remove();
      _activeOverlay = null;
      document.removeEventListener('keydown', _onFormKey);
    }
  }

  function _onFormKey(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      _closeOverlay();
    }
  }

  /**
   * Insert command text into the composer textarea, then focus it.
   * Tries the standard textarea first (#msg), falls back to the
   * native `<select>` hidden underneath (used by model picker).
   */
  function _insertCommand(text) {
    // The Hermes composer has a <textarea id="msg">
    const ta = document.getElementById('msg');
    if (ta) {
      // Preserve existing text: if user has typed something, append with a space
      const cur = ta.value.trim();
      ta.value = cur ? cur + ' ' + text : text;
      ta.focus();
      // Move cursor to end
      ta.setSelectionRange(ta.value.length, ta.value.length);
      // Dispatch input event so any frameworks pick up the change
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    // Fallback: try to find any visible input/textarea in the composer area
    const composer = document.querySelector('.composer-box');
    if (composer) {
      const input = composer.querySelector('textarea, input[type="text"]');
      if (input) {
        input.value = text;
        input.focus();
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }

  // ── toggle / resize ─────────────────────────────────────────
  function _toggleVisibility() {
    _visible = !_visible;
    _saveBool(LS_VISIBLE, _visible);
    _root.classList.toggle('collapsed', !_visible);
    _syncToggleBtn();
    _adjustLayout();
  }

  function _syncToggleBtn() {
    if (!_toggleBtn) return;
    _toggleBtn.style.display = _visible ? 'none' : '';
    _toggleBtn.querySelector('svg').innerHTML = _visible
      ? '' // hidden, don't care
      : '<polyline points="9 18 15 12 9 6"/>';
    _toggleBtn.title = _visible ? 'Hide Skills sidebar' : 'Show Skills sidebar';
  }

  function _adjustLayout() {
    // The sidebar is position:fixed on the right, so the main layout needs a right margin
    const layout = document.querySelector('.layout');
    if (layout) {
      layout.style.marginRight = _visible ? _width + 'px' : '0';
      layout.style.marginLeft = '0';
      layout.style.transition = 'margin-right 0.2s ease';
    }
  }

  let _resizing = false;
  function _startResize(e) {
    e.preventDefault();
    _resizing = true;
    document.addEventListener('mousemove', _onResize);
    document.addEventListener('mouseup', _stopResize);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }

  function _onResize(e) {
    if (!_resizing) return;
    const w = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, window.innerWidth - e.clientX));
    _width = w;
    _root.style.setProperty('--sidebar-width', w + 'px');
    _adjustLayout();
  }

  function _stopResize() {
    _resizing = false;
    document.removeEventListener('mousemove', _onResize);
    document.removeEventListener('mouseup', _stopResize);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    _saveNum(LS_WIDTH, _width);
  }

  // ── keyboard shortcuts ──────────────────────────────────────
  function _onGlobalKey(e) {
    // Ctrl+Shift+S → toggle sidebar
    if (e.ctrlKey && e.shiftKey && e.key === 'S') {
      e.preventDefault();
      _toggleVisibility();
      return;
    }
    // Esc → close param form first, then collapse sidebar
    if (e.key === 'Escape' && _activeOverlay) {
      _closeOverlay();
      return;
    }
    // Esc → collapse sidebar when search input is NOT focused
    if (e.key === 'Escape' && _visible && document.activeElement !== _searchInput) {
      _toggleVisibility();
    }
  }

  // ── localStorage helpers ────────────────────────────────────
  function _loadBool(key, fallback) {
    try { return localStorage.getItem(key) !== 'false'; }
    catch (_) { return fallback; }
  }
  function _saveBool(key, val) {
    try { localStorage.setItem(key, val ? 'true' : 'false'); } catch (_) {}
  }
  function _loadNum(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? parseInt(v, 10) : fallback; }
    catch (_) { return fallback; }
  }
  function _saveNum(key, val) {
    try { localStorage.setItem(key, String(val)); } catch (_) {}
  }

  // ── tiny util ────────────────────────────────────────────────
  function esc(s) {
    const d = document.createElement('div');
    d.textContent = s || '';
    return d.innerHTML;
  }

  // ── start ────────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    main();
  }
})();
