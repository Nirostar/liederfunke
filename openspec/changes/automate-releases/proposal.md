# Proposal

## Why

There are no versions yet. Whoever runs the songbook has to build the image from the source, cannot see what changed, and has to update every server by hand. Servers in an internal network should get new versions on their own, and a broken version must not leave a group without its songs.

## What Changes

- Give every release a version, an entry in the changelog, a git tag and a GitHub release.
- Derive the version and the changelog from the commit messages, which follow Conventional Commits.
- Publish the image of every release to a container registry.
- Start the image in CI and check that it answers, before a change can be merged.
- Offer one command that installs the songbook on a server.
- Offer a script and a timer that update a server, if the operator wants it, and return to the previous version if the new one does not start.
- Keep dependencies, the base image and the CI actions up to date with pull requests.

Out of scope: deploying from GitHub into the internal network, a login for the app, several servers behind one address, and updating the private songs.

## Capabilities

### New Capabilities

- `releases`: How a change becomes a version that others can run and understand.

### Modified Capabilities

- `self-hosting`: A server can run a published version and update itself.

## Impact

CI workflow, a new release workflow, `package.json`, `CHANGELOG.md`, a compose file and an update script for servers, README and `AGENTS.md`. The app itself does not change.

It needs a GitHub repository, whose registry also holds the image, and a token for release pull requests, which the owner creates. Nothing becomes public before the owner agrees.
