(function () {
  var r = document.documentElement, t;
  try { t = localStorage.getItem('xaura-theme') } catch (e) {}
  if (t === 'dark') r.classList.add('dark');
  addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-theme]')) return;
    var d = r.classList.toggle('dark'); try { localStorage.setItem('xaura-theme', d ? 'dark' : 'light') } catch (e) {}
  });
})();
