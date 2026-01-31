/**
 * WhiteLabelYouTubePlayer - YouTube embed with maximum branding removal
 * 
 * Features:
 * - CSS masks over Share button (top-right) and channel watermark (bottom-right)
 * - modestbranding + rel=0 + iv_load_policy=3 for minimal YouTube UI
 * - End-screen suppression: seeks back just before video ends to prevent suggestions
 * - Blocks right-click and long-press context menus
 * - Responsive 16:9 aspect ratio
 * - Dark-mode compatible
 */

import { useRef, useEffect, useCallback, useState } from 'react';
import mahimaLogo from '@/assets/mahima-logo.png';

// YouTube IFrame API types
interface YTPlayer {
  destroy: () => void;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  pauseVideo: () => void;
}

interface YTPlayerEvent {
  data: number;
  target: YTPlayer;
}

interface YTPlayerOptions {
  videoId: string;
  playerVars: Record<string, number | string | undefined>;
  events: {
    onReady?: () => void;
    onStateChange?: (event: YTPlayerEvent) => void;
  };
}

interface YTAPI {
  Player: new (element: HTMLElement, options: YTPlayerOptions) => YTPlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT: YTAPI;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface WhiteLabelYouTubePlayerProps {
  /** YouTube video ID or full URL */
  videoId: string;
  /** Accent color for loading spinner and bottom bar */
  accentColor?: string;
  /** Callback when video starts playing */
  onPlay?: () => void;
  /** Callback when video ends */
  onEnd?: () => void;
  /** Show the decorative bottom accent bar */
  showAccentBar?: boolean;
  /** Custom class name for the container */
  className?: string;
}


// Load YouTube IFrame API once
let apiLoaded = false;
const loadYouTubeAPI = (): Promise<void> => {
  return new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve();
      return;
    }
    
    if (apiLoaded) {
      // Wait for existing load
      const checkReady = setInterval(() => {
        if (window.YT && window.YT.Player) {
          clearInterval(checkReady);
          resolve();
        }
      }, 100);
      return;
    }
    
    apiLoaded = true;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    
    const existingCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      existingCallback?.();
      resolve();
    };
    
    document.head.appendChild(tag);
  });
};

