const gallery = document.querySelector('#vehicleGallery');
const featuredGallery = document.querySelector('#featuredVehicles');
const dialog = document.querySelector('#carExhibit');
const dialogContent = document.querySelector('#carExhibitContent');
const positionLabel = dialog.querySelector('[data-exhibit-position]');
const vehicleTiles = [...gallery.querySelectorAll('[data-vehicle]')];
const vehicleIds = vehicleTiles.map(tile => tile.dataset.vehicle);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeVehicle = '';
let previewTile = null;
let previewTimer;
let previewIndex = 0;

// Read each vehicle's gallery from its HTML template.
function photosFor(vehicleId) {
  const template = document.querySelector(`#vehicle-record-${vehicleId}`);
  return [...template.content.querySelectorAll('[data-photo]')];
}

function showTilePhoto(tile, photoIndex) {
  const photos = photosFor(tile.dataset.vehicle);
  const image = tile.querySelector('[data-card-photo]');
  const count = tile.querySelector('.vehicle-photo-count');
  image.src = photos[photoIndex].dataset.photo;
  count.textContent = `${photoIndex + 1} / ${photos.length}`;
  count.hidden = false;
}

function stopTilePreview(tile) {
  if (!previewTile || (tile && tile !== previewTile)) return;
  window.clearInterval(previewTimer);
  const photos = photosFor(previewTile.dataset.vehicle);
  previewTile.querySelector('[data-card-photo]').src = photos[0].dataset.photo;
  previewTile.querySelector('.vehicle-photo-count').hidden = true;
  previewTile = null;
}

// Rotate a card through its additional photographs while it is active.
function startTilePreview(tile) {
  if (previewTile === tile) return;
  stopTilePreview();
  const photos = photosFor(tile.dataset.vehicle);
  if (photos.length < 2) return;
  previewTile = tile;
  previewIndex = 1;
  showTilePhoto(tile, previewIndex);
  if (photos.length > 2 && !reduceMotion.matches) {
    previewTimer = window.setInterval(() => {
      previewIndex = previewIndex >= photos.length - 1 ? 1 : previewIndex + 1;
      showTilePhoto(tile, previewIndex);
    }, 1800);
  }
}

function showVehicle(vehicleId) {
  stopTilePreview();
  const template = document.querySelector(`#vehicle-record-${vehicleId}`);
  if (!template) return;
  activeVehicle = vehicleId;
  dialogContent.replaceChildren(template.content.cloneNode(true));
  const index = vehicleIds.indexOf(vehicleId);
  positionLabel.textContent = `${String(index + 1).padStart(2, '0')} / ${String(vehicleIds.length).padStart(2, '0')}`;
  dialog.querySelectorAll('[data-exhibit-step]').forEach(button => {
    const nextIndex = index + Number(button.dataset.exhibitStep);
    button.disabled = nextIndex < 0 || nextIndex >= vehicleIds.length;
  });
  if (!dialog.open) dialog.showModal();
}

// Keep vehicle navigation within the first and last exhibits.
function stepVehicle(step) {
  const currentIndex = vehicleIds.indexOf(activeVehicle);
  const nextIndex = currentIndex + step;
  if (nextIndex < 0 || nextIndex >= vehicleIds.length) return;
  showVehicle(vehicleIds[nextIndex]);
}

gallery.addEventListener('pointerover', event => {
  const tile = event.target.closest('[data-vehicle]');
  if (tile && event.pointerType !== 'touch' && !tile.contains(event.relatedTarget)) startTilePreview(tile);
});

gallery.addEventListener('pointerout', event => {
  const tile = event.target.closest('[data-vehicle]');
  if (tile && !tile.contains(event.relatedTarget)) stopTilePreview(tile);
});

gallery.addEventListener('focusin', event => {
  const tile = event.target.closest('[data-vehicle]');
  if (tile) startTilePreview(tile);
});

gallery.addEventListener('focusout', event => {
  const tile = event.target.closest('[data-vehicle]');
  if (tile && !tile.contains(event.relatedTarget)) stopTilePreview(tile);
});

// Open an exhibit when a visitor selects a gallery card.
gallery.addEventListener('click', event => {
  const tile = event.target.closest('[data-vehicle]');
  if (tile) showVehicle(tile.dataset.vehicle);
});

featuredGallery.addEventListener('click', event => {
  const card = event.target.closest('[data-featured-vehicle]');
  if (card) showVehicle(card.dataset.featuredVehicle);
});

dialog.addEventListener('click', event => {
  const closeButton = event.target.closest('.exhibit-close');
  if (closeButton) {
    dialog.close();
    return;
  }

  const stepButton = event.target.closest('[data-exhibit-step]');
  if (stepButton) {
    stepVehicle(Number(stepButton.dataset.exhibitStep));
    return;
  }

  const photoButton = event.target.closest('[data-photo]');
  if (photoButton) {
    // Swap the large exhibit image to the selected photograph.
    const mainImage = dialog.querySelector('.exhibit-image img');
    mainImage.src = photoButton.dataset.photo;
    mainImage.alt = photoButton.dataset.alt;
    dialog.querySelectorAll('[data-photo]').forEach(button => {
      button.setAttribute('aria-pressed', String(button === photoButton));
    });
    return;
  }

  if (event.target === dialog) dialog.close();
});
