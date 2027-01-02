const payment = document.querySelector('#payment')
const formPanel = document.querySelector('#checkout-form')
const deliveryDetails = document.querySelector('#delivery-details')
const deliveryLocation = payment.elements.deliveryLocation
const deliveryAddress = payment.elements.address
const methods = document.querySelector('#payment-methods')
const submitOrder = payment.querySelector('[type=submit]')
const feedback = document.querySelector('#feedback')
const cardReview = document.querySelector('#card-review')
const cardReviewTotal = document.querySelector('#card-review-total')
const cardDetails = document.querySelector('#card-details')
const cardNumber = document.querySelector('#demo-card-number')
const cardExpiry = document.querySelector('#demo-card-expiry')
const confirmation = document.querySelector('#confirmation')
let snapshot
let total = 0
let items = []
let processing = false

function showFeedback(message, state = '') {
  feedback.textContent = message
  feedback.dataset.state = state
}

function updatePaymentControls() {
  const pickup = deliveryLocation.value === 'pickup'
  deliveryDetails.disabled = processing
  deliveryAddress.closest('div').hidden = pickup
  deliveryAddress.disabled = pickup
  deliveryAddress.required = !pickup

  const card = payment.elements.method.value === 'card'
  methods.disabled = submitOrder.disabled = processing || !total
  submitOrder.textContent = processing
    ? 'Processing…'
    : card && total ? 'Enter card details' : 'Place demo order'
}

function review(state = shoppingBag.read()) {
  snapshot = state.snapshot
  total = state.total
  items = Array.from(state.bag, ([name, quantity]) => name + ' × ' + quantity)
  updatePaymentControls()
}

payment.onchange = event => {
  if (event.target.name === 'method' && event.target.value === 'pickup') {
    deliveryLocation.value = 'pickup'
  }
  if (event.target === deliveryLocation && deliveryLocation.value !== 'pickup') {
    payment.elements.method.value = 'card'
  }
  if (deliveryLocation.value === 'pickup') deliveryAddress.setCustomValidity('')
  showFeedback('')
  updatePaymentControls()
}

deliveryAddress.oninput = () => deliveryAddress.setCustomValidity('')

payment.onsubmit = event => {
  event.preventDefault()
  if (processing || !total) return

  if (!deliveryAddress.disabled && !deliveryAddress.value.trim()) {
    deliveryAddress.setCustomValidity('Enter a delivery address.')
    deliveryAddress.reportValidity()
    return
  }

  if (payment.elements.method.value === 'card') {
    refreshCheckout()
    if (!total) return
    showFeedback('')
    cardReviewTotal.textContent = formatGiftPrice(total)
    cardDetails.reset()
    cardReview.showModal()
    return
  }
  finishOrder(false)
}

function setCardFieldFormat(field, formatted) {
  if (formatted === field.value) return

  const cursor = field.selectionStart
  const wasAtEnd = cursor === field.value.length
  const digitsBeforeCursor = field.value.slice(0, cursor).replace(/\D/g, '').length
  const digit = [...formatted.matchAll(/\d/g)][digitsBeforeCursor - 1]
  field.value = formatted
  const nextCursor = wasAtEnd ? formatted.length : digit ? digit.index + 1 : 0
  field.setSelectionRange(nextCursor, nextCursor)
}

cardNumber.oninput = () => {
  const digits = cardNumber.value.replace(/\D/g, '').slice(0, 19)
  setCardFieldFormat(cardNumber, digits.match(/\d{1,4}/g)?.join(' ') || '')
}
cardExpiry.oninput = event => {
  const digits = cardExpiry.value.replace(/\D/g, '').slice(0, 4)
  const deleting = event.inputType?.startsWith('delete')
  const separator = digits.length > 2 || (digits.length === 2 && !deleting) ? '/' : ''
  setCardFieldFormat(cardExpiry, digits.slice(0, 2) + separator + digits.slice(2))
}

document.querySelector('#card-review-back').onclick = () => cardReview.close()
cardReview.addEventListener('close', () => cardDetails.reset())
cardDetails.onsubmit = event => {
  event.preventDefault()
  if (!cardReview.open || processing) return
  cardDetails.reset()
  cardReview.close()
  finishOrder(true)
}
window.addEventListener('pagehide', () => {
  cardDetails.reset()
  if (cardReview.open) cardReview.close()
})

async function finishOrder(card) {
  if (processing || !total) return
  const firstName = payment.elements.firstName.value.trim()
  const lastName = payment.elements.lastName.value.trim()
  const location = deliveryLocation.selectedOptions[0].text
  const address = deliveryAddress.disabled ? '' : deliveryAddress.value.trim()
  processing = true
  updatePaymentControls()
  showFeedback(card ? 'Confirming demo payment…' : 'Saving your demo order…')

  try {
    if (card) await new Promise(resolve => setTimeout(resolve, 750))

    const currentBag = localStorage.getItem('arte.bag')
    if (currentBag !== snapshot) {
      shoppingBag.refresh()
      review()
      showFeedback('Your shopping bag changed. Review the updated total before continuing.', 'error')
      return
    }

    const id = Date.now()
    const reference = 'AR-' + id.toString(36).toUpperCase()
    const method = card ? 'Card payment (demo)' : 'Pay at pickup'
    const order = { id, text: reference + ' · ' + items.join(', ') + ' · ' + formatGiftPrice(total) + ' · ' + method }
    const previousOrders = localStorage.getItem('arte.orders')
    localStorage.setItem('arte.orders', JSON.stringify([order, ...readOrders()]))
    try {
      localStorage.removeItem('arte.bag')
    } catch (error) {
      if (previousOrders === null) localStorage.removeItem('arte.orders')
      else localStorage.setItem('arte.orders', previousOrders)
      throw error
    }

    formPanel.hidden = true
    confirmation.hidden = false
    document.querySelector('#order-reference').textContent = reference
    document.querySelector('#confirmation-delivery').textContent =
      firstName + ' ' + lastName + ' · ' + location + (address ? '\n' + address : '')
    document.querySelector('#confirmation-payment').textContent = card
      ? 'Demo card payment confirmed for ' + formatGiftPrice(total) + '. Amount charged: €0 · 0 TL.'
      : 'Amount due at pickup: ' + formatGiftPrice(total) + '.'
    showFeedback('')
    payment.reset()
    shoppingBag.refresh()
    review()
    document.querySelector('#confirmation-heading').focus()
    renderOrders()
  } catch {
    showFeedback('Unable to complete checkout in this browser. Check your shopping bag before trying again.', 'error')
  } finally {
    processing = false
    updatePaymentControls()
  }
}

function refreshCheckout() {
  if (processing || cardReview.open) return
  try {
    const state = shoppingBag.read()
    if (confirmation.hidden || state.total) {
      confirmation.hidden = true
      formPanel.hidden = false
      review(state)
      showFeedback('')
    }
  } catch {
    total = 0
    updatePaymentControls()
    showFeedback('Your shopping bag is unavailable in this browser.', 'error')
  }
}

window.addEventListener('shopping-bag-change', refreshCheckout)
window.addEventListener('pageshow', refreshCheckout)
refreshCheckout()
