( () => {
  'use strict';

  const files = 'https://cdn.jsdelivr.net/gh/mediaelement/mediaelement-files@master/';
  const echo = `mp4:${ files }echo-hereweare.mp4,webm:${ files }echo-hereweare.webm`;
  const bunny = `mp4:${ files }big_buck_bunny.mp4,webm:${ files }big_buck_bunny.webm`;
  const bunnyPoster = `${ files }big_buck_bunny.jpg`;

  // The hero, with a dark layer over the video so the text stays readable
  new iwideo( '.js-hero', {
    src: echo,
    poster: `${ files }echo-hereweare.jpg`,
    overlayClass: 'hero__scrim',
    isMobile: false,
  } );

  new iwideo( '#self-hosted', {
    src: bunny,
    poster: bunnyPoster,
  } );

  new iwideo( '#youtube', {
    src: 'https://www.youtube.com/watch?v=WhWc3b3KhnY',
    poster: 'https://i.ytimg.com/vi/WhWc3b3KhnY/maxresdefault.jpg',
    cropRatio: 2.39,
  } );

  new iwideo( '#vimeo', {
    src: 'https://vimeo.com/76979871',
    poster: 'https://i.vimeocdn.com/video/452001751_1280x720.jpg',
  } );

  // The API playground
  const box = document.querySelector( '.js-api-video' );
  const log = document.querySelector( '.js-log' );
  const toggle = document.querySelector( '[data-action="toggle"]' );
  let video = null;

  const write = ( text ) => {
    const item = document.createElement( 'li' );
    const time = document.createElement( 'time' );
    time.textContent = new Date().toLocaleTimeString( [], { hour12: false } ) + ' ';
    item.append( time, text );
    log.prepend( item );
    while ( log.children.length > 6 ) {
      log.lastElementChild.remove();
    }
  };

  const create = () => {
    video = new iwideo( box, {
      src: bunny,
      poster: bunnyPoster,
      isMobile: false,
    } );
    write( 'new iwideo()' );
    [ 'ready', 'play', 'pause', 'end' ].forEach( ( name ) => {
      video.on( name, () => write( name ) );
    } );
    toggle.textContent = 'Destroy';
  };

  const actions = {
    play: () => video && video.play(),
    pause: () => video && video.pause(),
    poster: () => video && video.el && video.showPoster(),
    toggle: () => {
      if ( video ) {
        video.destroy();
        video = null;
        write( 'destroy()' );
        toggle.textContent = 'Create';
      } else {
        create();
      }
    },
  };

  document.querySelectorAll( '.js-api' ).forEach( ( button ) => {
    button.addEventListener( 'click', () => actions[ button.dataset.action ]() );
  } );

  create();

  // Copy buttons
  document.querySelectorAll( '.js-copy' ).forEach( ( button ) => {
    button.addEventListener( 'click', () => {
      const code = button.closest( '.code' ).querySelector( 'code' ).textContent;
      if ( ! navigator.clipboard ) {
        return;
      }

      navigator.clipboard.writeText( code ).then( () => {
        button.textContent = 'Copied';
        setTimeout( () => {
          button.textContent = 'Copy';
        }, 1500 );
      } );
    } );
  } );
} )();
