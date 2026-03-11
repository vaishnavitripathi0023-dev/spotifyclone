 
const playBtn = document.getElementById('playBtn');
const progressBar = document.getElementById('progressBar');
const volumeControl = document.getElementById('volume');

const prevBtn = document.querySelector('.fa-backward-step');
const nextBtn = document.querySelector('.fa-forward-step');

const titleEl = document.querySelector('.song-title');
const artistEl = document.querySelector('.song-artist');
const coverEl = document.querySelector('.song-img');

let audio = new Audio();
let tracks = [];
let currentIndex = 0;
let isPlaying = false;

// Fetch tracks from backend
async function loadTracks() {
  try {
    const res = await fetch('/api/tracks');
    tracks = await res.json();
    if (!tracks || tracks.length === 0) {
      console.warn('No tracks found in backend.');
      return;
    }
    // load first track
    loadTrackByIndex(0);
  } catch (err) {
    console.error('Failed to load tracks:', err);
  }
}

function loadTrackByIndex(i) {
  if (!tracks[i]) return;
  currentIndex = i;
  const t = tracks[i];
  // stream endpoint
  audio.src = `/stream/${t.id}`;
  audio.preload = 'metadata';

  // update UI info
  if (titleEl) titleEl.textContent = t.title;
  if (artistEl) artistEl.textContent = t.artist;
  if (coverEl) coverEl.src = t.cover || '/assets/card1img.jpg';

  // reset progress
  progressBar.value = 0;
  // auto-play when loadTrackByIndex is called if previously playing
  if (isPlaying) audio.play().catch(e => console.warn(e));
}

playBtn.addEventListener('click', () => {
  if (!audio.src) {
    // nothing loaded — try load first track
    if (tracks.length) loadTrackByIndex(0);
    else return;
  }
  if (audio.paused) {
    audio.play().then(() => {
      isPlaying = true;
      playBtn.classList.remove('fa-circle-play');
      playBtn.classList.add('fa-circle-pause');
    }).catch(err => console.warn('Play prevented:', err));
  } else {
    audio.pause();
    isPlaying = false;
    playBtn.classList.remove('fa-circle-pause');
    playBtn.classList.add('fa-circle-play');
  }
});

// Update progress bar as audio plays
audio.addEventListener('timeupdate', () => {
  if (!audio.duration || isNaN(audio.duration)) return;
  const percent = (audio.currentTime / audio.duration) * 100;
  progressBar.value = percent || 0;
});

// Seek when user changes progress bar
progressBar.addEventListener('input', () => {
  if (!audio.duration || isNaN(audio.duration)) return;
  const newTime = (progressBar.value / 100) * audio.duration;
  audio.currentTime = newTime;
});

// Volume control
volumeControl.addEventListener('input', () => {
  audio.volume = (volumeControl.value ?? 50) / 100;
});

// Next / Prev
if (nextBtn) {
  nextBtn.addEventListener('click', () => {
    const nextIndex = (currentIndex + 1) % tracks.length;
    loadTrackByIndex(nextIndex);
    // ensure playback continues
    if (isPlaying) {
      audio.play().catch(e => console.warn(e));
    } else {
      // toggle UI to playing state
      audio.play().then(() => {
        isPlaying = true;
        playBtn.classList.remove('fa-circle-play');
        playBtn.classList.add('fa-circle-pause');
      }).catch(e => {
        // keep as paused
      });
    }
  });
}
if (prevBtn) {
  prevBtn.addEventListener('click', () => {
    const prevIndex = (currentIndex - 1 + tracks.length) % tracks.length;
    loadTrackByIndex(prevIndex);
    if (isPlaying) audio.play().catch(e => console.warn(e));
  });
}

// When track ends, go to next automatically
audio.addEventListener('ended', () => {
  const nextIndex = (currentIndex + 1) % tracks.length;
  loadTrackByIndex(nextIndex);
  audio.play().catch(e => console.warn(e));
});

// initialize
window.addEventListener('load', () => {
  // default volume
  audio.volume = (document.getElementById('volume')?.value ?? 50) / 100;
  loadTracks();
});
