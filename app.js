/* Add the shared Spotify playlist URL and a secure HTTPS form endpoint here. */
window.INVITE_CONFIG = window.INVITE_CONFIG || {
  playlistUrl: "",
  submitEndpoint: ""
};

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add("in-view"));
}

const playlistLink = document.querySelector("#playlistLink");
if (window.INVITE_CONFIG.playlistUrl) {
  playlistLink.href = window.INVITE_CONFIG.playlistUrl;
  playlistLink.textContent = "Add a song on Spotify";
  playlistLink.target = "_blank";
  playlistLink.rel = "noreferrer";
  playlistLink.classList.remove("is-pending");
} else {
  playlistLink.setAttribute("aria-disabled", "true");
  playlistLink.classList.add("is-pending");
}

const endpoint = window.INVITE_CONFIG.submitEndpoint;
if (endpoint && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)) {
  const frame = document.createElement("iframe");
  frame.title = "Birthday RSVP";
  frame.src = endpoint;
  frame.style.cssText = "width:100%;height:720px;border:0";
  document.querySelector("#rsvp-panel").replaceChildren(frame);
}