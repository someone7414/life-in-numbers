/* Language switch shared by every page */
(function () {
  const root = document.documentElement;
  function set(l) {
    root.dataset.lang = l;
    root.lang = l === 'zh' ? 'zh-Hant' : 'en';
    localStorage.setItem('sf-lang', l);
    document.querySelectorAll('[data-set-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.setLang === l));
    document.dispatchEvent(new CustomEvent('sf-lang', { detail: l }));
  }
  document.querySelectorAll('[data-set-lang]').forEach((b) => b.addEventListener('click', () => set(b.dataset.setLang)));
  set(root.dataset.lang || 'en');
})();
