const collectionTabs = [...document.querySelectorAll('.botanical-collection-switch [role="tab"]')];
const collectionPanels = collectionTabs.map(tab => document.querySelector(`#${tab.getAttribute('aria-controls')}`));
const imageViewer = document.querySelector('#botanicalImageViewer');
const viewerImage = imageViewer.querySelector('[data-viewer-image]');
const viewerCaption = imageViewer.querySelector('[data-viewer-caption]');

// Show one collection panel at a time.
function selectCollectionTab(selectedTab) {
  collectionTabs.forEach((tab, index) => {
    const selected = tab === selectedTab;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    collectionPanels[index].hidden = !selected;
  });
}

// Support standard arrow-key navigation between the collection tabs.
document.querySelector('.botanical-collection-switch').addEventListener('click', event => {
  const tab = event.target.closest('[role="tab"]');
  if (tab) selectCollectionTab(tab);
});

document.querySelector('.botanical-collection-switch').addEventListener('keydown', event => {
  const currentIndex = collectionTabs.indexOf(event.target.closest('[role="tab"]'));
  if (currentIndex < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  let nextIndex;

  if (event.key === 'Home') {
    nextIndex = 0;
  } else if (event.key === 'End') {
    nextIndex = collectionTabs.length - 1;
  } else {
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    nextIndex = (currentIndex + direction + collectionTabs.length) % collectionTabs.length;
  }

  collectionTabs[nextIndex].focus();
  selectCollectionTab(collectionTabs[nextIndex]);
});

// Open artwork and specimens in the in-page viewer.
document.querySelector('#botanical').addEventListener('click', event => {
  const imageButton = event.target.closest('[data-view-image]');
  if (imageButton) {
    const image = imageButton.querySelector('img');
    viewerImage.src = image.currentSrc || image.src;
    viewerImage.alt = image.alt;
    viewerCaption.textContent = imageButton.dataset.viewerCaption;
    imageViewer.showModal();
    return;
  }

  if (event.target.closest('[data-viewer-close]')) imageViewer.close();
});

imageViewer.addEventListener('click', event => {
  if (event.target === imageViewer) imageViewer.close();
});
