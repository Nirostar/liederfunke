# Proposal

## Why

Whoever develops the songbook or tries it out must first follow a link and create an account, and again for every new data folder. Testing with several people takes even longer.

## What Changes

- `DEV_USERS=admin:admin,ben:secret` creates these accounts when the server starts. The first one is an administrator.
- `npm run serve` uses `admin:admin` unless `DEV_USERS` says otherwise. The image and the installation set nothing.
- The server writes a warning to its log, and the app warns administrators after every loading.
- Without the setting, these accounts disappear at the next start.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `accounts`: Accounts for development that come from a setting.

## Impact

The start of the server, the answer of `/api/me`, a warning below the top bar, `npm run serve`, translations and the README.
