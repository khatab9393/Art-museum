import { esc } from '../lib/dom.js';

/** "[ Text ]" link whose text fills with a solid block on hover. */
export function labelLink({ href, text, brackets = true, current = false, inverse = true, attrs = '' }) {
  const bracket = (c) => (brackets ? `<span class="bracket" aria-hidden="true">${c}</span>` : '');
  return `<a class="label-row t-sm upper${current ? ' is-current' : ''}" href="${esc(href)}"${
    current ? ' aria-current="page"' : ''
  } ${attrs}>${bracket('[')}<span class="label${inverse ? ' label--inverse' : ''}"><span>${esc(text)}</span></span>${bracket(']')}</a>`;
}

/** "[ x ]" where the brackets close in on hover. */
export const slideBrackets = (inner) =>
  `<span class="slide-brackets" aria-hidden="true"><b>[</b><i>${inner}</i><b>]</b></span>`;
