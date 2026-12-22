# Arté

Arté is a website for an art museum, built as a group project for our frontend course at Near East University. It is made with plain HTML, CSS and JavaScript, with no framework, no build step and no backend.

Visitors can look through the museum's collection, read about its artists and history, plan a visit and book tickets for exhibitions. The artworks shown are free-to-use public-domain images.

## Pages

The site has 20 pages in 5 groups:

1. Start here: Home, Sign up, About us, FAQ
2. Visit: Contact, Exhibitions, Gift shop, Opening hours and prices
3. Artists and history: Artists, Biography, History, Meet our team
4. Collection: Art, Paintings, Statues, Gallery
5. Special collections: Herbarium, Cars, Castles, Museum rules

## Running it

Open `home/index.html` in a browser. Every page, the shared stylesheet (`home/css/style.css`) and the scripts (`home/js/`) are in the `home` folder.

## The Collection pages

Gallery, Art, Paintings and Statues are full-screen walls you can drag in any direction. They were built from Batuhan's gallery. Each work opens in `artwork.html` with its story, details and close-ups.

- Gallery shows everything.
- Paintings has the paintings, Statues has the statues and carved figures, and Art has the rest: prints, drawings, screens, armour and ceramics.

On these four pages the shared header and footer are hidden so they don't cover the pictures. Move the mouse to the top or bottom edge to see them, or use the Menu button in the bar.

- `home/js/gallery-data.js`: texts and details. `room` says which page a work is on.
- `home/js/gallery.js`: the draggable wall, used by all four pages.
- `home/js/artwork.js`: the page of one artwork.
- `home/css/gallery.css`: styles for these pages only.
- `home/images/art`: pictures, one folder per artwork.

## The Home page

- `home/js/home.js`: the pictures that circle in the hero and the Plan your visit squares. To change a circling picture, swap its number for another id from `gallery-data.js`.
- `home/css/home.css`: styles for Home only.
- The museum name shows each time Home opens. It is the `opening` part at the top of `index.html`.

## Credits

- Gallery pictures and catalogue details: [The Met Open Access](https://www.metmuseum.org/hubs/open-access), CC0. The stories were written for this project.
- The gallery's design was inspired by [197historiasilustradas.com](https://www.197historiasilustradas.com/).
- This project has no link to The Metropolitan Museum of Art.
