const shop = document.querySelector('#souvenirs')
const search = shop.querySelector('input')
const filters = shop.querySelectorAll('[data-filter]')
const cards = shop.querySelectorAll('.shop-list li')
const dialog = shop.querySelector('dialog')
const empty = shop.querySelector('#no-items')
const favorites = shop.querySelector('[data-filter="Favorites"]')
const productNames = new Set(Array.from(cards, card => card.dataset.name))
let category = 'All'
let saved = new Set()
try {
  const gifts = JSON.parse(localStorage.getItem('arte.gifts') || '[]')
  saved = new Set(gifts.filter(name => productNames.has(name)))
} catch { /* Keep the list in memory if storage is unavailable. */ }

function refreshShop() {
  favorites.textContent = 'Favorites (' + saved.size + ')'
  let count = 0
  const term = search.value.trim().toLowerCase()
  for (const card of cards) {
    const { name, group } = card.dataset
    const chosen = saved.has(name)
    const button = card.querySelector('.save-item')
    button.setAttribute('aria-pressed', String(chosen))
    button.textContent = chosen ? '♥' : '♡'
    const match = category === 'All' || category === group || (category === 'Favorites' && chosen)
    const searchable = name + ' ' + card.querySelector('small').textContent
    card.hidden = !match || !searchable.toLowerCase().includes(term)
    if (!card.hidden) count++
  }
  shop.querySelector('#item-count').textContent = count + (count === 1 ? ' item' : ' items')
  empty.hidden = count > 0
  empty.textContent = category === 'Favorites' && !saved.size
    ? 'No favorites yet. Select All and tap a heart to save a gift.'
    : 'No matches. Try another category or clear your search.'
}
filters.forEach(button => {
  button.onclick = () => {
    category = button.dataset.filter
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)))
    refreshShop()
  }
})
search.oninput = refreshShop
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
  heart.onclick = () => {
    if (saved.has(name)) saved.delete(name)
    else saved.add(name)
    try { localStorage.setItem('arte.gifts', JSON.stringify([...saved])) } catch { /* Keep favorites for this visit. */ }
    refreshShop()
    if (card.hidden) favorites.focus()
  }
  card.querySelector('.photo').onclick = () => {
    const image = dialog.querySelector('img')
    image.src = card.querySelector('img').src
    image.alt = name
    dialog.querySelector('h3').textContent = name
    dialog.showModal()
  }
})

refreshShop()
