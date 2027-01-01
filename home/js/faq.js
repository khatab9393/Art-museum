/* FAQ page. Bootstrap's accordion opens and closes the answers.
   Bootstrap has no search or topic filter, so this file does those. */
(function () {
  var search = document.getElementById("search");
  var questions = document.querySelectorAll(".accordion-item");
  var groups = document.querySelectorAll(".faq-group");
  var chips = document.querySelectorAll(".chip");
  var count = document.getElementById("faq-count");
  var empty = document.getElementById("faq-empty");
  var topic = "all";

  /* Mark the searched words in a question */
  function highlight(question, words) {
    var label = question.querySelector(".faq-q");
    var text = label.textContent;
    var at = words ? text.toLowerCase().indexOf(words) : -1;
    label.textContent = text;
    if (at === -1) return;
    var mark = document.createElement("mark");
    var found = label.firstChild.splitText(at);
    found.splitText(words.length);
    found.replaceWith(mark);
    mark.append(found);
  }

  /* Show the questions that fit the search and the chosen topic */
  function update() {
    var words = search.value.trim().toLowerCase();
    var shown = 0, matches = { all: 0 };
    questions.forEach(function (question) {
      var fits = question.textContent.toLowerCase().includes(words);
      var its = question.dataset.topic;
      if (fits) { matches.all++; matches[its] = (matches[its] || 0) + 1; }
      question.hidden = !fits || (topic !== "all" && topic !== its);
      if (!question.hidden) shown++;
      highlight(question, words);
    });
    groups.forEach(function (group) { group.hidden = !group.querySelector(".accordion-item:not([hidden])"); });
    chips.forEach(function (chip) {
      var on = chip.dataset.topic === topic;
      chip.classList.toggle("active", on);
      chip.setAttribute("aria-pressed", on);
      chip.querySelector(".badge").textContent = matches[chip.dataset.topic] || 0;
    });
    count.textContent = shown + (shown === 1 ? " question" : " questions");
    empty.hidden = shown > 0;
    document.getElementById("faq-empty-text").textContent = 'No questions match "' + search.value.trim() + '". Try another word, or show all questions.';
  }

  search.addEventListener("input", update);
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () { topic = chip.dataset.topic; update(); });
  });
  document.getElementById("faq-reset").addEventListener("click", function () {
    search.value = "";
    topic = "all";
    update();
    search.focus();
  });
  update();

  /* A link such as faq.html#q-photos opens that question */
  var linked = location.hash && document.getElementById(location.hash.slice(1) + "-answer");
  if (linked) new bootstrap.Collapse(linked);
})();
