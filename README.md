# Smart Scrum Poker - Jira Cloud Forge app

Jira Cloud (Forge) app that adds an **Estimate in Scrum Poker** menu item to the backlog view:

- `jira:sprintAction` - in the actions (`...`) menu of **every sprint card** on the backlog page
  (e.g. `/jira/software/c/projects/SSP/boards/2/backlog`)
- `jira:backlogAction` - in the more actions (`...`) menu of the **backlog section** itself

Clicking it opens a small modal that automatically redirects (new tab) to the poker session
creation page of the Smart Scrum Poker frontend:

```
{pokerBaseUrl}/poker/create?source=jira-backlog&cloudId=...&siteUrl=...&projectId=...&projectKey=...&boardId=...&sprintId=...&sprintState=...
```

The query params carry everything the poker frontend needs later to fetch the sprint/backlog
ticket titles through the board service (after the user logs in with their Atlassian account
via the identity service). `sprintId` / `sprintState` are only present for the sprint action.

## Project layout

```
manifest.yml              Forge app descriptor (modules, resources, runtime)
src/index.js              Backend resolver - serves the poker base url config
src/frontend/index.jsx    UI kit modal - builds the url, auto-opens it, fallback button/link
```

## Prerequisites

- Node.js 20+ (nvm4w: `nvm use 22`)
- Forge CLI: `npm install -g @forge/cli`
- An Atlassian cloud site where you are admin (your dev/test site)
- `forge login` with an API token from https://id.atlassian.com/manage-profile/security/api-tokens

## First time setup

```bash
cd atlassian_plugin
npm install

# one time: creates the app id in the Atlassian developer console and
# writes it into manifest.yml (replaces the placeholder)
forge register

# build + deploy to the Atlassian-hosted runtime (default env: development)
forge deploy

# install onto your Jira site (interactive: pick the site, product = Jira)
forge install
```

After install, open the backlog page of a scrum project, open the `...` menu of a sprint
card (or of the backlog section) and click **Estimate in Scrum Poker**.

## Environments and the poker base url

The redirect target is environment-specific, driven by the `POKER_FRONTEND_BASE_URL`
Forge environment variable, which is configured per Forge environment. Mapping:

| Target    | Forge environment | Poker base url                              |
| --------- | ----------------- | ------------------------------------------- |
| local ssp | `development`     | `https://localhost.balazskrizsan.com:3010`  |
| UAT       | `staging`         | `https://smartscrumpoker.balazskrizsan.com` |
| prod      | `production`      | `https://smartscrumpoker.com`               |

npm scripts wrap the variable setup and the deploy into one step:

```bash
npm run release:local   # vars + deploy to development (targets local ssp)
npm run release:uat     # vars + deploy to staging     (targets UAT)
npm run release:prod    # vars + deploy to production  (targets prod)
```

The individual steps are also available: `vars:local` / `deploy:local` (and the
`uat` / `prod` pairs). Variables persist per environment, so re-setting them on
every release is just a safety net keeping the two consistent.

Install the environment you want to test onto your site:

```bash
forge install -e development   # or: staging / production
```

Notes:

- A site carries one environment of the app at a time - installing a different
  environment replaces the previous installation on that site.
- The variable is read on every modal open. If it is missing in the active
  environment, the modal shows a warning and falls back to the production URL,
  which makes a misconfigured environment visible during testing.

## Development loop

```bash
forge tunnel   # proxies invocations to your local machine, hot reload
```

Or simply iterate with `forge deploy` - the installed app picks up new deployments
automatically, no reinstall needed.

## Expected platform behaviour (not bugs)

- Opening an external URL from a Forge app always shows an Atlassian consent prompt
  ("this app wants to open an external link") before the new tab opens. There is no way
  around it; it is one extra click by design.
- The menu item only appears on **scrum** boards (sprint actions do not exist on kanban).
- v1 shows a generic app icon in the menu; a custom icon can be added later via the
  `icon` property in `manifest.yml`.

## Roadmap

- [ ] v2: poker frontend reads the query params and fetches sprint/backlog ticket titles
      through the board service using the user's Atlassian OAuth session (identity service login)
- [ ] v3: write the voted story points back to the Jira issues
      (needs `write:issue:jira` / `write:jira-software` scopes + re-approval on upgrade)
