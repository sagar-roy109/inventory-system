/* Only used by the one-time installer page. The admin screens are React (resources/js). */
(function () {
  'use strict';

  var dbType = document.querySelector('[data-db-type]');
  if (dbType) {
    var mysqlFields = document.querySelector('[data-mysql]');
    var sync = function () { mysqlFields.hidden = dbType.value !== 'mysql'; };
    dbType.addEventListener('change', sync);
    sync();
  }

  var tz = document.querySelector('[data-guess-tz]');
  if (tz && !tz.getAttribute('data-chosen')) {
    try {
      var guess = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (guess && tz.querySelector('option[value="' + guess + '"]')) tz.value = guess;
    } catch (e) { /* keep default */ }
  }
})();
