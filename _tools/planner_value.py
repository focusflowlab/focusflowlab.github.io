"""Buyer-facing sections for /planners/<slug>/ pages: what you get, how it helps, who it is for, pricing.

Every line comes from the real planner PDFs in focusflowlab-products (9 pages each); no prices here, only [[tokens]].
"""

import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
BUNDLE_HREF = "/planners/all-exam-planners-bundle/"


def previews(slug, kind, label=""):
    """Strip of three real inner pages, rendered from the PDF by page_previews.py."""
    nums = (3, 4, 5) if kind == "sprint" else (3, 6, 8)
    names = ("Exam map", "Priority grid", "14-day calendar") if kind == "sprint" else ("Exam map", "Daily focus page", "Error log")
    out = []
    for n, name in zip(nums, names):
        f = f"/assets/products/planners/pages/{slug}-{n}.webp"
        w, h = Image.open(ROOT / f.lstrip("/")).size
        out.append(f'<figure><img src="{f}" alt="{label + " study planner page: " + name.lower() if label else "Planner page: " + name}" width="{w}" height="{h}" loading="lazy" decoding="async"><figcaption>{name}</figcaption></figure>')
    return '<div class="pd-previews">' + "".join(out) + "</div>"


def pages_list(items):
    rows = "\n".join(f'          <li><span class="pd-n" aria-hidden="true">{a.split(". ")[0]}</span><div><strong>{a.split(". ", 1)[1]}</strong>{b}</div></li>' for a, b in items)
    return f'<ol class="pd-pages">\n{rows}\n        </ol>'


def inside_section(kind, slug, weeks, label=""):
    h, items = what_you_get(kind, weeks)
    return f"""      <section class="pd-section" aria-labelledby="inside-title">
        <h2 id="inside-title">{h}</h2>
        <p>Real pages from the PDF, as you will print them.</p>
        {previews(slug, kind, label)}
        {pages_list(items)}
      </section>"""


def what_you_get(kind, weeks):
    """(heading, list items) page by page. kind: exam | mcat | sprint"""
    if kind == "sprint":
        return "What you get: 9 pages, page by page", [
            ("1. Cover", "The title page, listing what is inside."),
            ("2. Start here", "How to use it, in ten minutes: each page has one job."),
            ("3. Exam map", "Every exam, its date and its topics on one page, with a 1 to 5 confidence score for each."),
            ("4. Priority grid", "Sort every topic by how many marks it is worth and how weak you are, so the first blocks go to the right topics."),
            ("5. 14-day sprint calendar", "Four blocks a day for 14 days, with a review day and mixed review at the end."),
            ("6. Daily focus page", "Plan the blocks the night before, test yourself after each, and score it."),
            ("7. Active-recall tracker", "Every topic you test is revisited 1, 3 and 7 days later."),
            ("8. Distraction log", "Write down what pulled you away and the fix for tomorrow."),
            ("9. Sprint review", "Ten honest minutes on day 7 and day 14, plus your exam-day plan.")]
    mc = kind == "mcat"
    return "What you get: 9 pages, page by page", [
        ("1. Cover", "Your name, exam date and start date."),
        ("2. How to use this planner", "Your reason for taking the exam, what a good study day and a good week look like, and the one rule for missed days."),
        ("3. Exam map", "The areas of the exam with rough shares, and a 1 to 5 confidence rating you fill in at the start and again halfway."),
        (f"4. {weeks}-week overview" if weeks else "4. Week-by-week overview", "One row for every week: content review first, then practice, then a light final week. You fill in the topics."),
        ("5. Weekly page", "Monday to Sunday, three goals for the week and an end-of-week review. Print one for each week."),
        ("6. Daily focus page", "Four focus blocks with a topic line and a self-test each, " + ("a passages-or-questions count" if mc else "a practice-question count") + ", three things you learned from memory, and what tomorrow starts with."),
        ("7. " + ("Full-length test log" if mc else "Practice test log"), ("Date, test and your section scores (C/P, CARS, B/B, P/S)." if mc else "Date, source, score, weakest area and next step for every practice test.")),
        ("8. Error log", "Every missed question, tagged as a content gap, a misread or timing, with what you will remember."),
        ("9. Test-day checklist", "What to confirm the week before, and what to do and bring on the morning.")]


