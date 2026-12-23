# Mustafa-OS, 23 December 2026

the reference photos are ready on GitHub ([https://github.com/Mustafa-OS/london-race](https://github.com/Mustafa-OS/london-race)). Fetch origin and merge origin/main into your current branch without losing any of your work. Confirm that references/ has 102 photos in ten folders, plus SOURCES.md and VISUAL-NOTES.md.

Read VISUAL-NOTES.md before any visual work. It describes the look I want: just after rain at sunset. Use the photos only to compare against. Do not put them in the game or copy logos from them.

Then finish Part A, show me every A1-A5 result, and wait for go.

---

Yes, option 1. Install the project's Python packages inside the project folder, in the same restricted sandbox, from the official PyPI index only. Use the versions in the plan and record the exact versions installed.  The temp folder problem may affect other tools too. Try a temp folder inside the project, ignored by Git, by setting TEMP and TMP for your own commands only. Don't change Windows settings or permissions.  Then prove these work in the sandbox: import pyproj, rasterio, shapely and osmium, run pytest, run a small Blender export, and take a Chrome screenshot. Show me the results.  You may make similar small fixes without asking if they stay inside the project folder and the restricted sandbox, cost nothing, and don't weaken a test. Write each one in PROGRESS.md. Still ask me about anything that needs more access.
