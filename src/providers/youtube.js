let youtubeAPI = null;

const loadYouTubeAPI = ( global, document ) => {
  if ( youtubeAPI ) {
    return youtubeAPI;
  }

  youtubeAPI = new Promise( resolve => {
    const done = () => resolve( global.YT );
    const listen = () => {
      if ( global.YT && 'function' === typeof global.YT.ready ) {
        global.YT.ready( done );
      }
    };

    // Already loaded
    if ( global.YT && global.YT.loaded && 'function' === typeof global.YT.Player ) {
      done();
      return;
    }

    const previous = global.onYouTubeIframeAPIReady;
    global.onYouTubeIframeAPIReady = function() {
      if ( 'function' === typeof previous ) {
        previous.apply( this, arguments );
      }
      done();
    };

    // Another script is loading it already
    if ( global.YT ) {
      listen();
      return;
    }

    const tag = document.createElement( 'script' );
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.addEventListener( 'load', listen );
    document.querySelector( 'body' ).appendChild( tag );
  } );

  return youtubeAPI;
};

export default class YouTubeVW {
  constructor( global, document, id, wrapper, options, events = {} ) {
    this.id = id;
    this.destroyed = false;
    if ( ! this.isValid() ) {
      return;
    }

    loadYouTubeAPI( global, document ).then( ( YT ) => {
      // Destroyed while the API was loading
      if ( this.destroyed ) {
        return;
      }

      const self = this;
      const playerOptions = {
        videoId: id,
        playerVars: {
          autoplay: options.autoplay ? 1 : 0,
          cc_load_policy: 0,
          controls: 0,
          disablekb: 1,
          enablejsapi: 1,
          fs: 0,
          iv_load_policy: 3,
          loop: options.loop ? 1 : 0,
          playlist: id,
          origin: typeof global.location.origin !== 'undefined' ? global.location.origin : `${ global.location.protocol }//${ global.location.hostname }${ ( global.location.port ? ':' + global.location.port : '' ) }`,
          playsinline: 1,
          rel: 0,
          start: 0,
        },
        events: {
          onReady: e => {
            if ( options.mute ) {
              self.player.mute();
            }

            if ( options.autoplay ) {
              self.player.playVideo();
            }

            if ( events.ready ) {
              events.ready( e );
            }
          },
          onStateChange: e => {
            switch ( e.data ) {
              case ( YT.PlayerState.ENDED ) :
                if ( events.end ) {
                  events.end( e );
                }
                break;

              case ( YT.PlayerState.PLAYING ) :
                if ( events.play ) {
                  events.play( e );
                }
                break;

              case ( YT.PlayerState.PAUSED ) :
                if ( events.pause ) {
                  events.pause( e );
                }
                break;
            }
          },
        },
      };

      // Privacy-enhanced mode
      if ( options.privacy ) {
        playerOptions.host = 'https://www.youtube-nocookie.com';
      }

      // Create a temporary dom element that will be replaced by the YouTube iframe
      const toBeReplaced = document.createElement( 'div' );
      // Append the element to the wrapper
      wrapper.appendChild( toBeReplaced );
      self.player = new YT.Player( toBeReplaced, playerOptions );
      if ( events.create ) {
        events.create( self.player.getIframe() );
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
      this.player.seekTo( start || 0 );
    }
    if ( YT.PlayerState.PLAYING !== this.player.getPlayerState() ) {
      this.player.playVideo();
    }
  }

  pause() {
    if ( ! this.player ) {
      return;
    }

    if ( YT.PlayerState.PLAYING === this.player.getPlayerState() ) {
      this.player.pauseVideo();
    }
  }

  // Stops the player and removes its iframe
  destroy() {
    this.destroyed = true;

    if ( this.player && 'function' === typeof this.player.destroy ) {
      this.player.destroy();
    }
    this.player = null;
  }
}
