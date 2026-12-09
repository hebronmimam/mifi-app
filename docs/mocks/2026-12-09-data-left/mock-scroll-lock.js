/* Mock scroll lock: scrolling inside a mock never scrolls the page (owner's standing rule, 2026-11-18).
   Every mock loads this: <script src="mv-real/mock-scroll-lock.js"></script>.
   Inside a mock area (a .stage, an MV panel, or anything marked data-mock-area) the wheel scrolls
   whatever inside it can still scroll that way; when nothing can, the wheel stops there instead of
   moving the page. Outside a mock area the page scrolls as normal. Hand-kept, not generated. */
(function () {
  'use strict';
  var AREA = '.stage, .ve-bx-panel, .ve-o, [data-mock-area]';
  var st = document.createElement('style');
  st.textContent = '.stage, .stage *, .ve-bx-panel, .ve-bx-panel *, [data-mock-area], [data-mock-area] *{overscroll-behavior:contain}';
  (document.head || document.documentElement).appendChild(st);
  function canScroll(el, dx, dy) {
    var cs = getComputedStyle(el);
    if (dy) {
      var oy = cs.overflowY;
      if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight + 1) {
        if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      }
    }
    if (dx) {
      var ox = cs.overflowX;
      if ((ox === 'auto' || ox === 'scroll' || ox === 'overlay') && el.scrollWidth > el.clientWidth + 1) {
        if (dx < 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1) return true;
      }
    }
    return false;
  }
  function outermostArea(t) {
    var a = null, n = t && t.closest ? t.closest(AREA) : null;
    while (n) { a = n; n = n.parentElement ? n.parentElement.closest(AREA) : null; }
    return a;
  }
  document.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return; /* pinch zoom stays the browser's */
    var area = outermostArea(e.target); if (!area) return;
    var dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX, dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
    for (var el = e.target; el && el.nodeType === 1; el = el.parentElement) {
      if (canScroll(el, dx, dy)) return;
      if (el === area) break;
    }
    e.preventDefault();
  }, { passive: false });
})();
