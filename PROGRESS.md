# Part A · 23 December 2026

Branch `run/day-1`. Await Mustafa's **go** after Part A. The launch brief and later instructions in `docs/prompts/` take precedence over the plans. Use longitude −0.176 to −0.072 and latitude 51.498 to 51.516. Keep the larger source grid for skyline and later expansion. Start Job 1 at Westminster Bridge after go.

## A1 · Tools

Git 2.56.1.windows.2, Node 26.15.1, Python 3.13.17, Blender 5.3.1, Chrome 159.0.8154.113 and Codex CLI 0.180.0-alpha.5. The initial storage check found 153.6 GB free. Mustafa freed space, taking it to 332 GB. The later check passed with 329.7 GB free.

## A2 · Packages and comparison material

- Exact JS dependencies in `package-lock.json`. npm ran with a project-local cache and lifecycle scripts disabled. Offline npm dependency inspection passed. Node loaded Three r188, initialized Rapier 0.21.0 and read the Blender proof with glTF-Transform.
- Windows blocked ensurepip in its private temporary directory. Used command-local TEMP and TMP under ignored `checks/out/`, and uv 0.14.0 from the official PyPI Windows wheel verified against the index SHA-256. All Python wheels came from the official PyPI index and installed into `.venv/`. See `requirements.lock` for all 22 versions. The plan pins Python 3.13 and names the packages without individual versions.
- See [credits](CREDITS.md). Verified Poly Haven downloads against publisher file sizes and digests. Converted the 95 MB tree buffer and its textures into a 24.7 MB compressed GLB and reopened it. Original tree files stay in ignored raw storage. Stored four CC0 Kenney interface effects.
- Fetched origin and merged its main commit 39ede7c at 4a78ee6. Confirmed 102 photos across ten folders plus SOURCES.md and VISUAL-NOTES.md. Read the notes before selecting more references. Aim for a pink-orange sunset after rain, cooler shadows and broken wet reflections. Photos are for comparison only. Keep logos out of the game.
- Commons search returned busy errors. Used article and category listings to locate Commons files and included the Wikimedia thumbnail host. Downloaded one photo at a time, six per additional landmark. All 162 JPEGs decode, have distinct hashes and have source records. The 60 additions have individual author and licence links in each folder.

## A4 · Partial sandbox proof

- The desktop session has a broad host policy. The launcher limits full-access project work to Git status, diff, log, add, commit, switch, branch, fetch and merge. It uses process-local author and committer variables for Mustafa-OS. No active project hooks were present. Two consecutive prompt-free commits edae539 and f51d0cf saved the instructions. This launcher convention applies to this session. Keep Git configuration and hooks untouched.
- The plain CLI failed to inherit the registered app identity. Used the packaged app context to invoke the Windows restricted-token sandbox with the project as working directory. Verified a restricted token. The managed sandbox service was unavailable to the CLI. A sandbox scratch commit worked. The project Git directory denied writes, hence the agreed Git exception. The offline proxy still permits direct sockets. After go, use only local resources and perform no internet requests, including fetch.
- Blender rendered a 640 × 360 PNG with Cycles OptiX on the RTX 5060 Ti. Moved the fallback OptiX cache under checks/out and set OPTIX_CACHE_PATH there for subsequent commands. Blender also exported a 1,936-byte GLB. Vitest 5.1.2 passed the PNG check using its thread pool after Windows denied the fork pool. Python imported pyproj 3.8.0, rasterio 1.5.2, shapely 2.2.0 and osmium 4.4.0. Pytest 9.2.0 passed the coordinate, geometry and terrain check.
- **Blocked** Chrome via Playwright failed to spawn with EPERM. Direct headless Chrome failed to create its Mojo channel with Windows access denied, including with a project-local profile, TEMP and TMP. No screenshot. Browser checks remain required. Keep both sandboxes active. Proof files, scripts and logs are under ignored `checks/out/`.

## A5 · Handoff

AC sleep is set to Never. The Windows Update pause could not be verified. System settings have been left to Mustafa. Internet use ends at go by instruction. Wait for go before any game jobs.
