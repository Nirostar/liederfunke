# Design

- **Place:** the player stands between the top bar and the title and sticks below the top bar. At the beginning of a song it covers nothing.
- **Hiding:** it slides behind the top bar. It only hides after its own height has been scrolled, because it would leave a gap before.
- **Scrolling along:** the app scrolls by itself during playback. That must not take the pause button away, so these movements are ignored until the person touches the screen or uses the wheel.
- **Keyboard and screen reader:** the hidden player stays reachable and shows itself when it receives the focus. It also shows itself when the sound cannot be loaded.
- **Followers:** their line of text has nothing to operate and stays at the bottom.
