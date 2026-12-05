"""Exam Catch-Up Plan app (/app/). Run from _tools/: python catchup.py, then python build.py.

Exam data (topics, weights, recommended hours) is read from the built /study-plan/<exam>/ pages,
so the app always matches the study plans. Official sites are the ones those pages already link to.
"""
import json, pathlib, re
from common import shell, crumbs, SITE

ROOT = pathlib.Path(__file__).resolve().parent.parent
PLAN_CSS = '\n  <link rel="stylesheet" href="../study-plan/assets/plan.css">'

def exam_configs():
    out = []
    for page in sorted((ROOT / "study-plan").glob("*/index.html")):
        html = page.read_text(encoding="utf-8")
        cfg = html.split("window.EXAM_CONFIG", 1)[-1].split("tasks", 1)[0]
        q = r"""["']?"""
        get = lambda k: re.search(q + k + q + r"""\s*:\s*["']([^"']+)["']""", cfg)
        rec = re.search(r"recommendedHours" + q + r"\s*:\s*\{\s*" + q + r"min" + q + r"\s*:\s*(\d+),\s*" + q + r"max" + q + r"\s*:\s*(\d+)", cfg)
        topics = [{"name": n, "weight": float(w)} for n, w in re.findall(q + r"name" + q + r"""\s*:\s*["']([^"']+)["'],\s*""" + q + r"weight" + q + r"\s*:\s*([\d.]+)", cfg)]
        site = re.search(r'href="(https://[^"]+)" rel="noopener"', html)
        if not (get("id") and rec and topics and site):
            raise SystemExit(f"catchup.py: could not read the exam config in {page}")
        out.append({"id": get("id").group(1), "name": ("CPA " if page.parent.name.startswith("cpa-") else "") + get("shortName").group(1), "slug": page.parent.name,
                    "min": int(rec.group(1)), "max": int(rec.group(2)), "reviewShare": float((re.search(q + r"reviewShare" + q + r"\s*:\s*([\d.]+)", cfg) or [0, 0.4])[1]),
                    "topics": topics, "site": site.group(1)})
    return out

