/* Artwork page: shows the work in the address, for example artwork.html?id=436535 */
function escapeText(text) {
  return String(text).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; });
}
var place = ARTWORKS.findIndex(function (w) { return String(w.id) === new URLSearchParams(location.search).get("id"); });
var ROOMS = { paintings: "Paintings", statues: "Statues", art: "Art" };
var box = document.getElementById("artwork");

/* ---------- Same card for every row of works ---------- */
function showMore(works) {
  document.getElementById("more-row").innerHTML = works.map(function (w) {
    return '<li><a class="card" href="artwork.html?id=' + w.id + '"><img src="images/art/' + w.id + '/thumb.webp" alt="" width="360" height="360" loading="lazy"><strong>' + escapeText(w.short) + "</strong><span>" + escapeText(w.artist) + "</span></a></li>";
  }).join("");
}

if (place === -1) {
  /* ---------- Wrong or missing address ---------- */
  box.innerHTML = '<h1>We can\'t find that artwork</h1><p class="artwork-by">It may have been moved. Every work is in the gallery.</p><a class="btn" href="gallery.html">Open the gallery</a>';
  showMore(ARTWORKS.slice(0, 10));
} else {
  var work = ARTWORKS[place];
  /* Previous, Next and "More to see" stay in the same room */
  var room = ARTWORKS.filter(function (w) { return w.room === work.room; });
  var here = room.indexOf(work);
  var before = room[(here + room.length - 1) % room.length], after = room[(here + 1) % room.length];
  var roomLink = '<a href="' + work.room + '.html">' + ROOMS[work.room] + "</a>";
  var folder = "images/art/" + work.id + "/";
  document.title = work.title + " | Arté";

  /* ---------- Facts, close-ups and the page itself ---------- */
  var facts = [["Date", work.date], ["Material", work.medium], ["Size", work.size], ["Collection", "The Met, New York"]]
    .filter(function (f) { return f[1]; })
    .map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + escapeText(f[1]) + "</dd></div>"; }).join("");
  var closeUps = "";
  for (var i = 2; i <= work.pictures; i++) closeUps += '<img src="' + folder + i + '.webp" alt="Close-up ' + (i - 1) + " of " + escapeText(work.title) + '" loading="lazy">';

  box.innerHTML =
    '<p class="breadcrumb"><a href="index.html">Home</a> / ' + roomLink + " / " + escapeText(work.short) + "</p>" +
    '<div class="artwork-top">' +
      '<figure class="artwork-main"><img src="' + folder + '1.webp" width="' + work.width + '" height="' + work.height + '" alt="' + escapeText(work.title) + '" style="view-transition-name:artwork"></figure>' +
      '<div class="artwork-text"><h1>' + escapeText(work.title) + '</h1><p class="artwork-by">' + escapeText(work.artist) + "</p>" +
        work.story.map(function (p) { return "<p>" + escapeText(p) + "</p>"; }).join("") +
        '<dl class="facts">' + facts + "</dl>" +
        '<p class="artwork-credit">' + (work.credit ? escapeText(work.credit) + ". Number " + escapeText(work.number) + ". " : "") + 'Picture: The Met Open Access, CC0.</p>' +
      "</div>" +
    "</div>" +
    (closeUps ? '<h2>Look closer</h2><div class="close-ups">' + closeUps + "</div>" : "") +
    '<nav class="artwork-steps" aria-label="Other artworks"><a class="btn btn-quiet" href="artwork.html?id=' + before.id + '">Previous</a><a class="btn btn-quiet" href="artwork.html?id=' + after.id + '">Next</a></nav>';

  showMore(room.slice(here + 1).concat(room.slice(0, here)).slice(0, 12));
}
