(function () {
  var s = document.currentScript;
  var key = s && s.getAttribute("data-site");
  if (!key || navigator.webdriver) return;
  var endpoint = new URL("/api/hit", s.src).href;
  var last = "";
  function hit() {
    var path = location.pathname;
    if (path === last) return;
    last = path;
    var body = JSON.stringify({ s: key });
    if (navigator.sendBeacon && navigator.sendBeacon(endpoint, new Blob([body], { type: "text/plain" }))) return;
    fetch(endpoint, { method: "POST", body: body, keepalive: true, mode: "no-cors" }).catch(function () {});
  }
  var push = history.pushState;
  history.pushState = function () {
    push.apply(this, arguments);
    hit();
  };
  addEventListener("popstate", hit);
  hit();
})();