EXAMS = exam_configs()
(ROOT / "app").mkdir(exist_ok=True)
(ROOT / "app/exams.js").write_text("// Written by _tools/catchup.py from the study plan pages. Do not edit by hand.\nself.CATCHUP_EXAMS = "
                                   + json.dumps(EXAMS, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8", newline="\n")

DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
hours_fields = "\n".join(f'              <div><label for="h{i}">{d}</label><input type="number" id="h{i}" name="h{i}" min="0" max="14" step="0.5" value="{0 if i in (0, 6) else 3}" inputmode="decimal"></div>' for i, d in enumerate(DAYS))
options = "\n".join(f'              <option value="{e["id"]}">{e["name"]}</option>' for e in EXAMS)

path = "/app/"
desc = "A free exam catch-up plan that works offline: today’s study checklist, missed work re-spread over the days left, and an honest on-track meter."
crumb_html, crumb_ld = crumbs([("Home", "/"), ("Tools", "/tools/"), ("Exam catch-up plan", path)])
ld = {"@context": "https://schema.org", "@graph": [
    {"@type": "WebApplication", "name": "Exam Catch-Up Plan", "url": SITE + path, "description": desc,
     "applicationCategory": "EducationalApplication", "operatingSystem": "Any", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}},
    crumb_ld]}
body = f"""{crumb_html}

    <main id="main" class="catchup">
      <section class="hero single">
        <div>
          <h1>Fell behind? Here’s today’s plan.</h1>
          <p class="lead">Tick off today’s study blocks. Missed work is spread over the days you have left, and the meter tells you straight whether your test date still works.</p>
          <p class="hero-note">Free, no sign-up. Your plan stays on this device. Works offline once opened.</p>
        </div>
      </section>

      <section class="plan cu-setup" id="cu-setup" aria-labelledby="cu-setup-h" hidden>
        <h2 id="cu-setup-h">Your exam</h2>
        <form class="sheet" id="cu-form" novalidate>
          <div class="fields fields-2b">
            <div><label for="cu-exam">Exam</label><select id="cu-exam" name="exam">
{options}
            </select></div>
            <div><label for="cu-date">Test date</label><input type="date" id="cu-date" name="examDate" required></div>
          </div>
          <fieldset class="cu-week">
            <legend>Study hours on each weekday (0 for a day off)</legend>
            <div class="cu-days">
{hours_fields}
            </div>
          </fieldset>
          <div class="fields fields-2b">
            <div><label for="cu-goal">Total study hours to aim for</label><input type="number" id="cu-goal" name="goal" min="5" max="2000" step="5" inputmode="numeric" aria-describedby="cu-goal-note"></div>
            <p class="muted" id="cu-goal-note"></p>
          </div>
          <div class="cu-fit" id="cu-fit" aria-live="polite"><p id="cu-fit-text"></p><button class="btn btn-soft" type="button" id="cu-fit-btn" hidden>Fit my hours to the goal</button></div>
          <fieldset class="cu-weak"><legend>Shaky topics, given 50% more time (optional)</legend><div id="cu-topics" class="cu-topics"></div></fieldset>
          <div class="sheet-actions"><button class="btn" type="submit">Save my plan</button> <button class="btn btn-soft" type="button" id="cu-cancel" hidden>Cancel</button></div>
          <p class="error" id="cu-error" role="alert"></p>
        </form>
      </section>

      <section class="plan cu-today" id="cu-today" aria-labelledby="cu-today-h" hidden>
        <div class="plan-head"><h2 id="cu-today-h">Today</h2><p class="muted" id="cu-sub"></p></div>
        <div class="cu-meter" id="cu-meter" role="status" aria-live="polite"></div>
        <ol class="cu-blocks" id="cu-blocks"></ol>
        <p class="muted" id="cu-none" hidden></p>
        <div class="sheet-actions">
          <button class="btn btn-soft" type="button" id="cu-rest">Make today a rest day</button>
          <button class="btn btn-soft" type="button" id="cu-edit">Change date or hours</button>
          <a class="btn btn-soft" href="/tools/focus-timer/">Start a focus timer</a>
        </div>
      </section>

      <section class="reading cu-data" id="cu-data" aria-labelledby="cu-data-h">
        <h2 id="cu-data-h">Back up your plan</h2>
        <div class="prose">
          <p>Your plan is saved in this browser only. Nothing is sent to us. Save a backup file now and then, and use it to move your plan to another phone or computer.</p>
          <p class="sheet-actions"><button class="btn btn-soft" type="button" id="cu-export">Save backup file</button> <label class="btn btn-soft cu-file">Load backup file<input type="file" id="cu-import" accept="application/json,.json"></label> <button class="btn btn-soft" type="button" id="cu-reset">Start over</button></p>
          <p class="error" id="cu-data-error" role="alert"></p>
        </div>
      </section>

      <section class="reading">
        <h2>Put it on your home screen</h2>
        <div class="prose">
          <p><strong>iPhone or iPad (Safari):</strong> tap the Share button (the square with an arrow pointing up), scroll down, tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>. Open it from the new icon. It works without a signal once you have opened it once.</p>
          <p><strong>Android (Chrome):</strong> tap the <strong>Install</strong> button below if it shows, or open the ⋮ menu and tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.</p>
          <p><button class="btn" type="button" id="cu-install" hidden>Install the app</button></p>
        </div>
      </section>

      <section class="reading">
        <h2>How the catch-up works</h2>
        <div class="prose">
          <ul>
            <li><strong>Missed work is shared out, not piled on.</strong> Hours you didn’t do are spread over every study day left, in step with the hours you planned for each day, and the meter shows the small extra each day now needs. Today’s list never grows past the hours you planned, and tomorrow doesn’t get the whole backlog.</li>
            <li><strong>Half a block counts.</strong> Tick a block half done and half its time is counted.</li>
            <li><strong>Rest days are planned, not failures.</strong> Mark a rest day and the plan simply runs over the other days. The day before your test is always a rest day.</li>
            <li><strong>The meter compares hours.</strong> It shows the hours a day you now need next to the hours a day you planned. Up to 5% over is on track. Up to 25% over, add a little time. Up to 50% over, cut the lowest-value work. More than that, look at moving your test date.</li>
          </ul>
          <p>The hours goal starts from the range on the matching <a href="/study-plan/">study plan</a>. It is a planning estimate, not an official figure. Rescheduling rules and fees are set by each exam’s owner, so check their official site before you decide.</p>
        </div>
      </section>
    </main>"""

html = shell(path=path, title="Exam Catch-Up Plan: Free Offline Study Planner App", desc=desc, og_title="Exam catch-up plan from FocusFlow Lab",
             ld=ld, body=body, css_depth=1,
             extra_head=PLAN_CSS + '\n  <link rel="manifest" href="/app/manifest.webmanifest">\n  <meta name="theme-color" content="#2b8a85">\n  <meta name="mobile-web-app-capable" content="yes">\n  <meta name="apple-mobile-web-app-capable" content="yes">\n  <meta name="apple-mobile-web-app-title" content="Catch-Up">',
             scripts='\n<script src="/app/exams.js" defer></script>\n<script src="/app/catchup-core.js" defer></script>\n<script src="/app/app.js" defer></script>')
(ROOT / "app/index.html").write_text(html, encoding="utf-8", newline="\n")
print("wrote app/index.html, app/exams.js with", len(EXAMS), "exams")
