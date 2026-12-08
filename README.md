# iwideo

A small library for background videos in the browser. It plays self-hosted videos, YouTube and Vimeo behind your content, sized to cover the element like `background-size: cover`. There's nothing else to install: everything it needs is in the one file.

It works in all modern browsers. By default, phones, tablets and windows narrower than 768px get the poster image instead of the video.

## How To Use

Include the library:

```html
<script src="js/iwideo.min.js"></script>
```

Then create a background on an element, with a CSS selector or the element itself.

A self-hosted video, with a source per format. The browser picks the first one it can play:

```javascript
const myBackground = new iwideo( '#element-selector', {
  src: 'mp4:./local-video.mp4,webm:./local-video.webm,ogv:./local-video.ogv',
  poster: './local-poster.jpg',
} );
```

`src` can also be an object: `{ mp4: './local-video.mp4', webm: './local-video.webm' }`.

A YouTube video:

```javascript
const myBackground = new iwideo( '#element-selector', {
  src: 'https://www.youtube.com/watch?v=uVW81kp2HSo',
  poster: 'https://i3.ytimg.com/vi/uVW81kp2HSo/hqdefault.jpg',
} );
```

A Vimeo video:

```javascript
const myBackground = new iwideo( '#element-selector', {
  src: 'https://vimeo.com/76979871',
  poster: 'https://i.vimeocdn.com/video/452001751_1280x720.jpg',
} );
```

### Options

| Option | Default | What it does |
|---|---|---|
| `src` | `false` | The video: a YouTube or Vimeo link, or a self-hosted source string or object (see above). |
| `poster` | `''` | Image shown until the video plays, and instead of it on mobile. |
| `posterStyle` | `{ size: 'cover', position: 'center center', repeat: 'no-repeat', attachment: 'scroll' }` | The poster's CSS background settings. |
| `autoplay` | `true` | Starts the video on its own. |
| `loop` | `true` | Plays the video again when it ends. |
| `mute` | `true` | Plays without sound. |
| `ratio` | `1.7778` | The video's width divided by its height (16:9 here), used to cover the element. |
| `cropRatio` | `false` | For a video with black bars in it: the ratio of the picture inside the bars, for example `2.39` for a widescreen film in a 16:9 video. The video is enlarged so the bars fall outside the element. |
| `extra` | `false` | Extra attributes for the video element or iframe, for example `{ title: 'Intro video' }`. |
| `zIndex` | `-1` | The z-index of the video's wrapper. |
| `wrapperClass` | `'iwideo-wrapper'` | Class of the wrapper that holds the video. |
| `overlayClass` | `'iwideo-overlay'` | Class of the layer above the video that keeps it from being clicked. |
| `autoResize` | `true` | Resizes the video when the window is resized, and adds or removes it when `isMobile` changes its answer. |
| `isMobile` | phones, tablets (iPads too), or under 768px | A function; when it returns `true`, only the poster is shown. Set it to `false` to play videos on mobile too. |
| `respectReducedMotion` | `true` | Shows only the poster to visitors who asked their system for reduced motion. |
| `privacy` | `false` | Plays YouTube videos from youtube-nocookie.com, YouTube's privacy-enhanced mode, and asks Vimeo not to track the visitor. |

Browsers only autoplay videos without sound. If `mute` is `false` and the browser refuses to play the video with sound, iwideo plays it muted.

### Methods and events

```javascript
myBackground.play();
myBackground.pause();
myBackground.resize();     // after the element's size changes without a window resize
myBackground.showPoster(); // pauses and shows the poster
myBackground.destroy();    // stops the video and removes it

myBackground.on( 'play', ( instance, event ) => {} );
myBackground.off( 'play' );
```

The events are `create` (the video element or iframe is added), `ready`, `play`, `pause` and `end`.

`iwideo.resize()` and `iwideo.destroy()` do the same for every background on the page.

### With a data attribute

An element with a `data-iwideo` attribute gets a background when the page loads. The attribute holds the options as URI-encoded JSON:

```javascript
const options = {
  src: 'mp4:./local-video.mp4,webm:./local-video.webm',
  poster: './local-poster.jpg',
};

document.querySelectorAll( '.html5-video' ).forEach( ( div ) => {
  div.setAttribute( 'data-iwideo', encodeURIComponent( JSON.stringify( options ) ) );
} );

// Elements added or changed after the page has loaded need a scan
iwideo.scan();
```

`iwideo.scan()` skips elements that already have a background.

### Good to know

- YouTube shows its own screen with suggested videos when a video is paused. YouTube doesn't let embeds turn it off.
- Vimeo's background mode, which hides the player's controls, needs a paid Vimeo plan on the video owner's account. iwideo uses it when `autoplay`, `loop` and `mute` are all on.

## Build

Clone the repo, then run:

```
npm ci
npm run build
```

Or with Docker:

```bash
docker run --rm --volume ./:/app --workdir /app node:latest /bin/bash -c "npm ci && npm run build"
```

This writes `iwideo.js` and the minified `iwideo.min.js` to the `dist` folder. `npm run dev` rebuilds them whenever a source file changes, and `npm run lint` checks the code.

Found a bug or missing something? [Open an issue](https://github.com/meceware/iwideo/issues).

## License

MIT