def _benefits(items):
    rows = "\n".join(f"          <li><div><strong>{a}</strong>{b}</div></li>" for a, b in items)
    return f'<ul class="pd-benefits">\n{rows}\n        </ul>'


def how_it_helps(kind, short, weeks):
    if kind == "sprint":
        items = [("You decide before you start", "The exam map and priority grid make you rank every topic, so you spend your limited days on high-mark, weak topics first."),
                 ("A day you can follow", "The calendar gives you four blocks a day and the daily page tells you what to plan and test, so there is no wasted time deciding."),
                 ("Less re-reading, more recall", "You test yourself after each block and revisit each topic 1, 3 and 7 days later."),
                 ("A check at the halfway point", "The day 7 review shows what worked and what moves earlier in week two."),
                 ("A calmer last day", "Days 13 and 14 are mixed review, and the review page ends with your exam-day plan.")]
    else:
        mc = kind == "mcat"
        items = [("No guessing what to study today", f"The {weeks}-week overview gives every week a focus, and each daily page splits the day into four blocks with a topic line for each."),
                 ("Time goes where the exam does", f"The exam map shows the rough shares of {short} and asks you to rate yourself 1 to 5, then again halfway, so your weak areas get more time."),
                 ("A checkpoint every week", "The weekly page has three goals and an end-of-week review: what stuck and what did not."),
                 ("Mistakes you actually learn from", "A self-test closes every block, and the error log tags every miss as a content gap, a misread or timing, so you can see the pattern."),
                 ("A missed day does not break the plan", "The one rule is not to double up: carry on from where the plan says you are. One real rest day a week is part of the plan."),
                 ("You know where you stand", ("The full-length test log keeps your section scores in one place" if mc else "The practice test log keeps your scores, weakest area and next step in one place") + ", and the last pages get you to test day organised.")]
        if mc:
            items.insert(2, ("CARS every study day", "The how-to page asks for 2 or 3 CARS passages every study day, and from week 9 one full-length test a week with the next day for review."))
    return _benefits(items)


def _check(items, cls):
    return f'<ul class="pd-check {cls}">' + "".join(f"<li>{x}</li>" for x in items) + "</ul>"


def who_for(kind, for_, weeks):
    if kind == "sprint":
        yes = ["Your exam is two weeks away or less, or several exams fall close together.", "You have already studied and need a tight final stretch.", "You want a paper plan you can pin up and tick off."]
        no = ["Your exam is months away: use the planner for your exam instead.", "You want lessons or practice questions: it is a planner, not study content.", "You want an app that reschedules for you: you fill this in by hand."]
    elif kind == "bundle":
        yes = ["You sit more than one exam, such as CPA FAR, AUD and REG.", "You are still choosing between exams.", "You want every exam planner to hand, to print when you need it."]
        no = ["You need one exam only: buy that planner on its own.", "You want lessons or practice questions: these are planners, not study content.", "Your exam is two weeks away: the Exam Sprint Planner (sold separately) fits better."]
    else:
        yes = [f"You are preparing for {for_} and want the weeks laid out on paper.", "You do better with a plan you can print, pin up and tick off.", "You want to track practice scores and missed questions in one place."]
        no = ["Your exam is less than two weeks away: the Exam Sprint Planner fits better.", "You want lessons or practice questions: it is a planner, not study content.", "You want an app that reschedules for you: you fill this in by hand."]
    return f"""
      <section class="pd-section" aria-labelledby="for-title">
        <h2 id="for-title">Is it right for you?</h2>
        <div class="pd-fit">
          <div class="pd-fit-yes"><h3>Made for you if</h3>{_check(yes, "pd-yes")}</div>
          <div class="pd-fit-no"><h3>Not for you if</h3>{_check(no, "pd-no")}</div>
        </div>
      </section>"""


