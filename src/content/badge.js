// Creates/updates the badge over the thumbnail container.
// ratio < threshold => removes the badge if present, without injecting one.

var YTVV = (typeof YTVV !== 'undefined') ? YTVV : {};

// Decimal separator follows the YouTube UI language, which sets <html lang> ("pt-BR", "en", ...):
// comma in Portuguese ("3,2x"), dot in every other language ("3.2x").
YTVV.formatRatio = function (ratio) {
  // Compares the value already rounded to 1 decimal: 9.97 becomes "10x", not "10,0x".
  if (Math.round(ratio * 10) / 10 >= 10) return Math.round(ratio) + 'x';
  var text = ratio.toFixed(1);
  var lang = (document.documentElement && document.documentElement.lang) || '';
  return (/^pt\b/i.test(lang) ? text.replace('.', ',') : text) + 'x';
};

YTVV.intensityClass = function (ratio) {
  if (ratio >= 5) return 'ytvv-badge--high';
  if (ratio >= 2) return 'ytvv-badge--mid';
  return 'ytvv-badge--low';
};

YTVV.applyBadge = function (thumbnailContainer, ratio) {
  if (!thumbnailContainer) return;

  var existing = thumbnailContainer.querySelector(':scope > .' + YTVV.CONSTANTS.BADGE_CLASS);

  if (ratio < YTVV.CONSTANTS.RATIO_THRESHOLD) {
    if (existing) existing.remove();
    return;
  }

  var text = '🔥 ' + YTVV.formatRatio(ratio);
  var cls = YTVV.CONSTANTS.BADGE_CLASS + ' ' + YTVV.intensityClass(ratio);

  if (existing) {
    existing.textContent = text;
    existing.className = cls;
    return;
  }

  // The badge is position:absolute, so it needs a positioned ancestor. badge.css sets position:relative
  // on the known anchors, but if YouTube wins on specificity or the chosen anchor doesn't match those
  // selectors, we make sure here (idempotently) that the container anchors the badge.
  if (getComputedStyle(thumbnailContainer).position === 'static') {
    thumbnailContainer.style.position = 'relative';
  }

  var badge = document.createElement('div');
  badge.className = cls;
  badge.textContent = text;
  thumbnailContainer.appendChild(badge);
};
