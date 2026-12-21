# CP-11 to CP-14: free and paid access, and AI drawing reading

Rajeev decided on 22 Dec 2026: free users may save a little, the paid difference must be real, and AI should read the
drawings. This replaces decisions 2 and 3 in `TASK-CP-MASTER-PLAN.md`. Limits are Claude's proposal until Rajeev confirms
them. Nothing here is assigned to a builder yet.

## CP-11 Free and paid limits

| | Free | Paid |
|---|---|---|
| Saved projects | 1 | Many |
| Drawings per project | 5 | Many, within the storage limit |
| Build plan, checks and progress | Full, saved | Full, saved |
| Workers | 5 | No limit |
| Material and expense entries | 30 in total | No limit |
| Print | Project summary | All reports, wage sheet and CSV |
| AI drawing reading | 1 sheet to try | Monthly quota |
| Other phone, owner and engineer together | No | Yes (needs cloud save) |

Rules
- **Never locked:** engineer warnings, hold points, the calculation of a saved member, opening old records, and backup.
- Work already saved above a limit stays readable, editable and exportable. The limit only stops adding more.
- Limits live in one config, not scattered through screens. Engines never know about plans.
- Limits are built now and switched on the day someone can actually buy. Before that they would be a dead end.
- A browser-only limit can be bypassed. The real paid value is therefore cloud save, sharing and AI, which the server checks.

## CP-12 AI drawing reader (server)
- The browser sends one page the user chose to our own endpoint. The provider key stays on the server.
- Only after login, with a per-user quota, a file-size limit, a rate limit and a monthly spending cap.
- The file is not stored by us and not logged. Use a provider tier whose terms exclude training on submitted files.
- Text in a drawing is data. It can never act as an instruction to the model. Output must match a fixed schema or it is rejected.
- Output per value: `{ field, value, unit, pageRegion, sheetNumber, unclear }`. No value is guessed; unreadable = `unclear`.

**What AI may propose:** sheet number, title and revision; plot and room sizes; storeys; member marks; footing, column, beam and
slab sizes; written bar notes such as "12Ø @ 150 c/c"; grades and cover from the general notes.
**What AI may not do:** calculate quantities, count members as final, choose steel or sizes, fill a missing dimension, confirm a
hold point, or approve anything. Published tests on construction drawings find models good at printed text and unreliable
at counting and symbols, so counts are always entered by the user.

## CP-13 Review screen (UI)
- Before upload, every time: "यह ड्रॉइंग पढ़ने के लिए हमारे सर्वर और AI सेवा को भेजी जाएगी।" with भेजें and ख़ुद भरूँगा. No default yes.
- Each proposed value sits beside the enlarged part of the drawing it came from: सही है, बदलें, or पता नहीं.
- No "accept all". Only confirmed values enter the form. They are saved as AI-proposed and user-confirmed, so reports can show it.
- Two sheets that disagree are shown together. The user or the engineer picks.
- Typing everything by hand always works, also when AI is down or the quota is used up.

## CP-14 Login, payment and cloud save
Separate approval: provider, price, refund rule, privacy text and data deletion.

## Existing promises this changes
The site says nothing is uploaded, CSP blocks other hosts, `apps/api` is a forbidden folder and `content/pages/privacy.md` is
human-only. The planner badge must change to "ड्रॉइंग सिर्फ़ आपकी अनुमति से भेजी जाती है" before AI goes live. "No AI in
calculations" stays true. Rajeev approves the new privacy text himself.

## Gate before building CP-12
1. Collect 10 real Indian house drawings, with the owner's permission: clean PDF, scan and phone photo.
2. Type the correct values by hand first.
3. Run at least two AI providers on all of them. Record right, wrong and unclear per field, and the cost per sheet.
4. A wrong value shown without `unclear` is the serious failure. A field type that fails often is left out of version 1.
