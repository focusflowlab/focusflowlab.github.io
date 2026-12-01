"""Build Pinterest pin pages (1000x1500) in the site style, then screenshot them.

  python _tools/pins.py            # writes _pins/*.html
  node _tools/pin-shots.mjs        # renders assets/pins/*.png (needs puppeteer-core)

Each pin: a headline, one line, a visual (product mockup, tool sketch or page list) and the URL.
"""
import json, pathlib
from prices import fill

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "_pins"
OUT.mkdir(exist_ok=True)

PINS = [
  # slug, board, title (pin), headline, line, visual kind, visual data, link
  dict(slug="nclex-rn-plan", board="Exam Study Plans", headline="Your NCLEX-RN study plan, week by week", line="Free generator. Put in your test date and hours.", kind="weeks", data=["Content review", "Content review", "Practice + review", "Practice + review", "Final week"], link="/study-plan/nclex/",
       title="Free NCLEX-RN Study Plan Generator", desc="Put in your NCLEX-RN date and the hours you have, get a week-by-week plan weighted to the client-needs categories. Free, prints cleanly."),
  dict(slug="nclex-pn-plan", board="Exam Study Plans", headline="NCLEX-PN study plan in a minute", line="Weighted to the PN test plan. Free and printable.", kind="weeks", data=["Content review", "Content review", "Mixed questions", "Mixed questions", "Final week"], link="/study-plan/nclex-pn/",
       title="Free NCLEX-PN Study Plan Generator", desc="A free week-by-week NCLEX-PN plan built from your exam date and free hours, with extra time on the areas you feel shaky in."),
  dict(slug="mcat-plan", board="Exam Study Plans", headline="Plan your MCAT prep week by week", line="All four sections. CARS every week.", kind="weeks", data=["Content review", "Content review", "Full-length + review", "Full-length + review", "Final week"], link="/study-plan/mcat/",
       title="Free MCAT Study Schedule Generator", desc="A free MCAT schedule across Chem/Phys, CARS, Bio/Biochem and Psych/Soc, with full-length tests in the weeks they belong."),
  dict(slug="usmle-plan", board="Exam Study Plans", headline="Your Step 1 dedicated period, planned", line="Systems-based, with daily question blocks.", kind="weeks", data=["Systems review", "Systems review", "Mixed blocks", "Self-assessment", "Final week"], link="/study-plan/usmle-step-1/",
       title="Free USMLE Step 1 Study Schedule Generator", desc="Plan your USMLE Step 1 dedicated period: systems-based review, daily timed question blocks and self-assessments in the right weeks."),
  dict(slug="gre-plan", board="Exam Study Plans", headline="GRE prep, laid out week by week", line="Verbal, quant and the essay. Free.", kind="weeks", data=["Quant + verbal review", "Quant + verbal review", "Timed sections", "Practice test", "Final week"], link="/study-plan/gre/",
       title="Free GRE Study Plan Generator", desc="A free week-by-week GRE plan across verbal, quant and the Issue essay, with practice tests in the second half."),
  dict(slug="lsat-plan", board="Exam Study Plans", headline="LSAT prep, planned week by week", line="Logical reasoning, reading and blind review.", kind="weeks", data=["Question types", "Question types", "Timed sections", "Practice test", "Final week"], link="/study-plan/lsat/",
       title="Free LSAT Study Schedule Generator", desc="A free LSAT schedule built around logical reasoning and reading comprehension, with timed sections and blind review every week."),
  dict(slug="pance-plan", board="Exam Study Plans", headline="Your PANCE study plan, week by week", line="Organ systems, heaviest first. Free.", kind="weeks", data=["Systems review", "Systems review", "Mixed questions", "Practice exam", "Final week"], link="/study-plan/pance/",
       title="Free PANCE Study Plan Generator", desc="A free week-by-week PANCE plan for physician assistant students, weighted to the organ systems, built from your test date and hours."),
  dict(slug="naplex-plan", board="Exam Study Plans", headline="Plan your NAPLEX prep week by week", line="Calculations every week. Free and printable.", kind="weeks", data=["Drugs + disease states", "Drugs + disease states", "Mixed questions", "Practice exam", "Final week"], link="/study-plan/naplex/",
       title="Free NAPLEX Study Plan Generator", desc="A free NAPLEX study schedule weighted to the exam areas, with pharmacy calculations every week. Put in your date and hours."),
  dict(slug="cpa-far-plan", board="Exam Study Plans", headline="CPA FAR, planned week by week", line="All three FAR areas, simulations later.", kind="weeks", data=["Financial reporting", "Balance sheet accounts", "Transactions", "Simulations + review", "Final week"], link="/study-plan/cpa-far/",
       title="Free CPA FAR Study Plan Generator", desc="A free week-by-week CPA FAR study plan across the three content areas, with simulations in the second half. Built from your exam date."),
  dict(slug="teas-plan", board="Exam Study Plans", headline="Your TEAS study plan, week by week", line="Reading, math, science, English. Free.", kind="weeks", data=["Science review", "Reading + math", "English + mixed", "Practice test", "Final week"], link="/study-plan/teas/",
       title="Free TEAS Study Plan Generator", desc="A free week-by-week ATI TEAS 7 study plan for nursing school applicants, weighted to the four sections and built from your test date and hours."),
  dict(slug="dat-plan", board="Exam Study Plans", headline="Plan your DAT prep week by week", line="Perceptual ability practice every week.", kind="weeks", data=["Biology + PAT", "Chemistry + PAT", "Reading + QR", "Practice test", "Final week"], link="/study-plan/dat/",
       title="Free DAT Study Schedule Generator", desc="A free DAT study schedule across biology, chemistry, perceptual ability, reading and quantitative reasoning, built from your test date."),
  dict(slug="gmat-plan", board="Exam Study Plans", headline="GMAT prep, planned week by week", line="Quant, verbal and data insights. Free.", kind="weeks", data=["Question types", "Question types", "Timed sets", "Practice exam", "Final week"], link="/study-plan/gmat/",
       title="Free GMAT Study Plan Generator", desc="A free week-by-week GMAT study plan across Quantitative Reasoning, Verbal Reasoning and Data Insights, with practice exams built in."),
  dict(slug="cpa-aud-plan", board="Exam Study Plans", headline="CPA AUD, planned week by week", line="All four AUD areas, simulations later.", kind="weeks", data=["Ethics + planning", "Risk + procedures", "Procedures + evidence", "Simulations + review", "Final week"], link="/study-plan/cpa-aud/",
       title="Free CPA AUD Study Plan Generator", desc="A free week-by-week CPA AUD study plan across the four content areas, with simulations in the second half."),
  dict(slug="cpa-reg-plan", board="Exam Study Plans", headline="CPA REG, planned week by week", line="Tax areas first. Free and printable.", kind="weeks", data=["Individual tax", "Entity tax", "Business law + ethics", "Simulations + review", "Final week"], link="/study-plan/cpa-reg/",
       title="Free CPA REG Study Plan Generator", desc="A free week-by-week CPA REG study plan with the tax areas weighted most, plus business law and ethics."),
  dict(slug="study-hours", board="Study Tips and Focus", headline="How long should you study for your exam?", line="Hours for 14 exams, side by side.", kind="steps", data=["NCLEX-RN: 100–200 h", "MCAT: 300–500 h", "GMAT: 80–150 h", "CPA FAR: 100–180 h"], link="/guides/how-long-to-study-for-exams/",
       title="How Long to Study for Each Exam: NCLEX, MCAT, USMLE, CPA", desc="Typical study hours and weeks for 14 exams in one table, from the NCLEX and TEAS to the MCAT, GMAT and CPA, and how to turn them into a plan."),
  dict(slug="cpa-schedule", board="Exam Study Plans", headline="Plan all four CPA sections", line="Order, hours and a 12-month timeline.", kind="steps", data=["FAR: 100–180 h", "AUD: 90–150 h", "REG: 90–150 h", "Discipline: 80–150 h"], link="/guides/cpa-study-schedule/",
       title="CPA Study Schedule: How to Plan All Four Sections", desc="Which order to take FAR, AUD, REG and your discipline section, how long each takes, and a 12-month timeline, with a free plan for each section."),
  dict(slug="nclex-guide", board="Exam Study Plans", headline="How to study for the NCLEX", line="A 6-week plan, weighted to the test plan.", kind="weeks", data=["Content + questions", "Content + questions", "Content + questions", "Mixed practice", "Readiness + rest"], link="/guides/how-to-study-for-the-nclex/",
       title="How to Study for the NCLEX: A 6-Week Plan", desc="How the NCLEX-RN works, how to split your time across the client needs categories, and a 6-week plan. Free NCLEX tracker included."),
  dict(slug="mcat-guide", board="Exam Study Plans", headline="A 3-month MCAT study schedule", line="Content first, then a full-length every week.", kind="weeks", data=["Diagnostic + content", "Content + CARS", "Content + CARS", "Full-length + review", "Taper"], link="/guides/mcat-study-schedule-3-months/",
       title="3-Month MCAT Study Schedule, Week by Week", desc="A 12-week MCAT schedule: content weeks, CARS every week, full-length practice exams in the second half, and a taper week."),
  dict(slug="teas-guide", board="Exam Study Plans", headline="How to study for the TEAS", line="Every section, and a 4-week plan.", kind="steps", data=["Reading: 45 questions", "Math: 38 questions", "Science: 50 questions", "English: 37 questions"], link="/guides/how-to-study-for-the-teas/",
       title="How to Study for the ATI TEAS 7: 4-Week Plan", desc="What's on each TEAS 7 section, how long it takes, and a 4-week plan that gives science and math the time they need. Free TEAS tracker included."),
  dict(slug="focus-timer", board="Free Study Tools", headline="One focus block at a time", line="25, 45 or 50 minutes. A self-test at the end.", kind="timer", data="25:00", link="/tools/focus-timer/",
       title="Free Focus Timer for Studying", desc="A free study timer: pick a 25, 45 or 50 minute focus block, take a short break, and end each block with a quick self-test."),
  dict(slug="exam-countdown", board="Free Study Tools", headline="How many study hours do you really have?", line="Days feel like a lot. Hours tell the truth.", kind="stats", data=[("42", "days left"), ("30", "study days"), ("90", "study hours")], link="/tools/exam-countdown/",
       title="Exam Countdown: Study Hours Left Before Your Exam", desc="Put in your exam date and daily hours to see the real number of study hours you have left. Free, no sign-up."),
  dict(slug="test-time", board="Free Study Tools", headline="How long can you spend on each question?", line="Test time and question count. Get your pace.", kind="stats", data=[("120", "minutes"), ("60", "questions"), ("1.8", "min each")], link="/tools/test-time-calculator/",
       title="Test Time Calculator: Minutes Per Question", desc="Put in your test time and number of questions to get minutes per question and pacing checkpoints. Free, no sign-up."),
  dict(slug="spaced-review", board="Free Study Tools", headline="Review it before you forget it", line="Review dates 1, 3, 7, 14 and 30 days out.", kind="dates", data=["Day 1", "Day 3", "Day 7", "Day 14", "Day 30"], link="/tools/spaced-review/",
       title="Spaced Repetition Review Calendar", desc="Add each topic the day you study it and get review dates 1, 3, 7, 14 and 30 days later, ready to add to your calendar."),
  dict(slug="final-grade", board="Free Study Tools", headline="What do you need on your final?", line="Current grade, final weight, target. Done.", kind="stats", data=[("82%", "now"), ("30%", "final weight"), ("92%", "you need")], link="/tools/final-grade-calculator/",
       title="Final Grade Calculator: What Do I Need on My Final?", desc="Find the score you need on your final exam to get the course grade you want. Free, no sign-up."),
  dict(slug="gpa", board="Free Study Tools", headline="Work out your GPA in seconds", line="Semester and cumulative, 4.0 scale.", kind="stats", data=[("3.39", "semester"), ("10", "credits"), ("3.40", "cumulative")], link="/tools/gpa-calculator/",
       title="Free GPA Calculator (4.0 Scale)", desc="Work out your semester and cumulative GPA from letter grades and credits on the US 4.0 scale. Free, saves in your browser."),
  dict(slug="weighted-grade", board="Free Study Tools", headline="Your course grade, from the syllabus", line="Homework, quizzes, midterm, final.", kind="steps", data=["Homework 20%", "Quizzes 15%", "Midterm 25%", "Final exam 40%"], link="/tools/weighted-grade-calculator/",
       title="Weighted Grade Calculator", desc="Work out your course grade from weighted categories like homework, quizzes and exams. Leave ungraded work blank to see your grade so far."),
  dict(slug="study-schedule", board="Free Study Tools", headline="One study schedule for all your exams", line="Nearer exams get more time.", kind="weeks", data=["Biology 12.5 h, History 2.5 h", "Biology 12 h, History 3 h", "History 15 h", "History 15 h", "History 8 h"], link="/tools/study-schedule-maker/",
       title="Free Study Schedule Maker for All Your Exams", desc="Add your subjects and exam dates and get weekly study hours per subject, with more time for exams that are coming up first."),
  dict(slug="reading-plan", board="Free Study Tools", headline="How many pages a day?", line="Finish your reading on time, with review days.", kind="stats", data=[("320", "pages"), ("8", "reading days"), ("38", "pages a day")], link="/tools/reading-planner/",
       title="Reading Planner: Pages a Day to Finish on Time", desc="Put in your page count and deadline and get how many pages to read a day, with a day-by-day plan and review days."),
  dict(slug="flashcards", board="Free Study Tools", headline="Flashcards that come back at the right time", line="Spaced repetition, free, no sign-up.", kind="dates", data=["Day 1", "Day 3", "Day 7", "Day 14", "Day 30"], link="/tools/flashcards/",
       title="Free Flashcards with Spaced Repetition", desc="Make flashcards and review them with spaced repetition: cards you know come back later, cards you miss come back tomorrow."),
  dict(slug="finals-week", board="Study Tips and Focus", headline="How to study for finals in a week", line="A day-by-day plan for the last 7 days.", kind="weeks", data=["Sort exams and topics", "Learn by recall", "Learn by recall", "Timed past papers", "Review and sleep"], link="/guides/how-to-study-for-finals-in-a-week/",
       title="How to Study for Finals in a Week: Day-by-Day Plan", desc="A day-by-day plan for finals week: sort your exams, learn by recall, practise under time pressure, and sleep before the exam."),
  dict(slug="multiple-exams", board="Study Tips and Focus", headline="Three exams in one week?", line="Split your time on purpose, not by panic.", kind="steps", data=["Weigh each exam", "Mix subjects each day", "Switch focus as exams pass"], link="/guides/how-to-study-for-multiple-exams/",
       title="How to Study for Multiple Exams in the Same Week", desc="Several exams in one week? Split your hours by what each exam needs, study more than one subject a day, and switch focus as each exam passes."),
  dict(slug="cramming", board="Study Tips and Focus", headline="Does cramming work?", line="It gets you through tomorrow, not the course.", kind="steps", data=["Pick what’s worth points", "Test yourself, don’t re-read", "Sleep before the exam"], link="/guides/does-cramming-work/",
       title="Does Cramming Work? How to Cram If You Must", desc="Cramming fades fast. What research says, and how to cram better if you’re out of time."),
  dict(slug="procrastinating", board="Study Tips and Focus", headline="Stop procrastinating, start studying", line="Make the first step tiny.", kind="steps", data=["Shrink the first step", "Set an if-then plan", "Phone in another room"], link="/guides/stop-procrastinating-studying/",
       title="How to Stop Procrastinating and Start Studying", desc="Procrastination is about how a task feels, not laziness. Tiny first steps, if-then plans and fewer escapes."),
  dict(slug="phone-guide", board="Study Tips and Focus", headline="Stop checking your phone while studying", line="Willpower loses. Distance and friction win.", kind="steps", data=["Put the phone in another room", "Add friction to every check", "Check it only in breaks"], link="/guides/stop-checking-phone-while-studying/",
       title="How to Stop Checking Your Phone While Studying", desc="Willpower loses to a phone within reach. Use distance and friction instead: a simple guide with a free printable worksheet."),
  dict(slug="highlighting-guide", board="Study Tips and Focus", headline="Why highlighting fails", line="And how to take notes you remember.", kind="steps", data=["Turn notes into questions", "Cover the answers and recall", "Review again in a few days"], link="/guides/active-recall-notes/",
       title="Why Highlighting Fails (and What to Do Instead)", desc="Highlighting feels productive but does little for memory. Turn your notes into questions and use active recall instead."),
  dict(slug="brain-dump-guide", board="Study Tips and Focus", headline="Clear your head before you study", line="A 3-minute brain dump.", kind="steps", data=["Set a 3-minute timer", "Write down everything on your mind", "Sort: now, later, let go"], link="/guides/brain-dump-before-studying/",
       title="How to Clear Mental Clutter Before Studying", desc="A 3-minute brain dump gets the noise out of your head before a study session. Here is how to do it."),
  dict(slug="rereading-guide", board="Study Tips and Focus", headline="Re-reading won't finish your syllabus", line="Read once, then test yourself.", kind="steps", data=["Read a section once", "Close the book and recall", "Check, then move on"], link="/guides/stop-rereading-cover-syllabus-faster/",
       title="Why Re-reading Won't Finish Your Syllabus", desc="Re-reading feels safe but is slow. Cover your syllabus faster with retrieval practice and a weekly plan."),
  dict(slug="marathon-guide", board="Study Tips and Focus", headline="Why exam marathons fail", line="Study in 90-minute blocks instead.", kind="steps", data=["Set a sharp 90-minute timer", "Step away from your desk", "Switch topics between blocks"], link="/guides/why-exam-marathons-fail/",
       title="Why Exam Study Marathons Fail (and What to Do Instead)", desc="Long study marathons burn you out. Work in 90-minute focus blocks, take real breaks and switch topics between them."),
  dict(slug="focus-kit", board="Study Tips and Focus", headline="5 free study focus worksheets", line="Phone distractions, notes, clutter, syllabus, focus reset.", kind="steps", data=["Stop phone distractions", "Take notes you remember", "Clear mental clutter", "Cover your syllabus faster", "Reset your focus"], link="/#free-kit",
       title="Free Study Focus Kit: 5 Printable Worksheets", desc="Five free printable worksheets, one for each FocusFlow study system. Enter your email and the kit arrives in your inbox."),
  dict(slug="naplex-length", board="Exam Study Plans", headline="How long is the NAPLEX?", line="225 questions in 6 hours. Pace it.", kind="steps", data=["225 questions", "6 hours", "About 96 seconds each", "Practise at full length"], link="/guides/how-long-is-the-naplex-exam/",
       title="How Long Is the NAPLEX? Format, Time per Question and a Pacing Plan", desc="The NAPLEX has 225 questions in 6 hours. What that means per question, how to pace each hour and how to practise at that speed."),
  dict(slug="step1-calendar", board="Exam Study Plans", headline="Your USMLE Step 1 study calendar", line="From your test date to your calendar app.", kind="weeks", data=["Content + questions", "Content + questions", "Practice blocks", "Weak topics", "Light review"], link="/guides/usmle-step-1-study-calendar/",
       title="USMLE Step 1 Study Calendar: Build One From Your Test Date", desc="Count back the weeks from your Step 1 date, split content and practice, and export the plan to Google Calendar, Apple Calendar or Outlook."),
  dict(slug="nclex-pdf", board="Exam Study Plans", headline="Free NCLEX study plan, printable", line="Print it or save it as a PDF.", kind="steps", data=["Pick RN or PN", "Enter your test date", "Enter your hours", "Print or save as PDF"], link="/guides/nclex-study-plan-pdf-free/",
       title="Free NCLEX Study Plan (Printable PDF) From Your Test Date", desc="Enter your NCLEX test date and hours, then print the plan or save it as a PDF. Covers NCLEX-RN and NCLEX-PN, no sign-up."),
  dict(slug="spaced-calculator", board="Study Tips and Focus", headline="When should you review it again?", line="1, 3, 7, 14 and 30 day gaps.", kind="dates", data=["Day 1", "Day 3", "Day 7", "Day 14", "Day 30"], link="/guides/spaced-repetition-calculator/",
       title="Spaced Repetition Calculator: Work Out Your Review Dates", desc="Enter the day you learn a topic and get its review dates, with a worked example and a free spaced review calendar."),
  dict(slug="lsat-calendar", board="Exam Study Plans", headline="Your LSAT study calendar", line="Timed practice from week one.", kind="weeks", data=["Question types", "Question types", "Timed sections", "Full-length tests", "Taper"], link="/guides/lsat-study-calendar/",
       title="LSAT Study Calendar: Build One From Your Test Date", desc="Count back from your LSAT date, learn each question type, move to timed sections, and export the plan to your calendar app."),
  dict(slug="studyplanner-tools", board="Study Tips and Focus", headline="Which study tool does what?", line="Plan, remember, practise.", kind="steps", data=["Plan: a day-by-day schedule", "Remember: flashcards", "Practise: a question bank", "One tool per job"], link="/guides/best-exam-study-planner-tools/",
       title="Best Exam Study Planner Tools: What Each One Is Good At", desc="Anki, Notion, Todoist, MyStudyLife, AMBOSS and FocusFlow Lab compared by job: planning, remembering and practising."),
  dict(slug="exam-length-compare", board="Exam Study Plans", headline="Minutes per question, by exam", line="PANCE 1.0. GMAT 2.1. NCLEX up to 3.5.", kind="steps", data=["PANCE: 1.0 min", "TEAS: 1.2 min", "MCAT, NAPLEX, GRE: 1.6 min", "GMAT: 2.1 min"], link="/guides/exam-length-time-per-question/",
       title="Exam Length and Time per Question: 12 Exams Compared", desc="Questions, time allowed and minutes per question for NCLEX, MCAT, PANCE, NAPLEX, GRE, GMAT and more, from the official sources."),
  dict(slug="nursing-med-planner", board="Study Tips and Focus", headline="Planner for nursing and med students", line="Schedule, review, practice.", kind="steps", data=["Schedule: dated, back from exam day", "Review: spaced, not rereading", "Practice: a question bank", "Log every miss"], link="/guides/best-study-planner-for-nursing-and-medical-students/",
       title="Best Study Planner for Nursing and Medical Students", desc="What nursing and medical students need from a planner, and which tool covers the schedule, the review and the practice questions."),
  dict(slug="mcat-hours-a-day", board="Exam Study Plans", headline="How many hours a day for the MCAT?", line="Total hours ÷ weeks ÷ study days.", kind="stats", data=[("400", "hours"), ("12", "weeks"), ("5.5", "hours a day")], link="/guides/how-many-hours-a-day-to-study-for-the-mcat/",
       title="How Many Hours a Day Should You Study for the MCAT?", desc="Total hours divided by weeks left and study days a week, with a worked table for 2 to 6 months of MCAT prep."),
  dict(slug="behind-mcat", board="Exam Study Plans", headline="Behind on MCAT prep?", line="Hours left ÷ weeks ÷ study days.", kind="stats", data=[('260', 'hours left'), ('6', 'weeks'), ('7.2', 'hours a day')], link="/guides/behind-on-mcat-study-schedule/",
       title="Fell Behind on Your MCAT Study Schedule? How to Catch Up", desc="Triage the weeks left, work out the hours a day to catch up, and check the official MCAT reschedule rules and fees before you move your date."),
  dict(slug="behind-nclex", board="Exam Study Plans", headline="Behind on NCLEX prep?", line="Hours left ÷ weeks ÷ study days.", kind="stats", data=[('120', 'hours left'), ('3', 'weeks'), ('6.7', 'hours a day')], link="/guides/behind-on-nclex-study-schedule/",
       title="Fell Behind on Your NCLEX Study Schedule? How to Catch Up", desc="Triage the weeks left, work out the hours a day to catch up, and check the official NCLEX reschedule rules and fees before you move your date."),
  dict(slug="behind-usmle-step-1", board="Exam Study Plans", headline="Behind on USMLE Step 1 prep?", line="Hours left ÷ weeks ÷ study days.", kind="stats", data=[('200', 'hours left'), ('4', 'weeks'), ('8.3', 'hours a day')], link="/guides/behind-on-usmle-step-1-study-schedule/",
       title="Fell Behind on Your USMLE Step 1 Study Schedule? How to Catch Up", desc="Triage the weeks left, work out the hours a day to catch up, and check the official USMLE Step 1 reschedule rules and fees before you move your date."),
  dict(slug="behind-cpa", board="Exam Study Plans", headline="Behind on CPA Exam prep?", line="Hours left ÷ weeks ÷ study days.", kind="stats", data=[('100', 'hours left'), ('5', 'weeks'), ('4', 'hours a day')], link="/guides/behind-on-cpa-study-schedule/",
       title="Fell Behind on Your CPA Exam Study Schedule? How to Catch Up", desc="Triage the weeks left, work out the hours a day to catch up, and check the official CPA Exam reschedule rules and fees before you move your date."),
]

