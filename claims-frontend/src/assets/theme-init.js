(function () {
  var stored = null;
  try {
    stored = window.localStorage.getItem('claims.theme');
  } catch (error) {
    stored = null;
  }
  document.documentElement.dataset.theme = stored === 'light' ? 'light' : 'dark';
})();
