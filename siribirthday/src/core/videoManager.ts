export class VideoManager {
  private observer: IntersectionObserver | null = null;
  private videos = new Set<HTMLVideoElement>();
  private visibleVideos = new Set<HTMLVideoElement>();
  private reducedMotion = false;
  private fallbackVisibilityCheck = false;

  private onFallbackScroll = (): void => {
    if (!this.fallbackVisibilityCheck || document.hidden) return;
    this.videos.forEach((video) => {
      const bounds = video.getBoundingClientRect();
      const isNearView = bounds.bottom >= -250 && bounds.top <= window.innerHeight + 250;
      if (isNearView) {
        this.visibleVideos.add(video);
        this.hydrate(video, !this.reducedMotion);
      } else {
        this.visibleVideos.delete(video);
        video.pause();
      }
    });
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.videos.forEach((video) => video.pause());
      return;
    }
    this.visibleVideos.forEach((video) => this.hydrate(video, !this.reducedMotion));
  };

  init(reducedMotion: boolean): void {
    this.reducedMotion = reducedMotion;
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    const els = document.querySelectorAll<HTMLVideoElement>('video[data-src]');
    els.forEach((video) => {
      this.videos.add(video);
      video.muted = true;
      video.playsInline = true;
      video.loop = true;
      video.preload = 'metadata';

      video.addEventListener('error', () => {
        video.classList.add('video-fallback');
      });
    });

    const IntersectionObserverCtor = window.IntersectionObserver as typeof IntersectionObserver | undefined;
    if (typeof IntersectionObserverCtor !== 'function') {
      this.fallbackVisibilityCheck = true;
      window.addEventListener('scroll', this.onFallbackScroll, { passive: true });
      window.addEventListener('resize', this.onFallbackScroll, { passive: true });
      this.onFallbackScroll();
      return;
    }

    this.observer = new IntersectionObserverCtor(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement;
          if (entry.isIntersecting) {
            this.visibleVideos.add(video);
            this.hydrate(video, !this.reducedMotion);
          } else {
            this.visibleVideos.delete(video);
            video.pause();
          }
        }
      },
      { rootMargin: '250px 0px', threshold: 0.15 }
    );

    els.forEach((v) => this.observer?.observe(v));
  }

  private hydrate(video: HTMLVideoElement, autoPlay: boolean): void {
    const dataSrc = video.dataset.src;
    if (dataSrc && !video.getAttribute('src')) {
      video.src = dataSrc;
      video.load();
    }
    if (autoPlay && !document.hidden && video.paused) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay blocked; poster + manual tap remains available
        });
      }
    }
  }

  dispose(): void {
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    window.removeEventListener('scroll', this.onFallbackScroll);
    window.removeEventListener('resize', this.onFallbackScroll);
    this.fallbackVisibilityCheck = false;
    this.observer?.disconnect();
    this.observer = null;
    this.videos.forEach((v) => {
      v.pause();
      v.removeAttribute('src');
      v.load();
    });
    this.videos.clear();
    this.visibleVideos.clear();
  }
}
