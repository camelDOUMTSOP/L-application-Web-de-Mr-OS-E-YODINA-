/* global window, navigator */
// Aiguillage de langue de la page racine : FR par défaut, EN si le navigateur est en anglais.
(function () {
  var lang = (navigator.language || 'fr').toLowerCase();
  var target = lang.indexOf('en') === 0 ? '/en' : '/fr';
  window.location.replace(target + (window.location.hash || ''));
})();
