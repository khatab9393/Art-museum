const shop = document.querySelector('#souvenirs')
const cards = shop.querySelectorAll('.shop-list li')
const dialog = shop.querySelector('dialog')
const controls = shop.querySelector('#shop-controls')
const search = shop.querySelector('#gift-search')
const category = shop.querySelector('#gift-category')
const views = shop.querySelectorAll('[data-shop-view]')
const favoritesButton = shop.querySelector('[data-shop-view="favorites"]')
const bagLink = shop.querySelector('#bag-link')
const favoritesHeading = shop.querySelector('#favorites-heading')
const results = shop.querySelector('#gift-results')
const categories = Array.from(shop.querySelectorAll('.shop-category'), section => ({
  section,
  products: Array.from(section.querySelectorAll('li'), card => ({
    card,
    text: (card.dataset.name + ' ' + card.querySelector('small').textContent).toLocaleLowerCase()
  }))
}))
const productNames = new Set(Array.from(cards, card => card.dataset.name))
let saved = new Set()
try {
  const gifts = JSON.parse(localStorage.getItem('arte.gifts') || '[]')
  saved = new Set(gifts.filter(name => productNames.has(name)))
} catch { /* Keep the list in memory if storage is unavailable. */ }

let view = 'all'
for (const { section } of categories) {
  const name = section.dataset.category
  category.add(new Option(name, name))
}

function filterGifts() {
  favoritesButton.textContent = 'Favorites (' + saved.size + ')'
  const terms = search.value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean)
  let visible = 0
  for (const { section, products } of categories) {
    const categoryMatches = !category.value || section.dataset.category === category.value
    let hasMatches = false
    for (const { card, text } of products) {
      const inView = view === 'all' || saved.has(card.dataset.name)
      card.hidden = !(categoryMatches && inView && terms.every(term => text.includes(term)))
      if (!card.hidden) {
        hasMatches = true
        visible++
      }
    }
    section.hidden = !hasMatches
  }
  if (view === 'favorites' && !saved.size) {
    results.textContent = 'Save gifts with the heart button to see them here.'
  } else {
    results.textContent = visible ? visible + (visible === 1 ? ' gift' : ' gifts') : 'No gifts match your filters.'
  }
}

for (const button of views) {
  button.addEventListener('click', () => {
    view = button.dataset.shopView
    for (const option of views) option.setAttribute('aria-pressed', String(option === button))
    favoritesHeading.hidden = view !== 'favorites'
    filterGifts()
  })
}
search.addEventListener('input', filterGifts)
category.addEventListener('change', filterGifts)

function renderFavorite(button, name) {
  const chosen = saved.has(name)
  button.setAttribute('aria-pressed', String(chosen))
  button.textContent = chosen ? '♥' : '♡'
}

cards.forEach(card => {
  const name = card.dataset.name
  const price = document.createElement('span')
  price.className = 'gift-price'
  price.textContent = formatGiftPrice(giftPrices[name])
  const add = document.createElement('button')
  add.type = 'button'
  add.className = 'btn add-to-bag'
  add.textContent = 'Add to bag'
  add.setAttribute('aria-label', 'Add to bag: ' + name)
  add.onclick = () => shoppingBag.changeQuantity(name, 1)
  card.append(price, add)

  const heart = card.querySelector('.save-item')
  heart.setAttribute('aria-label', name + ' favorite')
  renderFavorite(heart, name)
  heart.onclick = () => {
    if (saved.has(name)) saved.delete(name)
    else saved.add(name)
    try { localStorage.setItem('arte.gifts', JSON.stringify([...saved])) } catch { /* Keep favorites for this visit. */ }
    renderFavorite(heart, name)
    filterGifts()
    if (card.hidden) favoritesButton.focus()
  }
  card.querySelector('.photo').onclick = () => {
    const image = dialog.querySelector('img')
    image.src = card.querySelector('img').src
    image.alt = name
    dialog.querySelector('h3').textContent = name
    dialog.showModal()
  }
})

controls.hidden = results.hidden = false
filterGifts()

function updateBagLink() {
  try {
    let count = 0
    for (const quantity of shoppingBag.read().bag.values()) count += quantity
    bagLink.textContent = 'Shopping bag (' + count + ')'
  } catch {
    bagLink.textContent = 'Shopping bag'
  }
}
window.addEventListener('shopping-bag-change', updateBagLink)
window.addEventListener('pageshow', updateBagLink)
updateBagLink()
