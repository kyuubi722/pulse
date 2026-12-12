# Pulse Demo Script (127.0.0.1:3000)

1. **Reset & Demo Clock (`dev5`):** Open `http://127.0.0.1:3000/demo`, click **Reset demo**, then set the demo clock to `21:30 (Doors)`.
2. **Map & Tonight (`dev2` + `dev1`):** Open `http://127.0.0.1:3000/map` and `http://127.0.0.1:3000/tonight` to show Bucharest venues and tonight's open events with busy-level pins and source labels.
3. **Spotify Taste & Follows (`dev3`):** Open `http://127.0.0.1:3000/profile`, import Spotify top artists, tap **Follow**, and check `http://127.0.0.1:3000/inbox` for artist alerts.
4. **Organizer Live Controls (`dev4`):** Use the header `RoleSwitcher` to open `/org/v1`, edit the event/lineup, tap **Now on stage**, and set venue status.
5. **Replay Hero Event (`dev5`):** Return to `http://127.0.0.1:3000/demo`, set clock to `23:30 (Peak)`, click **Replay hero event**, and verify the hero pin on `/map` moves from Quiet to Packed.
6. **Venue Claim & Human Review (`dev5`):** Open `http://127.0.0.1:3000/claim`, submit a claim (or new unlisted venue), open `http://127.0.0.1:3000/admin/claims`, approve it, and open the venue's `/org/[venueId]` area + generate a manager invite link.
7. **Night Recap Card (`dev5`):** Open `http://127.0.0.1:3000/api/recap/e1` to show the rendered Satori recap card.
