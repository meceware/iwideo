// Plays the video, muted if the browser refuses it with sound
const playVideo = ( player ) => {
  const promise = player.play();
  if ( ! promise ) {
    return;
  }

  promise.catch( error => {
    if ( 'NotAllowedError' === error.name && ! player.muted ) {
      player.muted = true;
      player.play().catch( () => {} );
    }
  } );
};

export default class HTML5VW {
  constructor( document, id, wrapper, options, events = {} ) {
    this.id = id;
    if ( ! this.isValid() ) {
      return;
    }

    const player = document.createElement( 'video' );
    if ( options.mute ) {
      player.muted = true;
    }
    player.loop = options.loop;
    player.setAttribute( 'playsinline', '' );
    player.setAttribute( 'webkit-playsinline', '' );

    Object.keys( id ).forEach( key => {
      const source = document.createElement( 'source' );
      source.src = id[ key ];
      source.type = `video/${ key }`;
      player.appendChild( source );
    } );

    this.player = player;

    wrapper.appendChild( player );

    if ( events.create ) {
      events.create( player );
    }

    player.addEventListener( 'play', e => {
      if ( events.play ) {
        events.play( e );
      }
    } );
    player.addEventListener( 'pause', e => {
      if ( events.pause ) {
        events.pause( e );
      }
    } );
    player.addEventListener( 'ended', e => {
      if ( events.end ) {
        events.end( e );
      }
    } );

    const self = this;
    player.addEventListener( 'loadedmetadata', function() {
      if ( events.ready ) {
        events.ready();
      }

      // autoplay
      if ( options.autoplay && self.player ) {
        playVideo( player );
      }
    } );
  }

  isValid() {
    return ! ! this.id;
  }

  play( start ) {
    if ( ! this.player ) {
      return;
    }

    if ( typeof start !== 'undefined' ) {
      this.player.currentTime = start;
    }
    if ( this.player.paused ) {
      playVideo( this.player );
    }
  }

  pause() {
    if ( ! this.player ) {
      return;
    }

    if ( ! this.player.paused ) {
      this.player.pause();
    }
  }

  // Stops the video and makes the browser drop it
  destroy() {
    if ( this.player ) {
      this.player.pause();
      while ( this.player.firstChild ) {
        this.player.removeChild( this.player.firstChild );
      }
      this.player.removeAttribute( 'src' );
      this.player.load();
    }
    this.player = null;
  }
}
