import YouTubeVW from './providers/youtube';
import VimeoVW from './providers/vimeo';
import HTML5VW from './providers/html5';
import { throttle } from 'throttle-debounce';

export default ( ( global, document ) => {
  // If the global wrapper (window) is undefined, do nothing
  if ( 'undefined' === typeof global.document ) {
    return;
  }

  // Default options
  const defaults = {
    wrapperClass: 'iwideo-wrapper',
    overlayClass: 'iwideo-overlay',
    src: false,
    ratio: 1.7778, //16:9 ratio
    cropRatio: false,
    autoplay: true,
    extra: false,
    loop: true,
    mute: true,
    poster: '',
    posterStyle: { size: 'cover', position: 'center center', repeat: 'no-repeat', attachment: 'scroll' },
    zIndex: -1,
    autoResize: true,
    privacy: false,
    respectReducedMotion: true,
    isMobile: () => {
      const userAgent = navigator.userAgent || '';
      // iPads report themselves as Macs, but have a touch screen
      const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|Windows Phone/.test( userAgent ) ||
        ( /Macintosh/.test( userAgent ) && navigator.maxTouchPoints > 1 );
      return isMobile || ( global.innerWidth < 768 );
    },
  };

  const forEach = ( array, callback, scope ) => {
    for ( let i = 0; i < array.length; i++ ) {
      callback.call( scope, array[ i ] ); // passes back stuff we need
    }
  };

  class iwideo {
    constructor( element, options = {} ) {
      // Extend options
      Object.keys( defaults ).forEach( ( key ) => {
        if ( ! Object.prototype.hasOwnProperty.call( options, key ) ) {
          options[ key ] = defaults[ key ];
        }
      } );

      // Set the ratio
      if ( 'string' === typeof options.ratio ) {
        options.ratio = '4/3' === options.ratio ? 4 / 3 : 16 / 9;
      }

      // Set options
      this.options = options;
      // Get the container
      this.container = ( 'string' === typeof element ) ? document.querySelector( element ) : element;

      // Check if container exists
      if ( ! this.container ) {
        return new Error( `Could not find the container: ${ element }` );
      }

      const parse = ( url ) => {
        const undef = { type: false, id: false };
        if ( ! url ) {
          return undef;
        }

        // If the type of url is object, then it should be local. Remaining code accepts only string
        if ( typeof url === 'object' ) {
          if ( Object.prototype.hasOwnProperty.call( url, 'mp4' ) || Object.prototype.hasOwnProperty.call( url, 'ogv' ) || Object.prototype.hasOwnProperty.call( url, 'ogg' ) || Object.prototype.hasOwnProperty.call( url, 'webm' ) ) {
            return { type: 'html5', id: url };
          }

          return undef;
        }

        // parse youtube ID
        const idYoutube = ( ( link ) => {
          // eslint-disable-next-line no-useless-escape
          const regExp = /.*(?:youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=)([^#\&\?]*).*/;
          const match = link.match( regExp );
          return match && match[ 1 ].length === 11 ? match[ 1 ] : false;
        } )( url );

        // parse vimeo ID
        const idVimeo = ( ( link ) => {
          // eslint-disable-next-line no-useless-escape
          const regExp = /https?:\/\/(?:www\.|player\.)?vimeo.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)(?:$|\/|\?)/;
          const match = link.match( regExp );
          return match && match[ 3 ] ? match[ 3 ] : false;
        } )( url );

        // parse local string
        const idLocal = ( ( link ) => {
          // eslint-disable-next-line no-useless-escape
          const videoFormats = link.split( /,(?=mp4\:|webm\:|ogv\:|ogg\:)/ );
          const result = {};
          let ready = 0;
          videoFormats.forEach( ( val ) => {
            // eslint-disable-next-line no-useless-escape
            const match = val.match( /^(mp4|webm|ogv|ogg)\:(.*)/ );
            if ( match && match[ 1 ] && match[ 2 ] ) {
              result[ match[ 1 ] === 'ogv' ? 'ogg' : match[ 1 ] ] = match[ 2 ];
              ready = 1;
            }
          } );
          return ready ? result : false;
        } )( url );

        if ( idYoutube ) {
          return { type: 'youtube', id: idYoutube };
        }

        if ( idVimeo ) {
          return { type: 'vimeo', id: idVimeo };
        }

        if ( idLocal ) {
          return { type: 'html5', id: idLocal };
        }

        return undef;
      };

      // Parse the source and get video ID
      const parsed = parse( this.options.src );
      this.type = parsed.type;
      this.videoID = parsed.id;

      // Generates a wrapper that is used for holding the media
      const constructWrapper = ( self = this ) => {
        // Get computed style of the container
        const containerStyle = getComputedStyle( self.container, null );

        // For the absolute positioning inside works, the container should be relative
        if ( 'static' === containerStyle.getPropertyValue( 'position' ) ) {
          self.container.style.position = 'relative';
        }

        // Create the wrapper element
        const wrapper = document.createElement( 'div' );

        // If the container is body, set the position as fixed.
        wrapper.style.position = 'absolute';

        // Set wrapper class
        if ( self.options.wrapperClass ) {
          if ( 'function' === typeof self.options.wrapperClass ) {
            wrapper.classList.add( self.options.wrapperClass.call( self ) );
          } else {
            wrapper.classList.add.apply( wrapper.classList, self.options.wrapperClass.split( /[ ,]+/ ) );
          }
        }

        // Set wrapper styles
        wrapper.style.left = 0;
        wrapper.style.top = 0;
        wrapper.style.height = '100%';
        wrapper.style.width = '100%';
        wrapper.style.overflow = 'hidden';
        wrapper.style.zIndex = parseInt( self.options.zIndex, 10 );

        if ( self.options.poster ) {
          wrapper.style.backgroundSize = self.options.posterStyle.size;
          wrapper.style.backgroundPosition = self.options.posterStyle.position;
          wrapper.style.backgroundRepeat = self.options.posterStyle.repeat;
          wrapper.style.backgroundAttachment = self.options.posterStyle.attachment;
          wrapper.style.backgroundImage = `url('${ self.options.poster }')`;
        }

        self.wrapper = wrapper;
        self.container.insertBefore( wrapper, self.container.firstChild );
      };

      // Generates an overlay that is placed above the media to prevent interaction
      const constructOverlay = ( self = this ) => {
        const overlay = document.createElement( 'div' );
        overlay.style.position = 'absolute';
        if ( self.options.overlayClass ) {
          if ( 'function' === typeof self.options.overlayClass ) {
            overlay.classList.add( self.options.overlayClass.call( self ) );
          } else {
            overlay.classList.add.apply( overlay.classList, self.options.overlayClass.split( /[ ,]+/ ) );
          }
        }

        overlay.style.left = 0;
        overlay.style.top = 0;
        overlay.style.height = '100%';
        overlay.style.width = '100%';
        // Above the video, even when the video is added later
        overlay.style.zIndex = 1;

        self.wrapper.appendChild( overlay );
      };

      const constructPlayer = ( self = this ) => {
        const events = {
          ready: () => {
            self.fire( 'ready', self );
          },
          play: e => {
            self.el.style.opacity = '1';
            self.fire( 'play', self, e );
          },
          pause: e => {
            self.fire( 'pause', self, e );
          },
          end: e => {
            if ( ! self.options.loop ) {
              self.el.style.opacity = '0';
            }
            self.fire( 'end', self, e );
          },
          create: video => {
            video.style.position = 'absolute';
            video.style.left = '50%';
            video.style.top = '50%';
            video.style.width = '100%';
            video.style.height = '100%';
            video.style.opacity = '0';
            video.style.objectFit = 'cover';
            video.style.transform = 'translateX(-50%) translateY(-50%)';

            if ( self.options.extra ) {
              Object.keys( self.options.extra ).forEach( ( key ) => {
                video.setAttribute( key, self.options.extra[ key ] );
              } );
            }

            self.el = video;

            // Resize the frame
            self.resize();

            self.fire( 'create', self, video );
          },
        };

        if ( self.type === 'youtube' ) {
          self.worker = new YouTubeVW( global, document, self.videoID, self.wrapper, self.options, events );
        } else if ( self.type === 'html5' ) {
          self.worker = new HTML5VW( document, self.videoID, self.wrapper, self.options, events );
        } else if ( self.type === 'vimeo' ) {
          self.worker = new VimeoVW( global, document, self.videoID, self.wrapper, self.options, events );
        }
      };

      // Whether the video should play here, or only the poster should show
      const wantsVideo = () => {
        if ( ! this.type || ( this.options.isMobile && this.options.isMobile() ) ) {
          return false;
        }

        return ! ( this.options.respectReducedMotion && global.matchMedia && global.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
      };

      // Adds or removes the video when that changes, for example when the window is resized
      this.syncPlayer = () => {
        if ( ! wantsVideo() ) {
          this.removePlayer();
        } else if ( ! this.worker ) {
          constructPlayer();
        }
      };

      // Add the wrapper
      constructWrapper();
      // Initialize provider
      this.syncPlayer();

      // Add the overlay
      constructOverlay();

      // Add resize event
      if ( this.options.autoResize ) {
        this.onResize = throttle( 200, () => {
          this.syncPlayer();
          this.resize();
        } );
        global.addEventListener( 'resize', this.onResize, false );
      }

      // Resize
      this.resize();

      // Store the instance in the container
      this.container.iwideo = this;
      this.container.setAttribute( 'data-iwideo-initialized', true );
    }

    // Destroys and unloads the player
    destroy() {
      if ( this.onResize ) {
        global.removeEventListener( 'resize', this.onResize, false );
        this.onResize.cancel();
        this.onResize = null;
      }

      this.removePlayer();

      if ( this.wrapper && this.wrapper.parentNode ) {
        this.wrapper.parentNode.removeChild( this.wrapper );
      }

      if ( this.container ) {
        this.container.removeAttribute( 'data-iwideo-initialized' );
        if ( this.container.iwideo === this ) {
          delete this.container.iwideo;
        }
      }
    }

    // Stops the player and removes the video, leaving the poster
    removePlayer() {
      // The video is removed below even if this fails
      if ( this.worker ) {
        try {
          this.worker.destroy();
        } catch {
          // Nothing to do when error is invoked
        }
        this.worker = null;
      }

      if ( this.el && this.el.parentNode ) {
        this.el.parentNode.removeChild( this.el );
      }
      this.el = null;
    }

    // Resizes the player to provide the best viewing experience
    resize() {
      // If there is no element, return
      if ( ! this.el ) {
        return;
      }

      const containerHeight = this.container.offsetHeight;
      const containerWidth = this.container.offsetWidth;
      const ratio = this.options.ratio;

      // The picture inside the video, as a part of the video's height. Black
      // bars in the video make it wider (bars above and below) or narrower
      // (bars on the sides) than the video.
      const crop = parseFloat( this.options.cropRatio ) || ratio;
      const pictureWidth = Math.min( crop, ratio );
      const pictureHeight = Math.min( 1, ratio / crop );

      // The smallest size at which the picture covers the container
      const height = Math.max( containerWidth / pictureWidth, containerHeight / pictureHeight );
      const width = height * ratio;

      this.el.style.height = Math.abs( height - containerHeight ) < 1 ? '100%' : Math.ceil( height ) + 'px';
      this.el.style.width = Math.abs( width - containerWidth ) < 1 ? '100%' : Math.ceil( width ) + 'px';
    }

    // Starts the video playback
    play() {
      if ( this.worker ) {
        this.worker.play();
      }
      return this;
    }

    // Pauses the video playback
    pause() {
      if ( this.worker ) {
        this.worker.pause();
      }
      return this;
    }

    // Hides the media and shows the poster behind it
    showPoster() {
      this.pause().el.style.opacity = '0';
    }

    // events
    on( name, callback ) {
      this.userEventsList = this.userEventsList || [];

      // add new callback in events list
      ( this.userEventsList[ name ] || ( this.userEventsList[ name ] = [] ) ).push( callback );
    }

    off( name, callback ) {
      if ( ! this.userEventsList || ! this.userEventsList[ name ] ) {
        return;
      }

      if ( ! callback ) {
        delete this.userEventsList[ name ];
      } else {
        this.userEventsList[ name ].forEach( ( val, key ) => {
          if ( val === callback ) {
            this.userEventsList[ name ][ key ] = false;
          }
        } );
      }
    }

    fire( name ) {
      const args = [].slice.call( arguments, 1 );
      if ( this.userEventsList && typeof this.userEventsList[ name ] !== 'undefined' ) {
        const self = this;
        self.userEventsList[ name ].forEach( function( val ) {
          if ( val ) {
            val.apply( self, args );
          }
        } );
      }
    }
  }

  iwideo.destroy = () => {
    forEach( document.querySelectorAll( '[data-iwideo-initialized]' ), el => {
      if ( el.iwideo ) {
        el.iwideo.destroy();
      }
    } );
  };

  iwideo.resize = () => {
    forEach( document.querySelectorAll( '[data-iwideo-initialized]' ), el => {
      if ( el.iwideo ) {
        el.iwideo.resize();
      }
    } );
  };

  // Provide method for scanning the DOM and initializing iwideo from attribute
  iwideo.scan = () => {
    // API method for scanning the DOM and initializing vide instances from data-vide attribute
    // Scan the DOM for elements that have data-iwideo attribute and initialize new iwideo instance based on that attribute
    const scan = () => {
      forEach( document.querySelectorAll( '[data-iwideo]' ), el => {
        // Get the element
        // Check if the element is already instantiated
        if ( 'undefined' !== typeof el.iwideo ) {
          // this element already has an instance
          return;
        }

        try {
          new iwideo( el, JSON.parse( decodeURIComponent( el.getAttribute( 'data-iwideo' ) ) ) );
        } catch {
          // Nothin to do when an error is invoked
        }
      } );
    };

    if ( document.readyState !== 'loading' ) {
      scan();
    } else {
      document.addEventListener( 'DOMContentLoaded', scan );
    }
  };

  iwideo.scan();

  // Return iwideo
  return iwideo;
} )( 'undefined' !== typeof window ? window : undefined, document );
