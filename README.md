# Tripp Too Much: Clay

Tripp's personal site. The shell is a stop-motion clay world laid out like a late 90s console menu. Scroll out of it and every collaborator has their own strange little website, styled after their world. It all loops as one endless scroll.

| Section | What it does |
| --- | --- |
| Menu | Six clay blocks. Point at one and the knife tells you what is inside. |
| About | Bio, plus the tools: pick a talent to see who it was used for. |
| Collaborators | A memory card, split into Frequent and Past. Each save opens that artist's page. |
| Artist pages | Eight pages, each with its own look and its own toy, showing the work and the talents used. |
| Watch | A clay TV that plays the videos. |
| Mixes | A turntable you can scratch, and TVs that wake up when a channel goes live. |
| Shop | Pins and socks on turntables. |
| Contact | A Y2K flip phone that writes the email for you. |

`Esc` opens the pause menu from anywhere.

## Run it

You need [Node.js](https://nodejs.org) (the current LTS version is fine).

```bash
git clone https://github.com/CryptoDoru/tripp-clay.git
```

```bash
cd tripp-clay
```

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints. The page updates by itself every time you save a file.

`npm run build` writes the finished site to `dist/`. It is plain files, so any static host works.

## Add things

Everything lives in `src/content.js`. Files go in `public/`.

**A video.** Put the mp4 in `public/media`, add an entry to `videos` with `file: 'media/name.mp4'` and a `poster`. With only a `youtube` id, it plays from YouTube.

**A mix.** Put the mp3 in `public/audio` and set `file`, `length` and `note` on a row in `mixes`. For something hosted elsewhere, set `href` instead. `with` says who it was for. "Test beat" is a placeholder made for this build, not one of Tripp's mixes. Delete it when the first real one goes in.

**A live channel.** Add its Twitch login to `channels`. No keys or accounts needed: the site looks at the channel's public preview picture every 90 seconds while the page is open. This is not an official Twitch API, so if Twitch ever changes those pictures the TVs will simply stay asleep. To see what live looks like, open the site with `?live=knxwledge` on the end of the address.

**The shop.** Set `photo`, `price` and `url` on an item. The button turns on when there is a `url`. The link can be Shopify, Big Cartel, Stripe or anything else.

**A person.** Add them to `people`: `frequent` picks their row on the memory card, `used` lists the talents, and `gigs` adds a list of past gigs. Then give them a page in `src/artists.js` and a look in `src/artists.css` under the same id.

Large files: GitHub refuses anything over 100 MB, so long videos and mixes should live on a file host, with the full `https://` address in `file`. That host has to allow cross-origin (CORS) requests or the turntable cannot read the mix.

## Where things are

- `src/main.js` ties it together: menu, scrolling, memory card, TV, turntable, contact
- `src/artists.js`, `src/artists.css` are the eight artist pages
- `src/fx.js` draws the moving wallpapers (WebGL, with plain colours as a fallback)
- `src/sprites.js` animates the clay
- `src/live.js` checks who is live
- `src/sound.js` plays the mixes, the effects and the organ
- `scripts/single-file.mjs` packs the site into one HTML file (`npm run preview:file`)

With reduced motion turned on, the clay and the wallpapers hold still.

## The clay

Every clay object is original. They are sculpted in code in `art/sculpt.py`, photographed in Blender and pressed down to a twelve colour palette. To change one and shoot it again:

```bash
pip install bpy numpy scipy scikit-image pillow fonttools
```

```bash
python art/sculpt.py knife
```

## Fonts

- SIL Open Font License: Rokkitt, Anton, Metal Mania, Cormorant Garamond, Kanit, Tektur, Gochi Hand, Chango, Share Tech Mono, and UnifrakturCook (used only to sculpt the headings)
- Apache License 2.0: Special Elite
- VCR OSD Mono by Riciery Santos Leal
