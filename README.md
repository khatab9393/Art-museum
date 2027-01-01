# Arté

Arté is a website for a made-up art museum. We are building it as a group project for our frontend course at Near East University, using HTML, CSS, JavaScript and [Bootstrap 5.0.2](https://getbootstrap.com/docs/5.0/). Bootstrap is already in the repo, so there is nothing to install.

You can look through 104 real artworks, read the story behind each one and plan a visit. All the artworks are in the public domain.

## Open the site

Download the repo and open `home/index.html` in a browser. Stay online, because the font and the scrolling library load from the internet.

## Pages

The site has 20 pages in five "rooms" of four. Twelve are done. The other links are already in the menu, but they won't open until someone adds the page.

| Room | Done | Still to do |
| --- | --- | --- |
| Start here | Home, Sign up, About us, FAQ | |
| Visit | Contact, Exhibitions, Gift shop, Opening hours & prices | |
| Artists & history | | Artists, Portraits & biographies, History, Meet our team |
| Collection | Art, Paintings, Statues, Gallery | |
| Special collections | | Botanical art, Cars, Castles & museums, Museum rules |

There is also `artwork.html`, which shows one artwork at a time, and `shopping-bag.html` for the gift shop. You get to an artwork by clicking its picture.

## The Collection (Batuhan's part)

Batuhan built this first as a separate app called 100 Masterpieces. He picked 100 works from The Metropolitan Museum of Art, wrote a story for each and made a wall of pictures that you can drag forever in any direction. We rebuilt it as normal pages so it runs without a build step and looks like the rest of Arté.

Paintings, Statues and Art each have their own wall, and Gallery has everything together. Art is where prints, drawings, folding screens, armour and ceramics go. We added four pieces from ancient Cyprus to the statues, which is why the total is 104.

Drag with the mouse or a finger, scroll, or use the arrow keys. The bar at the bottom switches walls and has the search. The normal header and footer are hidden here because they covered the pictures. Move the mouse to the top or bottom edge of the screen and they slide in.

Clicking a picture opens its story, its details and, for most works, some close-ups. Previous and Next stay on the same wall.

## Home

The museum's name fills the screen for a moment each time Home opens. After that, pictures circle around the headline. You can spin them, or click one to open it.

Further down, three rows of works slide in from the sides, one row for each wall. The four squares under "Plan your visit" show their name first and then a painting.

## About us

About us uses the same motion as Home and the menu. Strips of pictures move beside the title. As you scroll, the text lights up word by word, the rows slide in from the sides and three tall columns close like the rooms in the menu.

## FAQ and Sign up

These two pages have the same look and motion as About us.

On FAQ, a row of portraits passes under the search, and each topic slides in with its questions. You can search, or pick a topic. A link such as `faq.html#q-photos` opens that question.

On Sign up, the form hangs in a gold frame beside moving pictures. There is no server, so an account is only saved in the visitor's own browser. The password is checked but never saved.

## Bootstrap

Bootstrap does the layout and the working parts. Our own CSS is loaded after it and gives everything the museum look, and our JavaScript adds the motion. A comment in the page names each Bootstrap part and links to its docs.

| Page | Bootstrap parts |
| --- | --- |
| Home | Navbar, Grid, Cards |
| About us | Navbar, Grid |
| FAQ | Navbar, Input group, Pills, Badges, Grid, Accordion, Alert |
| Sign up | Navbar, Floating labels, Validation, Progress, Checks, Alert, Toast |

These four pages use `vendor/bootstrap/bootstrap-arte.min.css`, which is Bootstrap 5.0.2 with the museum colours from `scss/arte.scss`. The Visit pages use the normal version.

## The menu

The menu is the same on every page. Each room is a tall column with artworks moving through it, and the columns slide in from the top and bottom when it opens. On a phone they become rows. Press Escape or Close to leave.

## Files

Everything is in the `home` folder.

| File | What it does |
| --- | --- |
| `css/style.css` | Colours, fonts, header, menu, footer and buttons for every page |
| `css/home.css` | Home. The frames and squares are used on About us, FAQ and Sign up too |
| `css/about.css` | About us. The rising titles and moving strips are used on FAQ and Sign up too |
| `css/faq.css` | FAQ only, with the look of the accordion |
| `css/signup.css` | Sign up only, with the look of the form |
| `css/visit.css`, `css/shop.css` | The Visit pages |
| `css/gallery.css` | The four walls and the artwork page |
| `js/main.js` | The menu and the visitor's account, on every page |
| `js/faq.js` | The FAQ search and topics |
| `js/signup.js` | Checks the sign up form and saves the account |
| `vendor/bootstrap` | Bootstrap's CSS and JavaScript |
| `scss/arte.scss` | The museum colours for Bootstrap |
| `js/motion.js` | Smooth scrolling and the headline animation on Home |
| `js/home.js` | Circling pictures, sliding rows and squares, for Home, About us and FAQ |
| `js/about.js` | The moving strips on About us, FAQ and Sign up, and the drifting pictures on About us |
| `js/gallery.js` | The draggable wall and its search |
| `js/artwork.js` | Fills in the artwork page |
| `js/gallery-data.js` | Titles, artists, stories and details for all 104 works |
| `images/art` | One folder of pictures for each work |

Some things you may want to change:

- To move a work to another wall, change its `room` in `gallery-data.js`.
- To swap a picture that circles on Home, change its number in `PATHS` in `home.js`. The numbers are the ids in `gallery-data.js`. `ROUND` sets how many seconds one circle takes.
- To swap a picture in the menu, change its number in `PICTURES` in `main.js`.

## Adding your page

1. Make a new branch from `main`.
2. Copy `home/about.html` and give it the file name the menu already uses, for example `contact.html` or `cars.html`.
3. Change the title and everything inside `<main>`. Leave the header, menu and footer alone, except for `aria-current="page"`, which belongs on the link to your own page.
4. For parts such as buttons, cards and forms, copy the code from the [Bootstrap docs](https://getbootstrap.com/docs/5.0/components/accordion/) first. If you need extra styles, put them in your own file, such as `css/cars.css`. Two people editing `style.css` at once causes conflicts.
5. Only use pictures that are free to use, and put them in `home/images`.
6. Push your branch and open a pull request.

## Credits

Khatab made Home, Sign up, About us, FAQ and the menu. İrem made the Visit pages. Batuhan made the original gallery, chose its 100 works and wrote their stories.

The artwork pictures and details come from [The Met's open access collection](https://www.metmuseum.org/hubs/open-access) and are CC0. The design of the draggable wall was inspired by [197 Historias Ilustradas](https://www.197historiasilustradas.com/). [Bootstrap](https://getbootstrap.com/) is free to use under the MIT licence. Smooth scrolling and some of the animation use [GSAP](https://gsap.com/) and [Lenis](https://lenis.darkroom.engineering/).

Arté is not a real museum and has no link to The Metropolitan Museum of Art.
