# Design

## Context

- A CI workflow exists for pushes to `main` and for pull requests. Before this change, it built the image without starting it, and there were no versions.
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

**The published image is the tested one.** The release workflow builds the image for each platform, starts it, checks it and then publishes the same layers with the tags `0.2.0`, `0.2` and `latest`, and from `1.0.0` on also with the major version, such as `1`. It is built for amd64 and arm64, so that a Raspberry Pi works too.

**The registry of GitHub.** The image is `ghcr.io/nirostar/liederfunke`. The release workflow logs in with its own short-lived token, so no further account or secret is needed. Repository and image are public, so servers need no login. Docker Hub was the alternative, but it needs a stored token and limits anonymous downloads. An internal Harbor does not replace a public registry, because the hosted runners of GitHub probably cannot reach it. Harbor can fetch the image from there instead, and the servers then only use Harbor. The address of the image is a setting on the server, so both ways work with the same files.

**Servers pull.** A systemd timer runs a script every 5 minutes, and a new version is started at once, even during a session. The phones reconnect after the restart. Waiting for the end of all sessions was the alternative, but it needs a way for the script to ask the app. No server has to be reachable from outside, and no access to the servers is stored in GitHub. Webhooks of GitHub would save at most these 5 minutes, but every server would have to be reachable from outside and keep a secret. Watchtower is not used: the original project is archived, and it needs full access to the container engine.

**The update script returns to the last good image.**
1. Remember the image that is running.
2. Pull the configured version. Stop here if it is the same image or one that failed before.
3. Start it and wait for the health check.
4. If it fails, start the remembered image again, remember the failed one, and exit with an error, so that the timer shows up as failed.

**One command installs a server.** `deploy/install.sh` can be piped into a shell with curl or wget. It asks for the folder, by default the current one, loads the templates from `deploy/` into it, creates `.env` only if there is none, starts the app and asks whether to enable the timer. The answer is no by default and without a terminal, because an update restarts the app without asking. Running it again renews the templates. It refuses a folder with the compose file of something else, and a second installation next to an existing one, which would replace the running songbook by an empty one. The automatic update changes only the image, because replacing scripts that run as root would be harder to undo. A change of the templates that servers need is a breaking change.

**The operator chooses how far updates go.** `LIEDERFUNKE_VERSION` in `.env` is a line such as `0.2`, from `1.0.0` on a major version such as `1`, a fixed version such as `0.2.0`, or `latest`. The README recommends `latest` before `1.0.0`, so that new features arrive without a manual step, and the major version afterwards: the server then gets features and fixes, but never a breaking change on its own. The script cannot notice a version that starts but shows songs wrongly.

**A change is breaking if someone has to act after the update.** Examples are a renamed setting, song files that must be changed, or another port or folder in the container. A large new feature is not breaking. The owner decides when `1.0.0` comes, with `Release-As: 1.0.0` in a commit.

**Private songs stay outside.** They are a mounted folder and never part of an image or a build. They keep their own way of updating.

## Risks / Trade-offs

- [A broken release passes the health check] → The phone tests run before every release. The operator can set an older version in `.env`.
- [An action is taken over by someone else] → Actions are pinned to a commit, and only the job that publishes may write images.
- [A commit has the wrong type or an unclear text, and the changelog with it] → The owner reads the release pull request before merging. After the merge of a commit, its text can only be corrected in the changelog.
- [The token for release pull requests expires] → The release workflow fails visibly. `AGENTS.md` names the token and its rights.
- [The app has no login] → Everyone who reaches the server can read the private songs. The README says so next to the instructions for servers.
