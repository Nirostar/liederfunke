# Tasks

## 1. Before the first upload

- [x] 1.1 Answer the open questions in the design; verify that the design names the decisions
- [x] 1.2 Check the history, texts and licences for anything that must not be public; verify by listing what was searched and found
- [x] 1.3 The owner agrees to the upload and creates the token for release pull requests; verify that CI passes on `main`

## 2. Checks

- [x] 2.1 Split CI into jobs that run in parallel; verify that a failing test in each job fails the run
- [x] 2.2 Start the image in CI and wait for its health check; verify with an image that does not start
- [x] 2.3 Protect `main` and require the checks; verify that a pull request with a failing check cannot be merged
- [x] 2.4 Pin the actions and get pull requests for updates of packages, base image and actions, with commit messages in the same form; verify that the configuration is accepted
- [x] 2.5 Check the messages of all commits of a pull request; verify with a message without a type

## 3. Releases

- [x] 3.1 Set up release-please; verify with a dry run that it proposes version `0.1.0` and a changelog with the features so far
- [x] 3.2 Create the release pull request, the tag and the GitHub release; verify that CI runs on the pull request, and with version `0.1.0`
- [x] 3.3 Publish the tested image for amd64 and arm64 with its tags; verify the tags for `0.1.0` and, in a dry run, for `1.0.0`, by starting both images, and that only the example songs are offered

## 4. Servers

- [x] 4.1 Add a compose file for the published image with registry and version in `.env`; verify with a fixed version
- [x] 4.2 Write the update script; verify a new version, nothing new, an unreachable registry, a version that does not start, and the run after it
- [x] 4.3 Add the systemd timer; verify that it starts the update and that a failed update is visible
- [x] 4.4 Write the installation command; verify on a Linux with systemd with curl and wget, that automatic updates are off by default, that running it again keeps settings and songs, and that a failed update is visible
- [x] 4.5 Explain installation, updates, the recommended version setting, Harbor and the missing login in the README; verify by following it on an empty server
