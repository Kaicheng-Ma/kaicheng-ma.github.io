(() => {
  const player = document.querySelector('[data-reworld-player]');
  const video = player?.querySelector('video');
  const play = player?.querySelector('.reworld-play');
  if (!video || !play) return;

  // Enhance the native player with a clear poster button. Without JS, native controls remain.
  video.controls = false;
  play.hidden = false;
  function startVideo() {
    video.controls = true;
    play.hidden = true;
    video.focus({ preventScroll: true });
    video.play().catch(() => {
      // Native controls stay available if playback requires another gesture or fails to load.
    });
  }
  play.addEventListener('click', startVideo);
  for (const link of document.querySelectorAll('[data-reworld-jump]')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      // Follow the normal fragment link while using the same gesture to start the video.
      startVideo();
    });
  }
})();
