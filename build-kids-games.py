#!/usr/bin/env python3
"""Copies learn-and-win.js into every game that uses it, so each game is one file with nothing else to load.
Run after changing learn-and-win.js:  python3 build-kids-games.py"""
import re, glob
kit = open("learn-and-win.js", encoding="utf-8").read().strip()
assert "</script" not in kit
block = "<!-- learn-and-win: copied in by build-kids-games.py, edit learn-and-win.js instead -->\n<script>\n" + kit + "\n</script>\n<!-- /learn-and-win -->"
for f in sorted(glob.glob("*.html")):
    s = open(f, encoding="utf-8").read()
    n = re.sub(r'<script src="learn-and-win\.js"></script>|<!-- learn-and-win: .*?<!-- /learn-and-win -->', lambda m: block, s, flags=re.S)
    if n != s:
        open(f, "w", encoding="utf-8").write(n); print("updated", f)
