# Audio verification

Checked 8 December 2026. This file records how the one recorded piece of
music in the gallery was sourced and licensed. The rest of the sound — room
tone, door creak, footsteps — is synthesised in the browser with the Web
Audio API and is original to this project; it needs no external licence.

## The recording

| Field | Value |
| --- | --- |
| Work | *Gymnopédie No. 1* |
| Composition | Erik Satie, 1888 (public domain) |
| Arrangement / performance | Kevin MacLeod (incompetech.com) |
| File on Wikimedia Commons | [`File:Gymnopedie No. 1 (ISRC USUAN1100787).mp3`](https://commons.wikimedia.org/wiki/File:Gymnopedie_No._1_(ISRC_USUAN1100787).mp3) |
| Licence | [Creative Commons Attribution 3.0 Unported (CC BY 3.0)](https://creativecommons.org/licenses/by/3.0/) |
| Local file | `public/audio/gymnopedie-no-1.mp3` |
| Local size | 7,487,656 bytes (matches the Commons file listing) |
| SHA-256 | `8cba6bb3da51066ad39520ec218a327bb6222d8fb32bc52f28a1e90b67756f70` |

The Commons file page and its machine-readable metadata were queried through
the Wikimedia Commons API during the build. They identify the recording as a
performance by Kevin MacLeod of Satie's composition, released under CC BY 3.0,
with the ISRC `USUAN1100787` included in the file title. The downloaded file
is byte-for-byte the listed file size above; the ID3 tags read
"Kevin MacLeod", "Erik Satie" and "Gymnopedie No 1".

**Composition vs. recording.** Satie's composition is public domain. The
performance and recording are Kevin MacLeod's and are not public domain; they
are used under CC BY 3.0, which requires attribution. Attribution is displayed
in the gallery (start panel and the persistent lower-right credit) and is
reproduced below exactly as the licence requests.

## Required attribution

> Gymnopedie No. 1 Kevin MacLeod (incompetech.com)
> Licensed under Creative Commons: By Attribution 3.0 License
> https://creativecommons.org/licenses/by/3.0/

## How the recording is used

- Played from `/audio/gymnopedie-no-1.mp3` through an HTMLAudioElement routed
  into the Web Audio master bus, looped at low gain beneath the room tone.
- Starts only after a user gesture: pressing "Аяллаа эхлэх" calls
  `galleryAudio.setEnabled(true)`, which creates/resumes the AudioContext and
  starts playback. Nothing is created before that gesture.
- The persistent sound button mutes and unmutes both the recording and the
  synthesised layers; the preference is stored under the localStorage key
  `gallery-sound` and restored on the next visit.
- The gallery remains fully usable with sound off; no part of the experience
  depends on audio.

## Scope note

Only the reuse rights of this recording were checked here. Auction prices and
image rights for the six paintings are documented separately in
`docs/catalog-verification.md`.
