document.querySelectorAll('.tabs a').forEach(link => {
  if (link.getAttribute('aria-current') === 'page') link.classList.add('on');
});