// Extract YouTube ID from various URL formats
const extractYouTubeId = (input: string): string | null => {
  if (!input) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];
  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const WhiteLabelYouTubePlayer = ({
  videoId,
  accentColor = '#ff9b00',
  onPlay,
  onEnd,
  showAccentBar = true,
  className = '',
}: WhiteLabelYouTubePlayerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const iframeRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isApiReady, setIsApiReady] = useState(false);

  const cleanVideoId = extractYouTubeId(videoId);

  // Initialize YouTube IFrame API
  useEffect(() => {
    loadYouTubeAPI().then(() => setIsApiReady(true));
  }, []);

  // Create player when API is ready
  useEffect(() => {
    if (!isApiReady || !cleanVideoId || !iframeRef.current) return;

    // Destroy existing player
    if (playerRef.current) {
      playerRef.current.destroy();
      playerRef.current = null;
    }

    playerRef.current = new window.YT.Player(iframeRef.current, {
      videoId: cleanVideoId,
      playerVars: {
        modestbranding: 1,
        rel: 0,
        showinfo: 0,
        iv_load_policy: 3,
        controls: 1,
        fs: 1,
        playsinline: 1,
        origin: window.location.origin,
        enablejsapi: 1,
        // Hide end screen suggestions by not showing related videos
        end: undefined,
      },
      events: {
        onReady: () => {
          setIsLoading(false);
        },
        onStateChange: (event) => {
          // Suppress end screen by seeking back just before video ends
          if (event.data === window.YT.PlayerState.ENDED) {
            const duration = playerRef.current?.getDuration() || 0;
            if (duration > 0) {
              playerRef.current?.seekTo(duration - 0.5, true);
              playerRef.current?.pauseVideo();
            }
            onEnd?.();
          }
          
          if (event.data === window.YT.PlayerState.PLAYING) {
            onPlay?.();
          }
        },
      },
    });

    return () => {
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [isApiReady, cleanVideoId, onPlay, onEnd]);

  // Block context menu
  const preventContextMenu = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    return false;
  }, []);

  if (!cleanVideoId) {
    return (
      <div className="aspect-video bg-muted rounded-xl flex items-center justify-center">
        <p className="text-muted-foreground">Video not available</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-xl overflow-hidden shadow-2xl bg-black select-none ${className}`}
      onContextMenu={preventContextMenu}
      style={{
        WebkitTouchCallout: 'none',
        WebkitUserSelect: 'none',
        touchAction: 'manipulation',
      }}
    >
      {/* 16:9 aspect ratio container */}
      <div className="relative w-full pt-[56.25%]">
        {/* Loading spinner */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black z-20">
            <div
              className="w-12 h-12 border-4 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: `${accentColor} transparent transparent transparent` }}
            />
          </div>
        )}

        {/* YouTube player container */}
        <div
          ref={iframeRef}
          className="absolute inset-0 w-full h-full"
        />

        {/* === MAHIMA ACADEMY BRANDING OVERLAYS - Hide YouTube branding === */}
        
        {/* Mask: Share button area (top-right corner) - FULLY COVER with Logo */}
        <div
          className="absolute top-0 right-0 w-32 h-32 z-30 pointer-events-none"
          aria-hidden="true"
        >
          {/* Solid black background to fully hide share button */}
          <div className="absolute inset-0 bg-gradient-to-bl from-black via-black/95 to-transparent" />
          <img 
            src={mahimaLogo} 
            alt="" 
            className="absolute top-3 right-3 w-14 h-14 rounded-full opacity-90 select-none"
            draggable={false}
          />
        </div>

        {/* Additional solid mask layer for top-right YouTube controls */}
        <div
          className="absolute top-0 right-0 w-20 h-14 bg-black z-35 pointer-events-none"
          aria-hidden="true"
        />

        {/* Mask: Channel watermark area (bottom-right corner, above controls) */}
        <div
          className="absolute bottom-[48px] right-0 w-[140px] h-[60px] bg-gradient-to-tl from-black via-black/90 to-transparent rounded-tl-lg pointer-events-none z-30"
          aria-hidden="true"
        />

        {/* Clickable overlay for Share button zone - blocks interaction completely */}
        <div
          className="absolute top-0 right-0 w-32 h-32 z-40 cursor-default"
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); }}
          onContextMenu={(e) => { e.stopPropagation(); e.preventDefault(); }}
          aria-hidden="true"
          style={{ pointerEvents: 'auto' }}
        />
        
        {/* Additional block for YouTube top-right menu (3-dot menu) */}
        <div
          className="absolute top-0 right-0 w-24 h-16 z-45 cursor-default"
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); }}
          onContextMenu={(e) => { e.stopPropagation(); e.preventDefault(); }}
          aria-hidden="true"
          style={{ pointerEvents: 'auto', background: 'rgba(0,0,0,0.9)' }}
        />
      </div>

      {/* Mahima Academy Logo Watermark - Top Left */}
      <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none z-50 select-none">
        <img 
          src={mahimaLogo} 
          alt="" 
          className="w-8 h-8 rounded-full opacity-60"
          draggable={false}
        />
        <span className="text-white/40 text-xs font-semibold tracking-wide">
          Mahima Academy
        </span>
      </div>

      {/* Decorative accent bar at bottom */}
      {showAccentBar && (
        <div
          className="absolute bottom-0 left-0 right-0 h-1 z-50"
          style={{
            background: `linear-gradient(to right, ${accentColor}, ${accentColor}dd)`,
          }}
        />
      )}
    </div>
  );
};

export default WhiteLabelYouTubePlayer;