CSS = """
@font-face { font-family: "Bricolage Grotesque"; font-weight: 700; src: url("../assets/fonts/bricolage-700.woff2"); }
@font-face { font-family: "IBM Plex Sans"; font-weight: 400 600; src: url("../assets/fonts/plex-sans.woff2"); }
@font-face { font-family: "IBM Plex Mono"; font-weight: 500; src: url("../assets/fonts/plex-mono-500.woff2"); }
:root { --ink: #14213d; --muted: #4f6072; --teal: #1f8a7d; --teal-ink: #176b62; --mint: #dff3ee; --paper: #fbfdfc; --sun: #fbf3dc; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1000px; height: 1500px; }
body { background: var(--mint); color: var(--ink); font-family: "IBM Plex Sans", sans-serif; }
.pin { position: relative; width: 1000px; height: 1500px; padding: 80px 72px; display: flex; flex-direction: column; overflow: hidden; }
.blob { position: absolute; right: -180px; top: -160px; width: 620px; height: 620px; border-radius: 50%; background: var(--sun); }
.brand { position: relative; display: flex; align-items: center; gap: 16px; font: 700 34px "Bricolage Grotesque"; }
.brand img { width: 64px; height: 64px; border-radius: 16px; }
h1 { position: relative; margin-top: 64px; font: 700 96px/1.0 "Bricolage Grotesque"; letter-spacing: -0.02em; max-width: 860px; }
.line { position: relative; margin-top: 28px; font-size: 38px; line-height: 1.3; color: var(--muted); max-width: 820px; }
.card { position: relative; margin-top: auto; background: var(--paper); border-radius: 36px; padding: 44px; box-shadow: 0 30px 60px -24px rgba(20,40,60,.35); }
.url { position: relative; margin-top: 40px; display: inline-block; align-self: flex-start; padding: 18px 30px; border-radius: 999px; background: var(--teal); color: #fff; font: 600 32px "IBM Plex Sans"; }
.row { display: grid; grid-template-columns: 120px 1fr; align-items: center; gap: 20px; padding: 18px 0; border-bottom: 2px solid #e3ecea; font-size: 32px; }
.row:last-child { border-bottom: 0; }
.row b { font: 500 34px "IBM Plex Mono"; color: var(--teal-ink); }
.bar { height: 16px; border-radius: 8px; background: var(--teal); }
.timer { text-align: center; font: 500 220px/1 "IBM Plex Mono"; color: var(--ink); padding: 30px 0; }
.chips { display: flex; justify-content: center; gap: 16px; }
.chips span { padding: 14px 28px; border-radius: 999px; background: var(--mint); font-size: 30px; }
.chips span.on { background: var(--teal); color: #fff; }
.stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; text-align: center; }
.stats b { display: block; font: 500 100px/1 "IBM Plex Mono"; color: var(--teal-ink); letter-spacing: -0.04em; }
.stats span { font-size: 30px; color: var(--muted); }
.dates { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
.dates div { padding: 28px 8px; border-radius: 22px; background: var(--mint); text-align: center; font: 500 34px "IBM Plex Mono"; color: var(--teal-ink); }
.step { display: grid; grid-template-columns: 76px 1fr; gap: 22px; align-items: center; padding: 20px 0; border-bottom: 2px solid #e3ecea; font-size: 36px; }
.step:last-child { border-bottom: 0; }
.step i { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: var(--mint); font: 500 28px "IBM Plex Mono"; font-style: normal; color: var(--teal-ink); }
"""

