# Design

## Context

The app keeps its whole state in the browser. The server only delivers files. The player already separates the timing, which moves the highlight, from the sound, so a follower can run the timing alone. Without sound, a follower does not need the tap that phones demand before they play anything.

## Goals / Non-Goals

**Goals:**
- Joining takes one scan and no further question.
- A session survives locked phones, bad reception and a restart of the server.

**Non-Goals:**
- Security beyond a link that is hard to guess. Whoever knows the session can add `leader=true` and take over. This is accepted for now.
- Followers without a connection to the server. A campfire without reception needs a server in its own Wi-Fi.

## Decisions

**Over the server, not from phone to phone.** WebRTC needs a server for the first contact anyway, often a third-party service to get through routers, and a connection from the leader to every phone. One small endpoint on our server does the same with less, and it can keep the last state for people who join late.

**The library `ws`.** Node contains a WebSocket client but no server. Writing the protocol ourselves would risk security for no benefit. `ws` has no dependencies of its own. It becomes the only runtime dependency of the server.

**The session is a UUID in the address, `?session=<UUID>`.** It is created in the browser. The server creates a session when the first person joins, so there is nothing to register, and a restarted server continues with the same links. `crypto.randomUUID` exists only on HTTPS, so on a plain local address the UUID is built from `crypto.getRandomValues`.

**The leader sends the state, not commands.** Every message contains everything, so a lost message or a late follower needs no special treatment. The last state always wins.

| Direction        | Message                                                                                             | Meaning                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Client to server | `{ type: "join", session, lead }`                                                                   | `lead` is `"claim"`, a term, or missing for followers   |
| Client to server | `{ type: "state", state }`                                                                          | Only accepted from the current leader                   |
| Client to server | `{ type: "time", sent }` | Question for the time of the server |
| Server to client | `{ type: "role", leads, term, publicUrl }`                                                                     | Answer to `join`, and message to a leader who lost it   |
| Server to client | `{ type: "state", state }` | After joining, and after every change |
| Server to client | `{ type: "time", sent, server }` | Answer with the time of the server |
| Server to client | `{ type: "people", count, hasLeader }`                                                              | Somebody came or left                                   |

`state` consists of `song`, `transpose`, `tempo`, `playing`, `part` (`"prelude"` or the number of the verse), `position` from 0 to 1, and `at`, the server time to which the position belongs. The leader sends it after every change and at the start of every verse. Because positions refer to the time of the server, it does not need to repeat them. The server also sends pings, to notice phones that disappeared.

**Positions refer to the time of the server.** The leader does not send "at 40 percent" but "at 40 percent at server time X". Every follower calculates the current position from it, so a message that arrives late does not shift anything.

**Every phone measures its latency and the difference between its clock and the server.** It asks the server for the time and notes when it sent the question and received the answer. The time in between is the latency there and back, and half of it is added to the answer. A phone asks several times after connecting and then every few seconds. The measurement with the lowest latency among the recent ones counts, because waiting in a sleeping radio falsifies the others. Repeating it also covers the drift of the clocks, which is only a few thousandths of a second per minute. The same question shows whether the connection still works.

**A follower corrects its position only from 80 milliseconds on.** Smaller differences are not visible, and constant corrections would make the highlight restless.

**The address decides who leads, and a term covers what the address cannot.** A leader who is connected during a takeover loses `leader=true` from the address, so a reload needs nothing else. A phone that is offline or locked at that moment cannot change its address. It would return with `leader=true` and take the lead back, also when the browser had closed the tab in the background and loads it again. Therefore every change of the leader increases a number, the term. It contains the time, so that it also increases when the server was restarted. The tab remembers its term in `sessionStorage` and presents it when it returns, and the server only accepts the current one. Without a remembered term, `leader=true` claims the lead.

**A takeover pauses playback.** The new leader's phone may only play after a tap, and the old one must be silent. One tap on "Play" continues at the same place.

**Key and tempo follow the leader, the rest does not.** People who play instruments must read the key that sounds. View and size depend on the phone.

**Followers stay on the song of the leader, and leaving needs a confirmation.** The way back to the song list stays visible, because people expect it. For a follower it opens a warning that this leaves the session, with "Stay" as the first choice. The same applies to the back button of the phone. This avoids the question of when to bring somebody back who looks at another song. The button for the last session leads back.

**The last session is kept in `localStorage`.** It consists of the UUID, the time of the last contact and, for a leader, the term. The button on the list of songs joins with this term, so the same rule decides whether the person still leads. `sessionStorage` remains responsible for reloading a tab, so that two tabs of one browser do not take each other's role. The 12 hours are the same as on the server and cover an evening, but not the next one.

**The QR code is created in the app.** A web service would learn every session and would fail without internet. `qrcode-generator` is small and has the MIT licence.

**Links use the address in the browser, unless the server has its own setting.** The address in the browser is right without any setup, also behind a reverse proxy. The optional environment variable `PUBLIC_URL` is for a leader who opens the app under an address that others cannot reach, such as `localhost`. The server sends it with the answer to `join`. Only the links to share use it.

**The leader shares two links.** The invitation is shown first. The link for the lead stands apart below it, so nobody shares it by mistake.

## Risks / Trade-offs

- [Copying to the clipboard and sharing need HTTPS] → The link is also shown as text that can be selected.
- [The leader opened the app as `localhost`, and `PUBLIC_URL` is not set] → The invitation says that other phones cannot reach this address, in place of showing a QR code.
- [A reverse proxy does not pass on WebSockets] → The README shows the setting, and the app says that a session is not possible.
- [A follower does not know the song yet, because it was added later] → The app loads the songs again before it says that the song is missing.
- [Other websites connect to the server] → The server compares the origin of the connection with its own host.
- [The server does not stop while phones are connected] → It closes all connections when it is told to stop.
