"""Browser smoke test: every page loads, every control can be moved to its
extremes, and nothing throws. Run with `python3 tests/smoke.py`.

Needs Playwright for Python and its Chromium:
    pip install playwright && python -m playwright install chromium
"""
import functools
import http.server
import pathlib
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ["index.html"] + sorted(f"labs/{p.name}" for p in (ROOT / "labs").glob("*.html"))

# Move every range to min and max, flip every checkbox, try every <option>.
EXERCISE = """
() => {
  const fire = (el) => { el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); };
  let moves = 0;
  for (const el of document.querySelectorAll('main input[type=range]')) {
    for (const v of [el.min, el.max, el.defaultValue]) { el.value = v; fire(el); moves++; }
  }
  for (const el of document.querySelectorAll('main input[type=number]')) {
    for (const v of [el.min, el.max, '', el.defaultValue]) { el.value = v; fire(el); moves++; }
  }
  for (const el of document.querySelectorAll('main textarea')) {
    for (const v of ['', `龘🙂 2024-12-06\n\n  tabs\tand spaces`, el.defaultValue]) { el.value = v; fire(el); moves++; }
  }
  for (const el of document.querySelectorAll('main input[type=checkbox]')) {
    for (let i = 0; i < 2; i++) { el.checked = !el.checked; fire(el); moves++; }
  }
  for (const el of document.querySelectorAll('main select')) {
    const start = el.value;
    for (const o of [...el.options]) { el.value = o.value; fire(el); moves++; }
    el.value = start; fire(el);
  }
  for (const el of document.querySelectorAll('main button:not([id=remove])')) { el.click(); moves++; }
  return moves;
}
"""


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    handler = functools.partial(Quiet, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def main():
    server = serve()
    base = f"http://127.0.0.1:{server.server_port}/"
    failures = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for scheme in ("light", "dark"):
            for path in PAGES:
                page = browser.new_page(viewport={"width": 1100, "height": 900}, color_scheme=scheme)
                errors = []
                page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.goto(base + path)
                page.wait_for_load_state("networkidle")
                moves = page.evaluate(EXERCISE)
                page.wait_for_timeout(100)
                readout = page.evaluate("() => document.getElementById('readout')?.textContent.trim() ?? 'n/a'")
                if not readout:
                    errors.append("readout is empty")
                if "NaN" in readout or "undefined" in readout:
                    errors.append(f"readout shows a bad value: {readout}")
                status = "ok" if not errors else "FAIL"
                print(f"{status:4} {scheme:5} {path}  ({moves} control changes)")
                failures += [f"{scheme} {path}: {e}" for e in errors]
                page.close()
        browser.close()
    server.shutdown()
    if failures:
        print("\n".join(failures))
        sys.exit(1)


if __name__ == "__main__":
    main()
