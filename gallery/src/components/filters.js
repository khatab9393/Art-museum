import { CATEGORIES, dict } from '../i18n.js';
import { $, esc } from '../lib/dom.js';

/** Row of category checkboxes. */
export const categoryChecks = (locale, selected) =>
  CATEGORIES.map(
    (category) => `
      <button type="button" class="check" data-category="${category.id}" aria-pressed="${selected.includes(category.id)}">
        <span class="check__wrap label-row"><span class="check__box" aria-hidden="true">[<i></i>]</span><span>${esc(category[locale])}</span></span>
      </button>`,
  ).join('');

export function syncChecks(root, selected) {
  root
    .querySelectorAll('[data-category]')
    .forEach((button) => button.setAttribute('aria-pressed', selected.includes(button.dataset.category)));
}

/** Collapsible search field shared by the grid, list and artist table. */
export function searchField({ locale, label, query = '', placeholder = '', onInput, onToggle }) {
  const t = dict[locale].filter;
  const node = document.createElement('div');
  node.className = 'search';
  node.innerHTML = `
    <div class="search__field">
      <input type="search" aria-label="${esc(label)}" placeholder="${esc(placeholder)}" autocomplete="off" value="${esc(query)}" />
      <button type="button" class="search__clear upper" hidden>${esc(t.clearInput)}</button>
    </div>
    <button type="button" class="search__toggle upper fill-host" aria-expanded="false"></button>`;
  const input = $('input', node);
  const clear = $('.search__clear', node);
  const button = $('.search__toggle', node);
  let open = false;

  const sync = () => {
    node.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', open);
    button.setAttribute('aria-label', open ? t.clearAndClose : label);
    button.innerHTML = open ? '⨯' : `<span class="label label--inverse"><span>${esc(t.search)}</span></span>`;
    clear.hidden = !input.value;
  };
  const setOpen = (value, focus = true) => {
    open = value;
    if (!open) input.value = '';
    sync();
    // Focus at once: phones only show the keyboard when this happens inside the tap itself.
    if (open && focus) input.focus();
  };
  input.addEventListener('input', () => {
    sync();
    onInput(input.value);
  });
  clear.addEventListener('click', () => {
    input.value = '';
    sync();
    input.focus();
    onInput('');
  });
  button.addEventListener('click', () => {
    setOpen(!open);
    if (!open) onInput('');
    onToggle?.(open);
  });
  open = !!query;
  sync();
  return { node, setOpen, isOpen: () => open };
}
