let vimeoAPI = null;

// Loads Vimeo's player.js once, or uses the one already on the page, and
// resolves when Vimeo.Player can be used
const loadVimeoAPI = ( global, document ) => {
  if ( vimeoAPI ) {
    return vimeoAPI;
  }

  vimeoAPI = new Promise( ( resolve, reject ) => {
    if ( global.Vimeo && 'function' === typeof global.Vimeo.Player ) {
      resolve( global.Vimeo );
      return;
    }

    const src = 'https://player.vimeo.com/api/player.js';
    let tag = document.querySelector( `script[src="${ src }"]` );
    if ( ! tag ) {
      tag = document.createElement( 'script' );
      tag.src = src;
      document.querySelector( 'body' ).appendChild( tag );
    }
    tag.addEventListener( 'load', () => resolve( global.Vimeo ) );
    tag.addEventListener( 'error', reject );
  } );

  return vimeoAPI;
};

export default class VimeoVW {
  constructor( global, document, id, wrapper, options, events = {} ) {
    this.id = id;
    this.destroyed = false;
    if ( ! this.isValid() ) {
      return;
    }

    const playerOptions = {
      autopause: 0,
      autoplay: options.autoplay ? 1 : 0,
      background: options.autoplay && options.loop && options.mute ? 1 : 0,
      byline: 0,
      controls: 0,
      loop: options.loop ? 1 : 0,
      muted: options.mute ? 1 : 0,
      portrait: 0,
      transparent: 1,
      title: 0,
      badge: 0,
    };

    // Don't track the visitor
    if ( options.privacy ) {
      playerOptions.dnt = 1;
    }

    let optionsStr = '';
    Object.keys( playerOptions ).forEach( key => {
      if ( optionsStr !== '' ) {
        optionsStr += '&';
      }
      optionsStr += `${ key }=${ encodeURIComponent( playerOptions[ key ] ) }`;
    } );

    // Create the Vimeo iframe
    const iframe = document.createElement( 'iframe' );
    iframe.setAttribute( 'src', `https://player.vimeo.com/video/${ id }?${ optionsStr }` );
    iframe.setAttribute( 'allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media' );
    iframe.setAttribute( 'title', 'Background video' );
    iframe.style.border = '0';
    // Append the element to the wrapper
    wrapper.appendChild( iframe );
    this.iframe = iframe;

    // Sized and hidden behind the poster right away, not when Vimeo's script has loaded
    if ( events.create ) {
      events.create( iframe );
    }

    loadVimeoAPI( global, document ).then( ( Vimeo ) => {
      // Destroyed while the API was loading
      if ( this.destroyed ) {
        return;
      }

      const self = this;
      self.player = new Vimeo.Player( iframe, playerOptions );
      self.player.on( 'play', e => {
        if ( events.play ) {
          events.play( e );
        }
      } );
      self.player.on( 'pause', e => {
        if ( events.pause ) {
          events.pause( e );
        }
      } );
      self.player.on( 'ended', e => {
        if ( events.end ) {
          events.end( e );
        }
      } );
      self.player.on( 'loaded', e => {
        if ( events.ready ) {
          events.ready( e );
        }
      } );
    } ).catch( () => {
      // Vimeo's script couldn't load (blocked or offline), so the poster stays
    } );
  }

  isValid() {
    return ! ! this.id;
  }

  play( start ) {
    const self = this;
    if ( ! self.player ) {
      return;
    }

    if ( typeof start !== 'undefined' ) {
      self.player.player.setCurrentTime( start || 0 );
    }

    self.player.getPaused().then( paused => {
      if ( ! paused ) {
        return;
      }

      // When the browser doesn't allow it with sound, try again muted
      return self.player.play().catch( error => {
        if ( 'NotAllowedError' === error.name ) {
          return self.player.setMuted( true ).then( () => self.player.play() );
        }
      } );
    } ).catch( () => {} );
  }

  pause() {
    const self = this;
    if ( ! self.player ) {
      return;
    }

    self.player.getPaused().then( paused => {
      if ( ! paused ) {
        return self.player.pause();
      }
    } ).catch( () => {} );
  }

  // Stops the player and removes its iframe
  destroy() {
    this.destroyed = true;

    if ( this.player ) {
      this.player.destroy().catch( () => {} );
    }
    this.player = null;

    if ( this.iframe && this.iframe.parentNode ) {
      this.iframe.parentNode.removeChild( this.iframe );
    }
    this.iframe = null;
  }
}
