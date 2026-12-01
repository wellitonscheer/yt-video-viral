// Stub of the `chrome` object, to run content.js outside an extension context.
// content.js only uses chrome.runtime.sendMessage (and chrome.runtime.id to detect an orphaned context); we answer with canned subs from
// window.__YTVV_STUB_SUBS (looked up by substring of channelHref, because under file:// the href resolves to
// "file:///@handle"). Includes a no-op storage.local for robustness.
(function () {
  function lookupSubs(channelHref) {
    var table = window.__YTVV_STUB_SUBS || {};
    var href = channelHref || '';
    for (var key in table) {
      if (key === '__default') continue;
      if (href.indexOf(key) !== -1) return table[key];
    }
    return ('__default' in table) ? table.__default : null;
  }

  window.__YTVV_SENT = []; // messages sent by content.js, in order (for the e2e asserts)

  window.chrome = {
    runtime: {
      id: 'ytvv-stub',
      lastError: null,
      sendMessage: function (msg, cb) {
        window.__YTVV_SENT.push(msg);
        var subs = lookupSubs(msg && msg.channelHref);
        // reply asynchronously, like the real IPC
        Promise.resolve().then(function () { cb({ ok: true, subs: subs }); });
      }
    },
    storage: {
      local: {
        _d: {},
        get: function (k, cb) { var o = {}; o[k] = this._d[k]; if (cb) cb(o); return Promise.resolve(o); },
        set: function (o, cb) { Object.assign(this._d, o); if (cb) cb(); return Promise.resolve(); },
        remove: function (k, cb) { delete this._d[k]; if (cb) cb(); return Promise.resolve(); }
      }
    }
  };
})();
