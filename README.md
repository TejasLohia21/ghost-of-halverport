# Ghost of Halverport

A hidden-movement chase game: one Ghost against 3 to 5 inspectors over 24 rounds. Up to 6 phones can play: each friend joins with their name and gets their own piece. Any piece nobody takes is played by the computer.

## Play
https://tejaslohia21.github.io/ghost-of-halverport/

1. Host: open the link, tap **Host a game**, and send the 4-letter code to your friends.
2. Each friend: open the same link, type their name and the code, then tap **Join**. Each one takes the next open seat.
3. Pick a quick setup (it places everyone who has joined), then tap **Start the chase**. Keep the host's page open, because the computer players run there.

No accounts are needed. The two phones link directly through the free PeerJS service. On the same Wi-Fi it almost always connects. Across two different mobile networks it can occasionally fail to connect; if that happens, join a Wi-Fi network.

## Other ways to run it
- Same Wi-Fi without the internet: `node server.js`, then open the printed address on both phones.

## Files
- `src/game.html` is the game source and `map.json` is the city map. `node tools/build.js` rebuilds `index.html`.
- `node tools/genmap.js > map.json` makes a new city. Pass a different seed for a different city.
