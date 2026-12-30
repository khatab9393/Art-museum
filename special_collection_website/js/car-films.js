const film = document.querySelector('#carMuseumFilm');
const filmSource = document.querySelector('#carFilmSource');
const filmTitle = document.querySelector('#carFilmTitle');
const filmCount = document.querySelector('#carFilmCount');
const filmStatus = document.querySelector('#carFilmStatus');
const filmOptions = [...document.querySelectorAll('#carFilmDots [data-film-index]')];
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentFilm = 0;
let pendingPlay;

// Load each film from its HTML control and update the carousel.
function showFilm(index, shouldPlay) {
  if (pendingPlay) film.removeEventListener('canplay', pendingPlay);
  pendingPlay = null;
  currentFilm = (index + filmOptions.length) % filmOptions.length;
  const selected = filmOptions[currentFilm];
  film.pause();
  filmSource.src = selected.dataset.filmSrc;
  film.poster = selected.dataset.filmPoster;
  film.classList.toggle('is-portrait', selected.dataset.filmOrientation === 'portrait');
  film.classList.toggle('is-landscape', selected.dataset.filmOrientation === 'landscape');
  filmTitle.textContent = selected.dataset.filmTitle;
  filmCount.textContent = `${String(currentFilm + 1).padStart(2, '0')} / ${String(filmOptions.length).padStart(2, '0')}`;
  filmOptions.forEach((option, optionIndex) => {
    option.setAttribute('aria-pressed', String(optionIndex === currentFilm));
  });
  filmStatus.textContent = '';
  film.load();
  if (shouldPlay) {
    const selectedSource = filmSource.getAttribute('src');
    pendingPlay = () => {
      pendingPlay = null;
      if (filmSource.getAttribute('src') === selectedSource) playCurrentFilm();
    };
    if (film.readyState >= 3) pendingPlay();
    else film.addEventListener('canplay', pendingPlay, { once: true });
  }
}

function playCurrentFilm() {
  film.play().then(() => {
    filmStatus.textContent = '';
  }).catch(error => {
    if (error.name === 'AbortError') return;
    if (error.name === 'NotAllowedError') {
      filmStatus.textContent = 'Select play to watch the film.';
      return;
    }
    filmStatus.textContent = 'This film could not be played.';
    console.error('Museum film playback failed:', error);
  });
}

document.querySelector('#carFilmPrevious').addEventListener('click', () => showFilm(currentFilm - 1, true));
document.querySelector('#carFilmNext').addEventListener('click', () => showFilm(currentFilm + 1, true));
document.querySelector('#carFilmDots').addEventListener('click', event => {
  const option = event.target.closest('[data-film-index]');
  if (option) showFilm(Number(option.dataset.filmIndex), true);
});

film.addEventListener('ended', () => {
  if (!prefersReducedMotion.matches) showFilm(currentFilm + 1, true);
});

film.addEventListener('play', () => {
  filmStatus.textContent = '';
});
