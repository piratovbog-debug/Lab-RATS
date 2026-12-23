(function () {
  'use strict';

  var list = document.getElementById('wr-device-list');
  var empty = document.getElementById('wr-detail-empty');
  var detail = document.getElementById('wr-detail');
  if (!list || !detail) return;

  var search = document.getElementById('wr-search');
  var cards = Array.prototype.slice.call(list.querySelectorAll('.wr-device'));
  var tabButtons = Array.prototype.slice.call(detail.querySelectorAll('.wr-tab'));
  var panels = Array.prototype.slice.call(detail.querySelectorAll('.wr-panel'));
  var lastCount = cards.length;

  function setText(root, sel, value) {
    var el = root.querySelector(sel);
    if (!el) return;
    el.textContent = value || '—';
  }

  function statusClass(d) {
    var age = d.status;
    if (age === 'online') return 'wr-status wr-online';
    if (age === 'idle') return 'wr-status wr-idle';
    return 'wr-status wr-offline';
  }

  function bindDevice(card) {
    card.addEventListener('click', function () {
      cards.forEach(function (c) { c.classList.remove('wr-selected'); });
      card.classList.add('wr-selected');

      var d = card.dataset;
      if (empty) empty.style.display = 'none';
      detail.style.display = 'block';

      setText(detail, '#wr-d-name', d.name);
      setText(detail, '#wr-d-model', d.model);
      setText(detail, '#wr-d-os', d.os);
      setText(detail, '.wr-h-id', d.id);
      setText(detail, '.wr-h-model', d.model);
      setText(detail, '.wr-h-os', d.os);
      setText(detail, '#wr-d-id', d.id);
      setText(detail, '#wr-d-alias', d.alias || d.name);
      setText(detail, '#wr-d-brand', d.brand);
      setText(detail, '#wr-d-battery', d.battery);
      setText(detail, '#wr-d-endpoint', d.endpoint);
      setText(detail, '#wr-d-seen', d.seen);
      setText(detail, '#wr-d-profile', d.stealth === '1' ? 'STEALTH' : 'NORMAL');
      setText(detail, '#wr-d-desktop', d.desktop === '1' ? 'YES' : 'NO');

      var st = detail.querySelector('#wr-d-status');
      if (st) {
        st.className = 'wr-cell-v ' + statusClass(d);
        st.textContent = d.status.toUpperCase();
      }

      // Proxy tabs are rebuilt per-device; non-proxy tabs stay as-is.
      var proxyTabs = Array.prototype.slice.call(detail.querySelectorAll('.wr-tab[data-proxy]'));
      proxyTabs.forEach(function (tab) {
        var base = tab.getAttribute('data-proxy');
        var sep = base.indexOf('?') === -1 ? '?' : '&';
        tab.setAttribute('data-href', base + sep + 'deviceId=' + encodeURIComponent(d.id));
      });

      var launch = detail.querySelector('#wr-launch-current');
      if (launch) {
        launch.setAttribute('href', '/proxy/?deviceId=' + encodeURIComponent(d.id));
      }
      detail.querySelectorAll('.wr-proxy-frame').forEach(function (frame) { frame.removeAttribute('src'); });

      // Reset to the Information tab on every new selection.
      var infoTab = detail.querySelector('.wr-tab[data-tab="info"]');
      if (infoTab) infoTab.click();
    });
  }

  cards.forEach(bindDevice);

  // Search filter
  if (search) {
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      cards.forEach(function (card) {
        var hay = (card.dataset.name + ' ' + card.dataset.id + ' ' + card.dataset.model + ' ' + card.dataset.os).toLowerCase();
        card.style.display = (!q || hay.indexOf(q) !== -1) ? '' : 'none';
      });
      var visible = cards.filter(function (c) { return c.style.display !== 'none'; }).length;
      var counter = document.getElementById('wr-side-count');
      if (counter) counter.textContent = visible + ' / ' + cards.length + ' SHOWN';
    });
  }

  // Tabs
  tabButtons.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.getAttribute('data-tab');
      tabButtons.forEach(function (t) { t.classList.remove('wr-active'); });
      panels.forEach(function (p) { p.classList.remove('wr-active'); });
      tab.classList.add('wr-active');

      var panel = detail.querySelector('.wr-panel[data-panel="' + target + '"]');
      if (panel) panel.classList.add('wr-active');

      if (proxyTab) {
        var href = tab.getAttribute('data-href');
        var area = panel && panel.querySelector('.wr-tab-output');
        if (area && href) {
          area.innerHTML = '<iframe class="wr-proxy-frame" src="' + href + '" style="width:100%;height:520px;border:1px solid #24242f;border-radius:10px;background:#0a0a0f"></iframe>';
        }
      }
    });
  });

  // In-proxy module pages. Opens the selected device's proxy route in the embedded frame.
  detail.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-open-proxy]');
    if (!btn) return;
    var base = btn.getAttribute('data-open-proxy');
    var selected = detail.querySelector('.wr-selected') || list.querySelector('.wr-device.wr-selected');
    if (!selected) return;
    var id = selected.dataset.id;
    var sep = base.indexOf('?') === -1 ? '?' : '&';
    var url = base + sep + 'deviceId=' + encodeURIComponent(id);
    var area = btn.closest('.wr-tab-note') && btn.closest('.wr-tab-note').querySelector('.wr-tab-output');
    if (area) {
      area.innerHTML = '<iframe class="wr-proxy-frame" src="' + url + '" style="width:100%;height:520px;border:1px solid #24242f;border-radius:10px;background:#0a0a0f"></iframe>';
    }
  });

  // Device counter pulse when device count changes between reloads.
  try {
    var saved = sessionStorage.getItem('wr_last_count');
    var counterEl = document.getElementById('wr-device-counter');
    if (saved !== null && String(lastCount) !== saved && counterEl) {
      counterEl.classList.add('wr-bump');
      setTimeout(function () { counterEl.classList.remove('wr-bump'); }, 900);
    }
    sessionStorage.setItem('wr_last_count', String(lastCount));
  } catch (e) {}

  window.wrToast = function (message, kind) {
    var toast = document.getElementById('wr-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('wr-err', 'wr-ok');
    if (kind === 'error') toast.classList.add('wr-err');
    if (kind === 'ok') toast.classList.add('wr-ok');
    toast.classList.add('wr-show');
    clearTimeout(toast._wrTimer);
    toast._wrTimer = setTimeout(function () { toast.classList.remove('wr-show'); }, 3600);
  };
})();
