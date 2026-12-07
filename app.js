/* Add the shared Spotify playlist URL and a secure HTTPS form endpoint here. */
window.INVITE_CONFIG = window.INVITE_CONFIG || {
  playlistUrl: "https://open.spotify.com/playlist/57vxywXsbQ9csNFeawMtIV?si=EkIyYkqbQDqvz-YKhiIesA&utm_source=whatsapp&pt=e637d248cbd4ed7486df01b0a7fb8f27&pi=HrAR0d5TS1Got&sci=spotify%3Acard-config%3A6Lr8HTNt8PPUNL1pQTL47H",
  submitEndpoint: "https://script.google.com/macros/s/AKfycbyNDp5DHReFiIE1g04MA_8-BjU6SrgK4e162_n7AM5AvOOLLev58MUW1IUx0tT3XJOG/exec"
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


const rsvpFrame = document.querySelector('#rsvp-panel iframe');
window.addEventListener('message', event => {
  if (!event.origin.endsWith('-script.googleusercontent.com') || event.data?.type !== 'birthday-rsvp-height') return;
  let source = event.source;
  while (source && source !== rsvpFrame.contentWindow && source !== source.parent) source = source.parent;
  if (source !== rsvpFrame.contentWindow) return;
  const height = event.data.height;
  if (Number.isInteger(height) && height > 0 && height < 4000) rsvpFrame.style.height = (height + 8) + 'px';
});