# Printable planner pins: one per planner, linking to the exam's plan page (free generator plus the [[P]] planner).
_INSIDE = ["Exam map", "Week-by-week overview", "Daily focus pages", "Practice test and error log", "Test-day checklist"]
_PLANNERS = [("nclex-rn", "NCLEX-RN", 8, "/study-plan/nclex/"), ("nclex-pn", "NCLEX-PN", 6, "/study-plan/nclex-pn/"), ("teas", "ATI TEAS", 4, "/study-plan/teas/"),
    ("naplex", "NAPLEX", 8, "/study-plan/naplex/"), ("mcat", "MCAT", 16, "/study-plan/mcat/"), ("usmle", "USMLE Step 1", 8, "/study-plan/usmle-step-1/"),
    ("pance", "PANCE", 8, "/study-plan/pance/"), ("dat", "DAT", 10, "/study-plan/dat/"), ("gre", "GRE", 8, "/study-plan/gre/"), ("lsat", "LSAT", 12, "/study-plan/lsat/"),
    ("gmat", "GMAT", 8, "/study-plan/gmat/"), ("cpa-far", "CPA FAR", 10, "/study-plan/cpa-far/"), ("cpa-aud", "CPA AUD", 8, "/study-plan/cpa-aud/"), ("cpa-reg", "CPA REG", 8, "/study-plan/cpa-reg/")]
