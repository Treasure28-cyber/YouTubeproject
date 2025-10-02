document.getElementById("loginForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();

  if (email === "youtubegroup@dyen.com") {
    // fake login - mark as logged in
    localStorage.setItem("loggedIn", "true");

    // redirect to video feed
    window.location.href = "index.html";
  } else {
    alert("Please enter your email.");
  }
});
