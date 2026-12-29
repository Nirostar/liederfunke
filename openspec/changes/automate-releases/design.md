# Design

## Context

- A CI workflow exists for pushes to `main` and for pull requests. It runs all checks and tests, and builds the image without starting it. It has never run, because the repository has no remote.
- `package.json` has the version `0.0.0`, and there are no tags.
- The image contains only the public songs. It has a health check that asks for `/songs.json`.
- A restart interrupts sessions. The phones reconnect, and the leader restores the state.
- GitHub cannot reach servers in an internal network.

## Goals / Non-Goals

**Goals:**
- A release takes one decision by a person and no manual steps.
- The changelog is written for people who sing, not for developers.
- A server survives a broken release without help.

**Non-Goals:**
- A release for every merge.
- Updates without any interruption.

## Decisions

**release-please for versions and changelog.** It reads the commit messages on `main`, keeps a release pull request with the next version and `CHANGELOG.md`, and creates the tag and the GitHub release when that pull request is merged. No extra files are needed for a change. Changesets was the alternative: it allows texts written for the changelog, but every pull request needs one more file.

**Conventional Commits.** `feat` raises the minor version, `fix` the patch version, and other types appear neither in the changelog nor cause a release. Before `1.0.0`, a breaking change raises only the minor version (`bump-minor-pre-major`). The existing history was rewritten to this form before the first upload, so the changelog of the first version lists the features so far. Versions begin with `0.1.0`, and nothing goes to npm.

**Only `main` and short topic branches.** A topic branch starts from `main` and returns to it through a pull request, so `main` always works. A `development` branch would separate finished from published work, but the release pull request already does that: `main` can be ahead without any server noticing. A branch such as `release/0.2` is created from its tag only when an old version has to be repaired.

**Rebase instead of squash or merge commits.** The history stays linear and every commit message counts, so CI checks every commit of a pull request, not only its title.

**A token of its own for the release pull request.** Pull requests that a workflow creates with the default token do not start CI, so the required checks would never run on them. release-please therefore gets a token that is limited to this repository.

**One workflow for tag, release and image.** Tags that a workflow pushes with the default token do not start other workflows. The image is therefore published by the workflow that creates the tag.

**The published image is the tested one.** The release workflow builds the image once, starts it, checks it and then publishes it with the tags `0.2.0`, `0.2` and `latest`, and from `1.0.0` on also with the major version, such as `1`. It is built for amd64 and arm64, so that a Raspberry Pi works too.

**Docker Hub as the public registry.** An access token that may only write to this one repository is stored as a secret in GitHub, if the registry allows such a limit. Login without a stored token needs a paid organisation at Docker. An internal Harbor does not replace this: the hosted runners of GitHub probably cannot reach it. Harbor can fetch the image from Docker Hub instead, as a proxy cache or by replication, and the servers then only use Harbor. The address of the image is a setting on the server, so both ways work with the same files.

**Servers pull.** A systemd timer runs a script at night, because a restart interrupts sessions. No server has to be reachable from outside, and no access to the servers is stored in GitHub. Watchtower is not used: the original project is archived, and it needs full access to the container engine.

**The update script returns to the last good image.**
1. Remember the image that is running.
2. Pull the configured version. Stop here if it is the same image or one that failed before.
3. Start it and wait for the health check.
4. If it fails, start the remembered image again, remember the failed one, and exit with an error, so that the timer shows up as failed.

**The operator chooses how far updates go.** `LIEDERFUNKE_VERSION` in `.env` is a line such as `0.2`, from `1.0.0` on a major version such as `1`, a fixed version such as `0.2.0`, or `latest`. The README recommends the major version, and `0.2` or its successor before `1.0.0`: the server then gets features and fixes, but never a breaking change at night. The script cannot notice a version that starts but shows songs wrongly.

**A change is breaking if someone has to act after the update.** Examples are a renamed setting, song files that must be changed, or another port or folder in the container. A large new feature is not breaking. The owner decides when `1.0.0` comes, with `Release-As: 1.0.0` in a commit.

**Private songs stay outside.** They are a mounted folder and never part of an image or a build. They keep their own way of updating.

## Risks / Trade-offs

- [A broken release passes the health check] → The phone tests run before every release. The operator can set an older version in `.env`.
- [Someone gets hold of the registry token] → It belongs to one repository only, and actions are pinned to a commit.
- [A commit has the wrong type or an unclear text, and the changelog with it] → The owner reads the release pull request before merging. After the merge of a commit, its text can only be corrected in the changelog.
- [The token for release pull requests expires] → The release workflow fails visibly. The README names the token and its rights.
- [Anonymous downloads from Docker Hub are limited] → One download per server and night is far below the limit. Harbor avoids it.
- [The app has no login] → Everyone who reaches the server can read the private songs. The README says so next to the instructions for servers.

## Open Questions

- Do the servers use Docker Hub directly or an internal Harbor?
- Do the servers run Linux with systemd and Docker Compose? The timer and the script assume it.
- What are the names of the GitHub repository and of the image?
- Should the first release be public, or should repository and image stay private at first? A private image needs a login on every server.
