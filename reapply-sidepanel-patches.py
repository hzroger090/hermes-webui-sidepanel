#!/usr/bin/env python3
"""
Reapply sidepanel patches to hermes-webui after git upgrade.

Problem: index.html and routes.py are git-tracked files.  git pull reverts them.
This script re-applies the two critical changes:

  1. index.html  — inject <link> + <script> for sidepanel.js/css
  2. routes.py   — inject _inject_params_from_content + call site

Usage:
  python3 reapply-sidepanel-patches.py [--dry-run]
"""

import sys
from pathlib import Path

WEBUI_DIR = Path("/home/roger/hermes-webui-nesquena")
INDEX = WEBUI_DIR / "static" / "index.html"
ROUTES = WEBUI_DIR / "api" / "routes.py"

DRY_RUN = "--dry-run" in sys.argv


def patch_index():
    """Insert sidepanel CSS link and JS script into index.html."""
    content = INDEX.read_text()

    # Check if already patched
    if 'sidepanel.css' in content and 'sidepanel.js' in content:
        print("  [SKIP] index.html already has sidepanel references")
        return True

    # 1. Add CSS link after xterm CDN link
    old_css = '  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/xterm@5.3.0/css/xterm.css"'
    new_css = old_css + '\n  <link rel="stylesheet" href="static/sidepanel.css">'
    if old_css in content:
        content = content.replace(old_css, new_css, 1)
    else:
        print("  [ERROR] xterm CSS link not found in index.html — structure changed")
        return False

    # 2. Add JS script before onboarding.js
    old_js = '<script src="static/panels.js?v=__WEBUI_VERSION__" defer></script>'
    new_js = old_js + '\n<script src="static/sidepanel.js?v=__WEBUI_VERSION__" defer></script>'
    if old_js in content:
        content = content.replace(old_js, new_js, 1)
    else:
        print("  [ERROR] panels.js script not found in index.html — structure changed")
        return False

    if DRY_RUN:
        print("  [DRY-RUN] Would patch index.html")
        return True

    INDEX.write_text(content)
    print("  [OK] index.html patched")
    return True


def patch_routes():
    """Insert _inject_params_from_content function and call site into routes.py."""
    content = ROUTES.read_text()

    # Check if already patched
    if '_inject_params_from_content(data)' in content:
        print("  [SKIP] routes.py already patched")
        return True

    # 1. Insert function before "# ── Skills API (GET) ──"
    anchor = "\n    # ── Skills API (GET) ──"
    if anchor not in content:
        print("  [ERROR] Skills API section not found in routes.py — structure changed")
        return False

    function_block = r"""
    # -- Skills helpers --

    def _inject_params_from_content(data):
        # Extract params list from YAML frontmatter in data['content'].
        # skill_view() surfaces name/description/tags/related_skills but drops
        # custom frontmatter fields like params.  We re-parse the raw content
        # to recover them so the frontend can build parameterised forms.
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

    # -- Skills API (GET) --"""

    content = content.replace(anchor, function_block, 1)

    # 2. Insert call before "return j(handler, data)" in skills/content endpoint
    #    The unique anchor is the `linked_files` normalization block before return
    call_anchor = 'data["linked_files"] = {}\n        return j(handler, data)'
    call_replacement = 'data["linked_files"] = {}\n        _inject_params_from_content(data)\n        return j(handler, data)'
    if call_anchor not in content:
        print("  [ERROR] linked_files normalization not found in routes.py — structure changed")
        return False

    content = content.replace(call_anchor, call_replacement, 1)

    if DRY_RUN:
        print("  [DRY-RUN] Would patch routes.py")
        return True

    ROUTES.write_text(content)
    print("  [OK] routes.py patched")
    return True


def restart_webui():
    """Restart the webui service."""
    import subprocess
    if DRY_RUN:
        print("  [DRY-RUN] Would restart hermes-web-ui")
        return
    subprocess.run(["systemctl", "--user", "restart", "hermes-web-ui"], check=True)
    print("  [OK] hermes-web-ui restarted")


def verify():
    """Quick API check to confirm patches are working."""
    import subprocess, json
    result = subprocess.run(
        ["curl", "-s", "http://127.0.0.1:8787/api/skills/content?name=claude-code"],
        capture_output=True, text=True, timeout=10
    )
    try:
        data = json.loads(result.stdout)
        if data.get("params"):
            print(f"  [OK] API returns {len(data['params'])} params for claude-code")
            return True
        else:
            print("  [FAIL] API returned no params — routes patch may not be effective")
            return False
    except Exception as e:
        print(f"  [FAIL] API check failed: {e}")
        return False


def main():
    print("Reapplying sidepanel patches...\n")

    ok = True
    ok = patch_index() and ok
    ok = patch_routes() and ok

    if not ok:
        print("\nOne or more patches failed. The WebUI may have changed structure.")
        print("Check the files manually and update this script.")
        sys.exit(1)

    if not DRY_RUN:
        restart_webui()
        verify()

    print("\nDone.")


if __name__ == "__main__":
    main()
