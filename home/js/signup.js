/* Sign up page. The site has no server, so the account is only saved in this browser.
   arteAccount comes from js/main.js. The password is checked but never saved. */
(function () {
  var form = document.getElementById("join-form");
  var password = document.getElementById("password");
  var confirm = document.getElementById("confirm");
  var strength = document.getElementById("strength");

  /* The two passwords must be the same */
  function checkMatch() {
    confirm.setCustomValidity(confirm.value === password.value ? "" : "no match");
  }
  confirm.addEventListener("input", checkMatch);

  /* Password strength, shown with Bootstrap's progress bar */
  password.addEventListener("input", function () {
    checkMatch();
    var value = password.value;
    var points = (value.length >= 8) + /[^A-Za-z]/.test(value) + (value.length >= 12 && /[a-z]/.test(value) && /[A-Z]/.test(value));
    var percent = value ? [10, 33, 66, 100][points] : 0;
    strength.style.width = percent + "%";
    strength.setAttribute("aria-valuenow", percent);
    strength.className = "progress-bar " + ["bg-danger", "bg-danger", "bg-primary", "bg-success"][points];
  });

  document.getElementById("show-password").addEventListener("click", function (event) {
    var hidden = password.type === "password";
    password.type = confirm.type = hidden ? "text" : "password";
    event.target.textContent = hidden ? "Hide" : "Show";
    event.target.setAttribute("aria-pressed", hidden);
  });

  function enter(user, message) {
    arteAccount.set(user);
    document.getElementById("welcome-text").textContent = message;
    new bootstrap.Toast(document.getElementById("welcome")).show();
    setTimeout(function () { location.href = "index.html"; }, 1800);
  }

  /* This part is Bootstrap's own validation script, plus what happens when the form is right:
     https://getbootstrap.com/docs/5.0/forms/validation/#custom-styles */
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    event.stopPropagation();
    checkMatch();
    form.classList.add("was-validated");
    if (!form.checkValidity()) {
      form.querySelector(":invalid").focus();
      form.querySelectorAll("input").forEach(function (input) {
        input.classList.remove("shake");
        void input.offsetWidth; /* lets the shake play again */
        input.classList.toggle("shake", !input.validity.valid);
      });
      return;
    }
    var submit = form.querySelector("[type=submit]");
    submit.disabled = true;
    submit.classList.add("is-done");
    submit.textContent = "Account created";
    var name = form.elements.name.value.trim();
    enter({ name: name, email: form.elements.email.value.trim(), news: form.elements.news.checked, joined: new Date().toISOString() },
      "Welcome, " + name.split(" ")[0] + "! Taking you to the museum.");
  });

  document.getElementById("guest").addEventListener("click", function () {
    enter({ guest: true }, "Welcome! You're looking around as a guest.");
  });

  /* Someone who is already signed in sees that instead */
  var user = arteAccount.get();
  if (user) {
    document.getElementById("signed-in").hidden = false;
    document.getElementById("guest-part").hidden = true;
    document.getElementById("signed-in-text").textContent = user.guest
      ? "You're looking around as a guest. Make an account below any time to book tickets."
      : "You're signed in as " + user.name + " (" + user.email + ").";
    document.getElementById("sign-out").textContent = user.guest ? "Leave guest mode" : "Sign out";
    form.hidden = !user.guest;
  }
  document.getElementById("sign-out").addEventListener("click", function () {
    arteAccount.clear();
    location.reload();
  });
})();
