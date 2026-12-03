/* Staff Segmentation prototype behaviour.
   Row selection: ticking rows in a table shows the docked bulk-action bar with a live count;
   "Select all" ticks every row; "Clear" unticks them and hides the bar. */
(function () {
  function init() {
    if (document.querySelector('[data-view]')) return;   // js/views.js owns selection on data-driven pages
    var bar = document.querySelector('.bulk-bar:not(.ds-static)');
    var table = document.querySelector('.card--table .table');
    if (!bar || !table) return;
    var all = table.querySelector('thead .cb');
    var rows = function () { return Array.prototype.slice.call(table.querySelectorAll('tbody .cb:not(:disabled)')); };

    function sync() {
      var boxes = rows(), n = 0;
      boxes.forEach(function (cb) {
        if (cb.checked) n++;
        var tr = cb.closest('tr');
        if (tr) tr.classList.toggle('table__row--selected', cb.checked);
      });
      bar.querySelectorAll('[data-bulk-count]').forEach(function (el) { el.textContent = n; });
      bar.hidden = n === 0;
      if (all) {
        all.checked = n > 0 && n === boxes.length;
        all.indeterminate = n > 0 && n < boxes.length;
      }
    }

    table.addEventListener('change', function (e) {
      if (!e.target.classList.contains('cb')) return;
      if (e.target === all) rows().forEach(function (cb) { cb.checked = all.checked; });
      sync();
    });
    var clear = bar.querySelector('[data-bulk-clear]');
    if (clear) clear.addEventListener('click', function (e) {
      e.preventDefault();
      rows().forEach(function (cb) { cb.checked = false; });
      sync();
    });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
