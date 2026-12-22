# AI-use log

The brief: "what you asked, what you kept, what you changed. Honest use that you can
explain is not penalized."

**Tool:** Claude Code (Anthropic's Claude), used by Zeyad from 19 to 21 December 2026
on his computer, with access to the project folder and WSL.

**Summary:** most of the code and documents in this repository were written by Claude
Code from our requests. Everyone must still be able to explain every line of their
own part; that is what `SysPet-Study-Guide.pdf` is for. **Each member should add
their own entries** below for anything they ask an AI from now on.

| Date | What we asked | What it produced | What we kept / changed |
|---|---|---|---|
| 19 Dec | Read the project PDF and make a plan; the pet is Miro, from our photo; one part per member | A plan, then the whole project: the four parts, `docker-compose.yml`, `config/miro.conf`, the READMEs, `DESIGN.md` and the evidence templates, one Git branch per part | Kept |
| 19 Dec | Install what is missing (WSL) | Installed `docker.io`, `docker-compose-v2` and `shellcheck` in WSL | Kept |
| 19 Dec | How do we test the different moods? | The `?mood=` preview in the page, and the stress commands | Kept |
| 19-20 Dec | A text-to-image prompt for the UI, with Roy the dog; then a "more advanced and creative" one | Two prompts. Zeyad made the pictures with an image generator and put them in the folder | The first design was too plain; we used the second: the house |
| 20 Dec | Use the new pictures | The house page (`index.html`, `house.js`, `style.css`), the pictures cut into rooms, the report restyled | Kept (tag `house-ui`) |
| 20 Dec | Raise the CPU for 20 seconds | A short CPU test | Used to check the tired mood |
| 20 Dec | A more realistic, less cartoony design | A version with the real photos of Miro and Roy, with retouched eyes, and brass gauges | **Rejected**: we went back to the house (kept as tag `realistic-ui`) |
| 21 Dec | A PDF to study the project for the discussion | `SysPet-Study-Guide.pdf` (not in the repository) | Kept |
| 21 Dec | Remove the "Co-Authored-By: Claude" line from the commit messages | Rewrote the commit messages; this log is where the AI use is recorded instead | Kept |
| 21 Dec | Do as much of what is left as possible | Ran Zeyad's stress diary on his machine, the brain's backtest and a slow CPU ramp; wrote the bug stories (reproduced again), this log, a draft decision log, and filled in the measured thresholds in `DESIGN.md` | Kept; the decision log was rewritten to be concise on 22 Dec |
| 22 Dec | Decide the final limits | The final thresholds from the measurements, written in `DESIGN.md` and `config/miro.conf`; no value changed | Kept |

## What the AI did *not* do

- The ASCII faces in `web/moods.js` were written by Claude Code, and the house
  pictures were generated from its prompt. None were drawn by hand.
- It did not take the other members' stress diaries: those must be done on their own
  computers.
- It did not push anything to GitHub or open pull requests.
