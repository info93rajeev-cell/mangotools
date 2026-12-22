# Independent test round for the Construction Planner (#466)

Rajeev asked on 22 Dec 2026 for three separate testers with three separate reports. Claude compares them and decides the fixes.
**Testers do not fix, merge or deploy anything, and do not read each other's reports.**

## Test house
`docs/construction-planner/test-house/`: original drawings of a small G+1 house made for this test. A-01, S-01 to S-04 as PDF, plus S-01
and S-02 as a poor scan and a phone photo. They are not a design and not for construction. The house has 14 marks and 59 pieces.
S-04 deliberately disagrees with the slab schedule (120 against 125 mm). `answer-key.csv` holds concrete and counts for both floors:
**work out your own answers from the drawings first, open the key only afterwards.**

## Where to test
The real page with site header and footer: the Cloudflare preview named in your message, never a harness. Use a fresh browser profile.

## Who tests what (nobody tests mainly their own code)
**Tester 1, Claude agent: site engineer.** Upload the drawings. Enter all marks with Method A, k 3. Compare concrete, bar counts, cutting lengths and steel with
your own calculation from the documented method. Check BBS, CSV, printed report, a changed member, revision comparison, reload, backup and restore.
Is anything missing, misleading or unsafe for real site use?

**Tester 2, Codex: first-time home owner.** Hindi, 390 px phone, knows nothing about engineering. From opening the page to: plan made, drawing added, two
workers, three days of attendance, an advance, cement bought and used, one expense, first stage finished, "what is next?" answered, engineer view found and left.
Note every word not understood, every wrong tap, every dead end, every English word in Hindi mode. Also keyboard use, zoom to 200 %, contrast.

**Tester 3, Antigravity: data and money.** Try to lose or corrupt data: reload mid-entry, two tabs, backup with and without drawings, restore as copy and
replace, damaged file, an old v2 backup, a full disk message, Hindi and `<script>` names, 0, negative, very large and decimal values, dates before the start,
wage changed after attendance, paid more than the bill, removed worker, storeys changed after work started, 60 workers for a year. Check totals by hand.
Check that nothing is sent to any other host.

## Report
One GitHub comment on #466 titled `Test report: <tester>`, only from what you really did:
1. What was tested, on which URL and commit, and what was not tested.
2. Findings, worst first: steps, expected, actual, screenshot (JPEG), severity. **S1** wrong number, lost data or unsafe advice. **S2** blocks the task.
   **S3** confusing or ugly. **S4** small.
3. What worked well.
4. A plain verdict: would you give this to a real person building a house today?
No invented results. A step that could not be done is reported as not done.

After EV-2 to EV-4 are merged, the same three testers repeat the round for drawing marks and progress.
