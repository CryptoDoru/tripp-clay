/*
  ┌──────────────────────────────────────────────────────────────┐
  │  EVERYTHING YOU'D WANT TO CHANGE LIVES IN THIS FILE.         │
  │  Files go in /public, then point at them here.               │
  └──────────────────────────────────────────────────────────────┘
*/

export const site = {
  email: 'tripptoomuch@gmail.com',
  links: [
    { label: 'Instagram', href: 'https://www.instagram.com/tripptoomuch' },
    { label: 'Discord', href: 'https://discord.gg/fHqDtNg' },
    { label: 'Twitch', href: 'https://twitch.tv/tripptoomuch' },
    { label: 'YouTube', href: 'https://www.youtube.com/@tripptoomuch' },
    { label: 'SoundCloud', href: 'https://soundcloud.com/tripptoomuch' },
    { label: 'Twitter', href: 'https://twitter.com/tripptoomuch' },
  ],
}

/*
  TALENTS
  The tools on the knife. Each artist lists the ones you used for them (used: [...]),
  and About lets people pick a tool to see who it was for.
  Each id has a clay sculpture: public/clay/tool-<id>.webp
*/
export const talents = [
  { id: 'broadcast', name: 'Broadcast', line: 'Live shows, OBS, and the audio and video problems that come with them.' },
  { id: 'direction', name: 'Creative direction', line: 'Deciding what the whole thing should look and feel like.' },
  { id: 'design', name: 'Graphic design', line: 'Flyers, logos, overlays. Still or moving.' },
  { id: 'visuals', name: 'Live visuals', line: 'Visualizers and stage screens.' },
  { id: 'editing', name: 'Editing', line: 'Cutting video and post effects.' },
  { id: 'community', name: 'Community', line: 'Building the room around a stream.' },
  { id: 'dj', name: 'DJ', line: 'Sets and mixes.' },
  { id: 'web', name: 'Websites', line: 'You are standing in one.' },
]

/*
  LIVE
  Twitch channels to watch. When one goes live its TV wakes up on the Mixes page, the bar at the
  top lights up, and that artist gets an ON AIR badge. No keys or accounts needed.
  person: the id of someone in the people list (leave it out for yourself).
  See it without waiting: open the site with ?live=knxwledge on the end of the address.
*/
export const channels = [
  { login: 'tripptoomuch', name: 'Tripp' },
  { login: 'knxwledge', name: 'Knxwledge', person: 'knxwledge' },
  { login: 'erickthearchitect', name: 'Erick the Architect', person: 'erick-the-architect' },
  { login: 'liletherealz', name: 'Ethereal', person: 'ethereal' },
]

/*
  VIDEOS
  Best quality: put an .mp4 in /public/media and set   file: 'media/my-video.mp4'
  It then plays right on the clay TV and full screen, with no YouTube branding.
  Optional: loop: 'media/my-video-loop.mp4' (a short silent clip just for the clay TV).
  No file yet? Set youtube: '<id>' and it plays from YouTube when opened.
  used: which talents went into it.
*/
export const videos = [
  {
    id: 'shogun-gungibungo',
    title: 'The Legend of Shogun Gungibungo',
    credit: 'A TRIPP video. Music by Knxwledge.',
    year: '2023',
    youtube: '5fD9YZH3DM0',
    poster: 'media/shogun-gungibungo.jpg',
    used: ['editing'],
  },
  {
    id: 'zathra-dr3ad',
    title: 'ZATHRA - Dr3ad',
    credit: 'Visualizer. Visuals by TRIPPTOOMUCH.',
    year: '2025',
    youtube: 'om3gTcXI_gI',
    poster: 'media/zathra-dr3ad.jpg',
    used: ['visuals'],
  },
  {
    id: 'zack-vs-barkeisha',
    title: 'Zack Fox vs. Barkeisha',
    credit: 'A TRIPP video. Zack Fox and Ethereal square up in UFC.',
    year: '2020',
    youtube: 'jNCJHxx380Y',
    poster: 'media/zack-vs-barkeisha.jpg',
    used: ['editing'],
  },
  {
    id: 'ethereal-reaction',
    title: 'ETHEREAL - Reaction',
    credit: 'Official video. Post FX by TrippTooMuch. Shot by Father, edited by Ethereal.',
    year: '2023',
    youtube: 'DCC0lOEpLUc',
    poster: 'media/ethereal-reaction.jpg',
    used: ['editing'],
  },
]