def pricing(kind, name, thumb, href):
    """kind: exam | sprint | bundle. href: the Gumroad Buy link of this page (the only store link)."""
    perks = ["Instant download", "A4 and US Letter PDFs, 9 pages each", "Print it as often as you need for your own study", "14-day no-questions refund"]
    bperks = ["All 14 exam planners, 9 pages each", "A4 and US Letter PDFs", "Instant download", "14-day no-questions refund"]
    lis = lambda xs: '<ul class="pd-check pd-yes">' + "".join(f"<li>{x}</li>" for x in xs) + "</ul>"
    single = lambda main, btn: f"""<article class="pd-plan{' pd-plan-main' if main else ''}">
            <p class="pd-plan-tag">{'This planner' if main else 'One planner'}</p>
            <div class="pd-plan-head">{'<img src="/assets/products/planners/' + thumb + '.png" alt="" width="64" height="64" decoding="async">' if main else ''}<h3>{name if main else 'Any one exam planner'}</h3></div>
            <p class="pd-plan-price"><span class="pd-price">[[P]]</span> <span class="pd-plan-sub">one payment</span></p>
            {lis(perks)}
            {btn}
          </article>"""
    bundle = lambda main, btn: f"""<article class="pd-plan{' pd-plan-main' if main else ''}">
            <p class="pd-plan-tag pd-save">Save [[SAVE]]</p>
            <div class="pd-plan-head"><img src="/assets/products/planners/all-exam-planners-bundle.png" alt="" width="64" height="64" decoding="async"><h3>All 14 exam planners</h3></div>
            <p class="pd-plan-price"><span class="pd-price">[[B]]</span> <span class="pd-plan-sub">instead of <s>[[ALL]]</s> one by one</span></p>
            {lis(bperks)}
            {btn}
          </article>"""
    buy = lambda t: f'<a class="btn pd-plan-btn" href="{href}">{t}</a>'
    soft = lambda t, u: f'<a class="btn btn-soft pd-plan-btn" href="{u}">{t}</a>'
    if kind == "bundle":
        cards = bundle(True, buy("Get the bundle")) + single(False, soft("Choose your exam", "/planners/"))
        note = "<p>Any [[PARITY]] planners cost the same as the bundle, so it starts saving you money from the [[NEXT]] planner. The Exam Sprint Planner is sold separately.</p>"
    elif kind == "sprint":
        cards = single(True, buy("Get the planner")) + bundle(False, soft("See the bundle", BUNDLE_HREF))
        note = "<p>Studying for more than one exam? The bundle holds the 14 exam planners. The Exam Sprint Planner is sold separately.</p>"
    else:
        cards = single(True, buy("Get the planner")) + bundle(False, soft("See the bundle", BUNDLE_HREF))
        note = "<p>Any [[PARITY]] planners cost the same as the bundle, so if you sit more than [[PARITY]] exams the bundle is the cheaper pick. If you need only this exam, this planner is all you need.</p>"
    return f"""
      <section class="pd-section" aria-labelledby="price-title">
        <h2 id="price-title">Pricing</h2>
        <div class="pd-pricing">
          {cards}
        </div>
        {note}
      </section>"""


def sections(kind, title, for_, weeks, thumb, href):
    k = "exam" if kind == "mcat" else kind
    return f"""
      <section class="pd-section" aria-labelledby="help-title">
        <h2 id="help-title">How the {title} helps you</h2>
        {how_it_helps(kind, for_, weeks)}
      </section>
{who_for(k, for_, weeks)}
{pricing(k, title, thumb, href)}"""


def bundle_sections(href):
    help_ = [("Your exam, mapped", "Each planner has an exam map for its own exam, with rough shares and a 1 to 5 confidence rating."),
             ("Nothing to decide each morning", "A week-by-week overview and daily pages with four focus blocks, each ending with a self-test."),
             ("A checkpoint every week", "Weekly pages with three goals and an end-of-week review."),
             ("Mistakes you learn from", "A practice test log and an error log, with every miss tagged as content, misread or timing."),
             ("One plan per exam you sit", "Sitting several exams, such as the three CPA sections, or still deciding between exams? You have all 14 and print the one you need.")]
    h, items = what_you_get("exam", None)
    return f"""
      <section class="pd-section" aria-labelledby="every-title">
        <h2 id="every-title">The same 9 pages in every planner</h2>
        <p>Sample pages from the NCLEX-RN planner. Each of the 14 planners has this layout, set for its own exam.</p>
        {previews("nclex-rn-8-week-planner", "exam", "Bundle sample, NCLEX-RN")}
        {pages_list(items)}
      </section>

      <section class="pd-section" aria-labelledby="help-title">
        <h2 id="help-title">How the bundle helps you</h2>
        {_benefits(help_)}
      </section>
{who_for("bundle", "", None)}
{pricing("bundle", "", "all-exam-planners-bundle", href)}"""
