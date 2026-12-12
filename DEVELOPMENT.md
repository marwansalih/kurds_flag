# Development

How to work on the app, how a change goes live, the one-time GitHub settings, and how to roll back (issue #16).

## Run it

- `npm ci` once, to install the development tools. The app itself has no dependencies to install.
- `npm run dev`: the Vite dev server, which reloads as you edit.
- `npm run serve`: the repository root as GitHub Pages serves it today, at http://localhost:4173.
- `npm run build`: the production build in `dist/`.

## Check and test

- `npm run check`: types (normal and strict), lint and formatting. `npm run format` fixes the formatting.
- `npx playwright test`: the browser tests against the repository root. `npm run test:dist` runs them against the build.
- Golden images: after an intended change to how something is drawn, update them with `npx playwright test <file> --update-snapshots`, then look at the new images before committing them.
- TESTING.md lists what the tests cover and the manual checklist for real phones (#7).

## How a change goes live

1. Every change goes through a pull request. CI (`.github/workflows/ci.yml`, job `smoke`) runs the checks and the tests on the root and on the build.
2. Merging into `main` starts **Deploy** (`.github/workflows/deploy.yml`). It builds `dist/`, runs the checks and the whole test suite against it, and only then deploys it to GitHub Pages.

Until the Pages source is "GitHub Actions" (below), GitHub also publishes `main` straight from the branch on every push ("pages build and deployment"), with no tests. That untested copy is live for about three minutes, until Deploy replaces it with the tested build. If Deploy's tests fail, the untested copy stays live.

## One-time settings (owner)

Only the repository owner can change these. They can't be changed from a pull request.

**1. Deploy the build through GitHub Actions**
1. Open the repository on GitHub: **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Open **Actions → Deploy → Run workflow**, choose `main`, and run it.
4. When it's green, open https://marwansalih.github.io/kurds_flag/ and check that the app loads, a photo can be framed and saved, and the language menu works.

**2. Protect `main`**
1. Open **Settings → Rules → Rulesets → New ruleset → New branch ruleset**. Older GitHub shows **Settings → Branches → Add branch protection rule** instead.
2. Name it `main`, set **Enforcement status** to **Active**, and under **Target branches** add the default branch.
3. Turn on:
   - **Restrict deletions**
   - **Require a pull request before merging**, leaving **Required approvals** at 0 (GitHub doesn't let you approve your own pull request)
   - **Require status checks to pass**, adding the check `smoke`
   - **Block force pushes**
4. Save. From then on, every change to `main` needs a pull request with green CI.

## Roll back

If a deploy breaks the site, use the first option that fits:

1. **Revert the pull request.** Open the merged pull request on GitHub and press **Revert**. GitHub opens a pull request that undoes it. Merge it once CI is green; Deploy then puts the previous version live within minutes.
2. **Redeploy an earlier version, faster.** Open **Actions → Deploy**, open the last run that deployed a good version, and press **Re-run all jobs**. It builds, tests and deploys that run's commit again. The next merge into `main` deploys as usual, so revert the bad change as well.
3. **If Deploy itself is broken.** Set **Settings → Pages → Source** back to **Deploy from a branch**, with `main` and `/ (root)`. Pages then serves the repository root, which needs no build. Switch back to **GitHub Actions** once Deploy works again.

After a rollback, people who have the app open see "New version available: Reload". Reloading gives them the rolled-back version, because the service worker's version changed.
