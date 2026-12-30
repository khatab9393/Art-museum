const castleMap = document.querySelector('#castleMap');
const mapScene = document.querySelector('#castleMapScene');
const castleDialog = document.querySelector('#castleExhibit');
const castleDialogContent = document.querySelector('#castleExhibitContent');
const positionLabel = castleDialog.querySelector('[data-exhibit-position]');
const castleStops = [...document.querySelectorAll('.castle-stop[data-castle-target]')];
const castleIds = castleStops.map(stop => stop.dataset.castleTarget);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeCastle = '';
let openingTimer;

// Fill the dialog from the matching castle entry in the page.
function openCastle(castleId) {
  const template = document.querySelector(`#castle-record-${castleId}`);
  if (!template) return;
  activeCastle = castleId;
  castleDialogContent.replaceChildren(template.content.cloneNode(true));
  const index = castleIds.indexOf(castleId);
  positionLabel.textContent = `${String(index + 1).padStart(2, '0')} / ${String(castleIds.length).padStart(2, '0')}`;
  castleDialog.querySelectorAll('[data-exhibit-step]').forEach(button => {
    const nextIndex = index + Number(button.dataset.exhibitStep);
    button.disabled = nextIndex < 0 || nextIndex >= castleIds.length;
  });
  if (!castleDialog.open) castleDialog.showModal();
}

// Center the selected marker while keeping the map artwork local to the page.
function focusCastleOnMap(castleId) {
  const marker = castleMap.querySelector(`.castle-map-marker[data-castle-target="${castleId}"]`);
  if (!marker) return;
  const scale = 1.38;
  const x = castleMap.clientWidth * Number(marker.dataset.mapX) / 100;
  const y = castleMap.clientHeight * Number(marker.dataset.mapY) / 100;
  mapScene.style.setProperty('--map-translate-x', `${castleMap.clientWidth / 2 - x * scale}px`);
  mapScene.style.setProperty('--map-translate-y', `${castleMap.clientHeight / 2 - y * scale}px`);
  mapScene.style.setProperty('--map-scale', String(scale));
  mapScene.classList.add('is-focused');
}

// Keep map selection, the location list, and castle details in sync.
function selectCastle(castleId) {
  const dialogWasOpen = castleDialog.open;
  window.clearTimeout(openingTimer);
  focusCastleOnMap(castleId);
  document.querySelectorAll('[data-castle-target]').forEach(button => {
    const selected = button.dataset.castleTarget === castleId;
    button.setAttribute('aria-pressed', String(selected));
  });

  if (dialogWasOpen || reduceMotion.matches) {
    openCastle(castleId);
    return;
  }
  openingTimer = window.setTimeout(() => openCastle(castleId), 650);
}

document.querySelectorAll('[data-castle-target]').forEach(button => {
  button.addEventListener('click', () => selectCastle(button.dataset.castleTarget));
});

castleMap.querySelector('[data-map-reset]').addEventListener('click', () => {
  // Restore the full map and clear the selected location.
  mapScene.classList.remove('is-focused');
  mapScene.style.removeProperty('--map-translate-x');
  mapScene.style.removeProperty('--map-translate-y');
  mapScene.style.removeProperty('--map-scale');
  document.querySelectorAll('[data-castle-target]').forEach(button => button.setAttribute('aria-pressed', 'false'));
});

castleDialog.addEventListener('click', event => {
  const closeButton = event.target.closest('.exhibit-close');
  if (closeButton) {
    castleDialog.close();
    return;
  }

  const stepButton = event.target.closest('[data-exhibit-step]');
  if (stepButton) {
    const currentIndex = castleIds.indexOf(activeCastle);
    const nextIndex = currentIndex + Number(stepButton.dataset.exhibitStep);
    if (nextIndex < 0 || nextIndex >= castleIds.length) return;
    selectCastle(castleIds[nextIndex]);
    return;
  }

  const photoButton = event.target.closest('.castle-photo-thumb');
  if (photoButton) {
    // Update the large photo and its credit from the selected thumbnail.
    const mainImage = castleDialog.querySelector('[data-castle-main]');
    const photoCredit = castleDialog.querySelector('[data-photo-credit]');
    const photoSource = castleDialog.querySelector('[data-photo-source]');
    mainImage.src = photoButton.dataset.photo;
    mainImage.alt = photoButton.dataset.alt;
    photoCredit.textContent = photoButton.dataset.credit;
    photoSource.hidden = !photoButton.dataset.source;
    if (photoButton.dataset.source) photoSource.href = photoButton.dataset.source;
    castleDialog.querySelectorAll('.castle-photo-thumb').forEach(button => {
      button.setAttribute('aria-pressed', String(button === photoButton));
    });
    return;
  }

  if (event.target === castleDialog) castleDialog.close();
});