/*
  COLLABORATORS
  They show up in this order, on the memory card and down the scroll.
  frequent: true puts them in the "Frequent" row. used: talent ids from the list above.
  did:      the same thing in your own words.
  gif:      the spinning emblem.
  videos:   ids from the list above.   gigs: ['One night at the ...', ...] adds a list of past gigs.
  Each page's look lives in src/artists.js and src/artists.css under the same id.
*/
export const people = [
  {
    id: 'knxwledge', name: 'Knxwledge', frequent: true, role: 'Producer', years: '2020 to now',
    used: ['direction', 'broadcast', 'community', 'design'],
    did: ['Creative / artistic direction', 'Broadcasting development', 'Community building', 'Graphic design'],
    gif: 'gifs/knxwledge.gif', links: [{ label: 'twitch.tv/knxwledge', href: 'https://twitch.tv/knxwledge' }],
    images: [{ src: 'media/knx-studio-by-omiro030.jpg', alt: 'Line drawing of Knxwledge at his keyboards', caption: 'Line art by omiro030' }],
    videos: ['shogun-gungibungo'], gigs: [],
  },
  {
    id: 'ethereal', name: 'Ethereal', frequent: true, role: 'Rapper / producer', years: '2016 to now',
    used: ['direction', 'broadcast', 'design', 'editing'],
    did: ['Creative / artistic direction', 'Broadcasting development', 'Graphic design', 'Post effects'],
    gif: 'gifs/ethereal.gif', links: [{ label: 'twitch.tv/liletherealz', href: 'https://twitch.tv/liletherealz' }],
    images: [], videos: ['ethereal-reaction', 'zack-vs-barkeisha'], gigs: [],
  },
  {
    id: 'erick-the-architect', name: 'Erick the Architect', frequent: true, role: 'Artist / producer', years: '2020 to now',
    used: ['direction', 'broadcast', 'community', 'design'],
    did: ['Creative / artistic direction', 'Broadcasting development', 'Community building', 'Graphic design'],
    gif: 'gifs/erick-the-architect.gif', links: [{ label: 'twitch.tv/erickthearchitect', href: 'https://twitch.tv/erickthearchitect' }],
    images: [{ src: 'media/architects-corner.jpg', alt: "Architect's Corner banner: a dove over water beside a portrait of Erick", caption: "Architect's Corner" }],
    videos: [], gigs: [],
  },
  { id: 'zack-fox', name: 'Zack Fox', role: '', years: '2020', used: ['editing'], did: ['Video'], gif: 'gifs/zack-fox.gif', links: [], images: [], videos: ['zack-vs-barkeisha'], gigs: [] },
  { id: 'father', name: 'Father', role: '', years: '2023', used: ['editing'], did: ['Post effects'], gif: 'gifs/father.gif', links: [], images: [], videos: ['ethereal-reaction'], gigs: [] },
  { id: 'devin-morrison', name: 'Devin Morrison', role: '', years: '', used: [], did: [], gif: 'gifs/devin-morrison.gif', links: [], images: [], videos: [], gigs: [] },
  { id: 'cory-henry', name: 'Cory Henry', role: '', years: '', used: [], did: [], gif: 'gifs/cory-henry.gif', links: [], images: [], videos: [], gigs: [] },
  { id: 'dom-mclennon', name: 'Dom McLennon', role: '', years: '', used: [], did: [], gif: 'gifs/dom-mclennon.gif', links: [], images: [], videos: [], gigs: [] },
]

/*
  MIXES
  Your sets, and the ones you do for other people.
  file:  'audio/mix-001.mp3' plays on the clay turntable and can be scratched. Files go in /public/audio.
  href:  a SoundCloud, YouTube or Twitch link instead. The row then opens it in a new tab.
  with:  who it was for, if it was for someone.
*/
export const mixes = [
  { title: 'Test beat', file: 'audio/test-beat.mp3', length: '0:23', with: '', note: 'A placeholder, not one of Tripp\'s mixes', loop: true },
  { title: 'Mix 001', file: '', note: 'Not recorded yet' },
  { title: 'Mix 002', file: '', note: 'Not recorded yet' },
]

/*
  SHOP
  kind: 'pin' or 'sock' picks the clay model. photo: 'media/my-pins.jpg' replaces it with the real thing.
  Set price and url (Shopify, Big Cartel, Stripe link...) and the Buy button turns on.
*/
export const shop = [
  { id: 'pins', kind: 'pin', name: 'Pins', line: 'For jackets, hats and bags that need a face.', photo: '', price: '', url: '' },
  { id: 'socks', kind: 'sock', name: 'Socks', line: 'Two per pair, as is tradition.', photo: '', price: '', url: '' },
]
