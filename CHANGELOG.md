# Changelog

## [0.6.0](https://github.com/Nirostar/liederfunke/compare/v0.5.0...v0.6.0) (2027-01-02)


### Features

* Create users for development from a setting ([eb03d49](https://github.com/Nirostar/liederfunke/commit/eb03d49c4b300b77586d5db8cf471bcbef7e69ad))
* Share a wish list of missing songs ([048123b](https://github.com/Nirostar/liederfunke/commit/048123bb0c2eea7548c4db8fa4e2977d2b4c03fb))

## [0.5.0](https://github.com/Nirostar/liederfunke/compare/v0.4.0...v0.5.0) (2027-01-02)


### ⚠ BREAKING CHANGES

* Run install.sh again in the folder of the songbook. Until then, a server from before there were accounts keeps its version.
* Add `% visibility: PUBLIC` to every song that people may see without an account.

### Features

* Add accounts to the server ([1eca549](https://github.com/Nirostar/liederfunke/commit/1eca549044168e520c387f68fcee8175a487e0c9))
* Ask in the song check whether a song is public or private ([b6f62da](https://github.com/Nirostar/liederfunke/commit/b6f62da80ed3c3cc086d51580dcdf0347753ba1e))
* Invite and manage people in the app ([62ab37c](https://github.com/Nirostar/liederfunke/commit/62ab37cc62e062cd379812f9b7b3a4fdbc8f2787))
* Keep the accounts of a server in a data folder ([3562656](https://github.com/Nirostar/liederfunke/commit/356265692aa690fd0db291f0341cee736d886819))
* Mark private and public songs with a lock ([0697304](https://github.com/Nirostar/liederfunke/commit/06973049ee7d66ce76dac787556ec9645b93446f))
* Send the open song of a session to guests without an account ([674a5bb](https://github.com/Nirostar/liederfunke/commit/674a5bb4cf2531512fc38bad75373c91059ec7e7))
* Show guests the open song of a session, also if it is not public ([c4c27be](https://github.com/Nirostar/liederfunke/commit/c4c27be018667b43076f2deba0e51ec0936541f8))
* Show visitors only the public songs ([2e836e9](https://github.com/Nirostar/liederfunke/commit/2e836e9c2649f0cd5dc1a361c40ec83bf0be916e))
* Sign in and out in the side menu ([6bb53f4](https://github.com/Nirostar/liederfunke/commit/6bb53f4cfb76a2a79d12f1151c8067928c997bab))


### Bug Fixes

* Accept a space after the user name and refuse a damaged secret ([b645d9c](https://github.com/Nirostar/liederfunke/commit/b645d9c51034621d16ae010385a1e0ce59f01561))
* Announce every sheet by its own name ([0828999](https://github.com/Nirostar/liederfunke/commit/0828999a3aca5b32b0378f1d50433e52c4c44d4e))
* Install the new version when the installation is run again ([8c336d6](https://github.com/Nirostar/liederfunke/commit/8c336d66dd9bfbdccad0b4ba305b49f24720b773))
* Keep the highlight in step with the music in long songs ([a103f98](https://github.com/Nirostar/liederfunke/commit/a103f984916c8d85a2299e4b0344084cdd62c79a))
* Load the songs after signing in when the browser forbids its cache ([dd8a97c](https://github.com/Nirostar/liederfunke/commit/dd8a97c3eeb962e37e23754a3f3ca09b1139d932))
* Look only for the newest song of a session ([4093da4](https://github.com/Nirostar/liederfunke/commit/4093da4235707a3a0208b44485ac97a63a6806b3))
* Stop a private song when somebody signs out ([15cadbe](https://github.com/Nirostar/liederfunke/commit/15cadbee4a353d14cc10c8f79b191dee8f5254ae))

## [0.4.0](https://github.com/Nirostar/liederfunke/compare/v0.3.1...v0.4.0) (2027-01-01)


### Features

* Change to a new version when the app is opened ([d3ef997](https://github.com/Nirostar/liederfunke/commit/d3ef997ae7687de6d21f8b7aaff0c89544f0945a))

## [0.3.1](https://github.com/Nirostar/liederfunke/compare/v0.3.0...v0.3.1) (2027-01-01)


### Bug Fixes

* Accept tempo changes within a song in the song check ([37d8aec](https://github.com/Nirostar/liederfunke/commit/37d8aece7bf0b31adda6c68efeac43c613d6e3c3))

## [0.3.0](https://github.com/Nirostar/liederfunke/compare/v0.2.0...v0.3.0) (2027-01-01)


### Features

* Return to the segno after the last verse ([d377b8d](https://github.com/Nirostar/liederfunke/commit/d377b8dd7dc8bbdf294dd6113d543abd48376e9c))


### Bug Fixes

* Scroll early enough to show the next line with all its words ([8479780](https://github.com/Nirostar/liederfunke/commit/8479780f39767b233fdbdcd657238d9fca71b824))
* Show the right key after a key change within a song ([ff02ef6](https://github.com/Nirostar/liederfunke/commit/ff02ef6f530c7f58aef3290e30d9c700b7743d0a))

## [0.2.0](https://github.com/Nirostar/liederfunke/compare/v0.1.0...v0.2.0) (2026-12-29)


### Features

* Add a side menu with categories, the version and a hint at newer ones ([0fca4a1](https://github.com/Nirostar/liederfunke/commit/0fca4a17fe728893e162a66dd54635b9eb241b02))
* Ask for the folder when installing the songbook on a server ([ee13e79](https://github.com/Nirostar/liederfunke/commit/ee13e7987a8744bcec62fab17abb661d88783f95))
* Browse songs in the side menu only and return to the last session from there ([3427849](https://github.com/Nirostar/liederfunke/commit/34278498944957ec64a5999d231331dafe496495))
* Change the size with two buttons at the top and the song in the player ([d799723](https://github.com/Nirostar/liederfunke/commit/d7997238ca3a434598c2378dd1667728259d07f7))
* Install the songbook on a server with one command and update it automatically ([70c7e62](https://github.com/Nirostar/liederfunke/commit/70c7e629bf5ab5e47d831a864b0892150129662e))
* Keep the side menu open on wide screens ([396d73e](https://github.com/Nirostar/liederfunke/commit/396d73e9a58a9a68224f6542b4ca27cbc354ba60))
* Open songs from folders in the side menu and search there on wide screens ([13894ee](https://github.com/Nirostar/liederfunke/commit/13894eeafd84a710ae8738497c0ff12dc98b77d5))
* Open the menu with its search and the settings on every page, also for followers ([69ebe08](https://github.com/Nirostar/liederfunke/commit/69ebe08b954614e34a451ebcb64ebcf52c23b30f))
* Start with a home page for searching, singing together and the songs opened last ([6cbd0c5](https://github.com/Nirostar/liederfunke/commit/6cbd0c5530254ab976d895ee45a0e72f9d813dda))
* Use port 7464 on servers, which spells "SING" on the keypad of a phone ([2538e07](https://github.com/Nirostar/liederfunke/commit/2538e07adde6aca87014fbedace5d46c3cf73d58))


### Bug Fixes

* Keep the sung line of followers above the bar at the bottom ([9925652](https://github.com/Nirostar/liederfunke/commit/99256521a4149552de8273d12317c99775d6e24f))

## 0.1.0 (2026-12-29)


### Features

* Add a mobile songbook with viewer, player and Docker image ([8f067fc](https://github.com/Nirostar/liederfunke/commit/8f067fc0df3651b4dedf42aaaa0b623ea1fc972c))
* Check the songs of a private collection ([1a81adc](https://github.com/Nirostar/liederfunke/commit/1a81adc92f83f80f44bfcb4e3fef4697aa34d50d))
* Filter the song list by category ([5afb955](https://github.com/Nirostar/liederfunke/commit/5afb955368aa3267832b137f83021ab23340afea))
* Let phones follow a leader in a session ([4b65f3d](https://github.com/Nirostar/liederfunke/commit/4b65f3deb4204f687ee74d0a930a88e26e0ea2a4))
* Move the player to the top ([a35facf](https://github.com/Nirostar/liederfunke/commit/a35facfc26f195889176f76d051a3e7f43928665))
* Play a prelude before the first verse ([4666cbe](https://github.com/Nirostar/liederfunke/commit/4666cbef2bf0b6248ec60bb7823d9b7cc28d566c))
* Read the words of repeats ([9667ebd](https://github.com/Nirostar/liederfunke/commit/9667ebd891890ec97f410756eff3e61de77d6f7d))
* Return to the refrain after the last verse ([67e2e38](https://github.com/Nirostar/liederfunke/commit/67e2e382cb5034889f46592591e59f8207b8c355))
* Show the position in the whole song ([1d778f3](https://github.com/Nirostar/liederfunke/commit/1d778f3ef974090dc3f6b5074b93d3195e72504e))


### Bug Fixes

* Fix enlarged sheet music, highlighted words and gaps in lyrics ([dfc856b](https://github.com/Nirostar/liederfunke/commit/dfc856b3612f5a9943c675a497bfdd93274c8102))
* Keep every verse on its line below held notes ([4da702e](https://github.com/Nirostar/liederfunke/commit/4da702e18bdbfca2d4d0c29e880d843e0e6649b9))
* Keep the warning when a follower goes back twice in a row ([d60948b](https://github.com/Nirostar/liederfunke/commit/d60948bad47467268856e25edf243f46d78fb1d7))
* Keep words apart and disable selecting notes on the song page ([0840438](https://github.com/Nirostar/liederfunke/commit/0840438501848191bcd005fa02570288e3f8094c))
* Play "Es ist ein Ros entsprungen" more slowly ([1c4fb6f](https://github.com/Nirostar/liederfunke/commit/1c4fb6fc60519d1f69ad822dd1e95123725d640a))
* Turn the prelude off only for the open song ([d3ba964](https://github.com/Nirostar/liederfunke/commit/d3ba964a73630d9b7738f8ce04af6ef6b755b4fb))