for _s, _n, _w, _l in _PLANNERS:
    PINS.append(dict(slug=f"{_s}-planner", board="Exam Study Plans", headline=f"{_n} {_w}-week printable planner", line="9 pages, A4 and US Letter PDFs. [[P]].", kind="steps", data=_INSIDE, link=_l,
        title=f"{_n} {_w}-Week Printable Study Planner", desc=f"A printable {_n} study planner: exam map, week-by-week overview, daily focus pages, practice test log, error log and a test-day checklist. A4 and US Letter PDFs, [[P]]. Not affiliated with the exam owner."))
PINS.append(dict(slug="bundle-planner", board="Exam Study Plans", headline="All 14 exam planners, [[B]]", line="Instead of [[ALL]] bought one by one.", kind="steps", data=_INSIDE, link="/planners/",
    title="All 14 Printable Exam Study Planners, [[B]]", desc="NCLEX-RN and PN, TEAS, NAPLEX, MCAT, USMLE Step 1, PANCE, DAT, GRE, LSAT, GMAT and the three CPA sections in one printable bundle. A4 and US Letter PDFs. Not affiliated with any exam owner."))

def visual(p):
    k, d = p["kind"], p["data"]
    if k == "weeks":
        widths = [92, 80, 70, 60, 40]
        return "".join(f'<div class="row"><b>Wk {i+1}</b><div><div style="font-size:30px;margin-bottom:10px">{t}</div><div class="bar" style="width:{widths[i]}%;{"background:#e0a83a" if i in (2,3) else ("background:#5c6f99" if i==4 else "")}"></div></div></div>' for i, t in enumerate(d))
    if k == "timer":
        return f'<div style="text-align:center;font-size:32px;color:var(--muted)">Focus block</div><div class="timer">{d}</div><div class="chips"><span class="on">25 min</span><span>45 min</span><span>50 min</span></div>'
    if k == "stats":
        return '<div class="stats">' + "".join(f"<div><b>{n}</b><span>{l}</span></div>" for n, l in d) + "</div>"
    if k == "dates":
        return '<div style="font-size:32px;margin-bottom:24px">' + ("Next review of a card" if p["slug"]=="flashcards" else "Cardiac drugs, chapter 4") + '</div><div class="dates">' + "".join(f"<div>{x}</div>" for x in d) + "</div>"
    return "".join(f'<div class="step"><i>{i+1:02d}</i><span>{t}</span></div>' for i, t in enumerate(d))

for p in PINS:
    html = f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body><div class="pin">
<div class="blob"></div>
<div class="brand"><img src="../assets/logo-512.png" alt="">FocusFlow Lab</div>
<h1>{p['headline']}</h1>
<p class="line">{p['line']}</p>
<div class="card">{visual(p)}</div>
<span class="url">thefocusflowlab.com</span>
</div></body></html>"""
    (OUT / f"{p['slug']}.html").write_text(fill(html), encoding="utf-8")

meta = [{k: p[k] for k in ("slug", "board", "title", "desc")} | {"link": "https://thefocusflowlab.com" + p["link"]} for p in PINS]
(OUT / "pins.json").write_text(fill(json.dumps(meta, indent=2, ensure_ascii=False)), encoding="utf-8")
print(len(PINS), "pins")
