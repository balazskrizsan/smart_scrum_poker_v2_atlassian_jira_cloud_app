// Switches or captures the Forge app id in manifest.yml for multi-account setups.
//
// Why this exists: one codebase, two fully independent Atlassian accounts
// (dev and UAT). The Forge app identity lives in manifest.yml `app.id` and is
// tied to the developer console of the account that registered it. This script
// rewrites that single line so the same source can be deployed as either app.
//
// Usage:
//   node scripts/forge-app.js use <alias>      -> writes the alias' app id into manifest.yml
//   node scripts/forge-app.js capture <alias>  -> reads the current id from manifest.yml
//                                                 (right after `forge register`) and stores
//                                                 it in forge-apps.json under the alias
//   node scripts/forge-app.js current          -> prints the alias + id currently in manifest.yml

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MANIFEST = path.join(ROOT, 'manifest.yml');
const APPS_FILE = path.join(ROOT, 'forge-apps.json');

const APP_ID_PATTERN = /ari:cloud:ecosystem::app\/[0-9a-f-]+/;

const fail = (message) => {
    console.error(`forge-app: ${message}`);
    process.exit(1);
};

const readApps = () => JSON.parse(fs.readFileSync(APPS_FILE, 'utf8'));

// Two aliases pointing at the same app id is never legitimate: each account owns
// its own registered app. Guard against it so a hand-edited forge-apps.json fails
// loudly instead of deploying the wrong account's app.
const findDuplicateId = (apps) => {
    const ownerById = {};
    for (const [alias, id] of Object.entries(apps)) {
        if (!id) continue;
        if (ownerById[id]) {
            return [ownerById[id], alias, id];
        }
        ownerById[id] = alias;
    }
    return null;
};

const writeApps = (apps) => {
    fs.writeFileSync(APPS_FILE, `${JSON.stringify(apps, null, 2)}\n`);
};

const readManifestId = () => {
    const manifest = fs.readFileSync(MANIFEST, 'utf8');
    const match = manifest.match(APP_ID_PATTERN);
    if (!match) {
        fail('no app id found in manifest.yml');
    }
    return match[0];
};

const writeManifestId = (id) => {
    const manifest = fs.readFileSync(MANIFEST, 'utf8');
    if (!APP_ID_PATTERN.test(manifest)) {
        fail('no app id found in manifest.yml to replace');
    }
    fs.writeFileSync(MANIFEST, manifest.replace(APP_ID_PATTERN, id));
};

const [command, alias] = process.argv.slice(2);

if (command === 'current') {
    const id = readManifestId();
    const apps = readApps();
    const currentAlias = Object.keys(apps).find((key) => apps[key] === id) || '(unknown)';
    console.log(`manifest.yml app id: ${id} [${currentAlias}]`);
    process.exit(0);
}

if (!alias || !(alias in readApps())) {
    fail(`unknown alias "${alias || ''}" - known aliases: ${Object.keys(readApps()).join(', ')}`);
}

if (command === 'use') {
    const apps = readApps();
    const duplicate = findDuplicateId(apps);
    if (duplicate) {
        fail(
            `aliases "${duplicate[0]}" and "${duplicate[1]}" both point at ${duplicate[2]} - ` +
            'each account must own its own registered app. Set the wrong alias back to null in ' +
            'forge-apps.json and re-run the matching .cmd so `forge register` creates a separate app.'
        );
    }
    if (!apps[alias]) {
        fail(
            `no app id stored for alias "${alias}" yet - log in with that account, run ` +
            `\`forge register\`, then \`npm run app:capture:${alias}\``
        );
    }
    writeManifestId(apps[alias]);
    console.log(`manifest.yml app id set to ${apps[alias]} [${alias}]`);
} else if (command === 'capture') {
    const id = readManifestId();
    const apps = readApps();
    const otherOwner = Object.keys(apps).find((key) => key !== alias && apps[key] === id);
    if (otherOwner) {
        fail(
            `the manifest already contains the "${otherOwner}" app's id - nothing new to capture. ` +
            'Run `forge register` first so a separate app is created for this alias.'
        );
    }
    apps[alias] = id;
    writeApps(apps);
    console.log(`captured ${id} as alias "${alias}" in forge-apps.json`);
} else {
    fail(`unknown command "${command || ''}" - use: use | capture | current`);
}
