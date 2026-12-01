/* Small UI adapter for the iPad and iPhone app; the web reader remains shared. */
(function () {
  'use strict';
  if (!window.PHLOEM_NATIVE) return;

  function byId(id) { return document.getElementById(id); }
  /* The native shell names the device (PhloemBridgeViewController) so the copy says
     "this iPhone" on a phone; the reader's layout never depends on it. */
  var device = /^(?:iPhone|iPad|Mac)$/.test(window.PHLOEM_DEVICE) ? window.PHLOEM_DEVICE : 'iPad';
  function text(element, value) { if (element) element.textContent = value; }
  function hide(element) {
    if (!element) return;
    element.classList.add('native-unavailable');
    element.setAttribute('aria-hidden', 'true');
  }
  function disable(element) {
    if (!element) return;
    element.disabled = true;
    element.setAttribute('aria-disabled', 'true');
  }
  function hideSection(id) {
    var control = byId(id), section = control && control.closest('section');
    if (!section) return;
    hide(section);
    section.querySelectorAll('button,input,select,textarea').forEach(disable);
  }

  var aiRegionNote = null;
  var nativeLocalDescription = null;
  function applyAiRegionPolicy(rawPolicy) {
    var root = document.documentElement;
    var policy = rawPolicy || {};
    var hasNativePolicy = Object.prototype.hasOwnProperty.call(policy, 'cloudAIAllowed') ||
      Object.prototype.hasOwnProperty.call(policy, 'storefrontKnown');
    /* Compatibility is only for older development mocks. The shipped plugin
       always supplies both fields and is independently fail-closed. */
    var countryCode = String(policy.countryCode || '').toUpperCase();
    var storefrontKnown = hasNativePolicy ? policy.storefrontKnown === true : true;
    var cloudAIAllowed = hasNativePolicy ? policy.cloudAIAllowed === true : true;
    if (countryCode === 'CHN') cloudAIAllowed = false;

    root.classList.remove('phloem-ai-region-pending', 'phloem-ai-region-restricted',
      'phloem-ai-region-unavailable');
    if (!cloudAIAllowed) {
      root.classList.add(countryCode === 'CHN' && storefrontKnown
        ? 'phloem-ai-region-restricted' : 'phloem-ai-region-unavailable');
      var activeAiTab = document.querySelector('[data-tab="aiPanel"].active, [data-tab="aiPanel"][aria-selected="true"]');
      var notesTab = document.querySelector('[data-tab="notesPanel"]');
      if (activeAiTab && notesTab) notesTab.click();
    }

    window.PHLOEM_AI_REGION = {
      countryCode: countryCode,
      storefrontKnown: storefrontKnown,
      cloudAIAllowed: cloudAIAllowed
    };
    if (nativeLocalDescription) {
      nativeLocalDescription.textContent = cloudAIAllowed
        ? 'Papers, highlights, and notes always stay available in this app’s local storage. Optional iCloud sync keeps a private copy in your iCloud account and merges it across your Apple devices. Optional AI uses a provider you choose, only after you accept its data-sharing disclosure; provider keys stay in iOS Keychain.'
        : 'Papers, highlights, and notes always stay available in this app’s local storage. Optional iCloud sync keeps a private copy in your iCloud account and merges it across your Apple devices.';
    }
    if (aiRegionNote) {
      aiRegionNote.hidden = cloudAIAllowed;
      aiRegionNote.textContent = countryCode === 'CHN' && storefrontKnown
        ? 'Online reading-assistant features are unavailable in the China mainland App Store. Local reading, Apple Pencil tools, and iCloud sync remain available.'
        : 'Online reading-assistant features are unavailable until the App Store region can be verified.';
    }
    text(document.querySelector('#reviewsPanel .reviewer-panel-head > .hint'), cloudAIAllowed
      ? 'Read imported Word comments beside the paper. Link them yourself, or use your configured AI provider to help match passages.'
      : 'Read imported Word comments beside the paper and link them to passages yourself.');
  }

  function failClosedAiRegion() {
    applyAiRegionPolicy({ countryCode: '', storefrontKnown: false, cloudAIAllowed: false });
  }

  /* Keep every shared-reader element in the DOM: its state/rendering functions
     still reference them. CSS does not allow later web renders to reveal them. */
  ['gdriveConnectBtn', 'syncSaveBtn', 'aiPassCreate',
    'syncLinkBtn', 'installBtn2'].forEach(hideSection);
  ['installNav', 'installDialog', 'launchDialog', 'cloudPassBanner',
    'githubPickBtn', 'githubDialog', 'folderPickBtn', 'pdfFolder',
    'notebookLmBtn', 'notebookPackageDialog', 'notebookLmStatus',
    'supportLine'].forEach(function (id) { hide(byId(id)); disable(byId(id)); });
  document.querySelectorAll('.notebook-listen').forEach(hide);

  var providerSelect = byId('aiProvider');
  if (providerSelect) {
    ['auto', 'compatible', 'gemini'].forEach(function (value) {
      var option = providerSelect.querySelector('option[value="' + value + '"]');
      if (option) option.remove();
    });
    if (!providerSelect.value) providerSelect.value = 'openai';
    if (typeof providerSelect.onchange === 'function') providerSelect.onchange();
  }
  var aiHeading = document.querySelector('#aiKeySave') && byId('aiKeySave').closest('section');
  if (aiHeading) {
    var intro = aiHeading.querySelector('p');
    if (intro) intro.textContent = 'Choose a cloud provider and bring your own API key. iOS asks for the key in a native secure prompt and stores it in Keychain, never in a Phloem backup. Before saving, Phloem shows exactly what reading context leaves this ' + device + ' and where it goes.';
  }
  hide(document.querySelector('label[for="aiKey"]'));
  hide(byId('aiKey'));
  disable(byId('aiKey'));

  /* A review file can still be exported/imported locally. Only the generated
     web link is unavailable: capacitor://localhost is not a public address.
     The same primary button confirms incoming review files, so hide it only
     while the outgoing file-download control is visible. */
  var shareDialog = byId('reviewShareDialog');
  if (shareDialog) shareDialog.classList.add('native-review-share');
  document.addEventListener('click', function (event) {
    if (!event.target.closest || !event.target.closest('#reviewSharePrimary')) return;
    var download = byId('reviewShareDownload');
    if (download && !download.classList.contains('hidden')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  var settings = document.querySelector('#settingsDialog .settings-body');
  text(document.querySelector('#settingsDialog .settings-lede'),
    'Your reading space on this ' + device + '.');
  if (settings) {
    var localSection = document.createElement('section');
    localSection.className = 'native-local-settings';
    var heading = document.createElement('h3');
    heading.textContent = 'Saved on this ' + device;
    nativeLocalDescription = document.createElement('p');
    nativeLocalDescription.textContent = 'Papers, highlights, and notes always stay available in this app’s local storage. ' +
      'Optional iCloud sync keeps a private copy in your iCloud account and merges it across your Apple devices. Optional AI uses a provider you choose, only after you accept its data-sharing disclosure; provider keys stay in iOS Keychain.';
    aiRegionNote = document.createElement('p');
    aiRegionNote.className = 'native-ai-region-note';
    aiRegionNote.hidden = true;
    var lookupNote = document.createElement('p');
    lookupNote.textContent = 'Define uses Wiktionary, Wikipedia and Wikimedia online when you ask for a lookup; ' +
      'reading lists search Crossref and fetch free full texts from arXiv and Europe PMC. Only the term, title or DOI ' +
      'you look up is sent to those services. Listen uses the voices on this ' + device + '.';
    localSection.append(heading, nativeLocalDescription, aiRegionNote, lookupNote);
    if (window.PHLOEM_NATIVE_BLOCKED_SETUP) {
      var blockedNote = document.createElement('p');
      blockedNote.textContent = 'That device setup or AI pass link was not imported. Add an AI key manually so it can be stored in iOS Keychain.';
      localSection.appendChild(blockedNote);
    }
    var privacySection = document.createElement('section');
    privacySection.className = 'native-privacy-settings';
    var privacyHeading = document.createElement('h3');
    privacyHeading.textContent = 'Privacy & support';
    var privacyCopy = document.createElement('p');
    privacyCopy.textContent = 'Review what stays on this ' + device + ', what leaves it when you choose an online feature, and how to remove an AI key.';
    var privacyLink = document.createElement('a');
    privacyLink.href = 'https://houfu72.com/phloem-ipad/privacy.html';
    privacyLink.target = '_blank';
    privacyLink.rel = 'noopener noreferrer';
    privacyLink.textContent = 'Privacy policy ↗';
    var supportLink = document.createElement('a');
    supportLink.href = 'https://houfu72.com/phloem-ipad/support.html';
    supportLink.target = '_blank';
    supportLink.rel = 'noopener noreferrer';
    supportLink.textContent = 'Support ↗';
    privacySection.append(privacyHeading, privacyCopy, privacyLink, document.createTextNode(' · '), supportLink);
    settings.appendChild(privacySection);
    // The lede introduces the dialog, so the device's own section follows it.
    var lede = settings.querySelector('.settings-lede');
    if (lede) lede.after(localSection);
    else settings.prepend(localSection);
  }

  var signal = byId('syncSignal');
  if (signal) {
    var cloudEnabled = window.PHLOEM_ICLOUD && window.PHLOEM_ICLOUD.enabled();
    if (!cloudEnabled) text(signal, 'on this ' + device);
    signal.title = cloudEnabled ? 'Sync with iCloud now' : 'Local library and iCloud settings';
    signal.setAttribute('aria-label', signal.title);
    signal.onclick = function () {
      var synced = false;
      if (window.PHLOEM_ICLOUD && window.PHLOEM_ICLOUD.enabled()) { window.PHLOEM_ICLOUD.sync(true); synced = true; }
      if (window.PHLOEM_GDRIVE && window.PHLOEM_GDRIVE.enabled()) { window.PHLOEM_GDRIVE.sync(true); synced = true; }
      if (!synced) byId('settingsBtn').click();
    };
  }
  var refresh = byId('refreshBtn');
  if (refresh) {
    /* The shared handler saves and flushes pending edits before reloading. */
    refresh.title = 'Reload reader';
    refresh.setAttribute('aria-label', 'Save and reload reader');
  }
  text(byId('buildStamp'), 'Phloem for ' + device + ' · Version 1.2');
  hide(byId('storageNote')); // Browser persistence promises do not describe native durability.
  text(document.querySelector('.hero-card .step:nth-child(2) span'),
    'Move the guide, turn the page, and keep notes beside the paper.');
  text(document.querySelector('.hero-card .step:nth-child(3) span'),
    'Read locally without an account, or turn on private iCloud sync.');
  text(document.querySelector('#aiPanel .ai-panel-head .hint'),
    'You are interacting with AI. Choose what to discuss, do not send sensitive text, and verify important claims. Only the chosen context is sent.');

  var home = byId('homeLink');
  if (home) {
    home.href = 'https://houfu72.com/';
    home.target = '_blank';
    home.rel = 'noopener noreferrer';
  }
  var define = byId('selectionExplain');
  if (define) {
    define.title = 'Look up the selected term online using Wikipedia and Wikimedia';
    define.setAttribute('aria-label', 'Define selected term online');
  }

  /* Capacitor Browser opens a separate Safari view, leaving the local app and
     its origin intact. Do not send blob downloads or local PDF links through it. */
  var capacitor = window.Capacitor;
  var nativeAi = capacitor && capacitor.Plugins && capacitor.Plugins.PhloemAI;

  /* Google Drive stays hidden until the native plugin has an iOS client ID and the
     App Store region is not mainland China, where Google is unreachable (iCloud is
     the sync there). Once shown, a Drive library already connected on this device
     syncs straight away, the way the website does at startup. */
  var nativeGoogle = capacitor && capacitor.Plugins && capacitor.Plugins.PhloemGoogle;
  function showSection(id) {
    var control = byId(id), section = control && control.closest('section');
    if (!section) return;
    section.classList.remove('native-unavailable');
    section.removeAttribute('aria-hidden');
    section.querySelectorAll('button,input,select,textarea').forEach(function (element) {
      element.disabled = false;
      element.removeAttribute('aria-disabled');
    });
  }
  if (nativeGoogle && nativeGoogle.status) {
    nativeGoogle.status().then(function (result) {
      if (!result || !result.configured || !result.regionAllowed) return;
      window.PHLOEM_GOOGLE_DRIVE = true;
      showSection('gdriveConnectBtn');
      var drive = window.PHLOEM_GDRIVE;
      if (drive) {
        drive.refresh();
        if (drive.enabled()) drive.sync(false);
      }
    }).catch(function () {});
  }
  if (nativeAi && typeof nativeAi.status === 'function') {
    Promise.resolve(nativeAi.status()).then(applyAiRegionPolicy).catch(failClosedAiRegion);
    if (typeof nativeAi.addListener === 'function') {
      Promise.resolve(nativeAi.addListener('storefrontChanged', function (policy) {
        applyAiRegionPolicy(policy);
      })).catch(function () { /* The current status still governs this launch. */ });
    }
  } else {
    failClosedAiRegion();
  }
  /* The native bridge exposes registered plugins under Plugins; registerPlugin
     belongs to the optional JS core bundle, not every native-injected global. */
  var nativeBrowser = capacitor && capacitor.Plugins && capacitor.Plugins.Browser;
  if (!nativeBrowser && capacitor && typeof capacitor.registerPlugin === 'function') {
    nativeBrowser = capacitor.registerPlugin('Browser');
  }
  /* Updates: the bundle carries this app's version (bundle-manifest.json, read from the
     Xcode project at build time) and the App Store lookup says which version is current.
     Desk settings shows the status; a newer version gets a small banner, once per version. */
  var APP_STORE_URL = 'https://apps.apple.com/app/id6813510395';
  var UPDATE_DISMISSED_KEY = 'phloem.updateDismissed.v1';
  function compareVersions(a, b) {
    var x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var d = (x[i] || 0) - (y[i] || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  }
  var versionLine = null;
  if (settings) {
    var aboutSection = document.createElement('section');
    aboutSection.className = 'native-about';
    var aboutHeading = document.createElement('h3');
    aboutHeading.textContent = 'Phloem for ' + device;
    versionLine = document.createElement('p');
    versionLine.id = 'nativeVersionStatus';
    versionLine.textContent = 'Checking the version…';
    aboutSection.append(aboutHeading, versionLine);
    settings.append(aboutSection);
  }
  function updateLink(label) {
    var link = document.createElement('a');
    link.href = APP_STORE_URL;
    link.textContent = label;
    return link;
  }
  async function checkAppVersion() {
    var mine = null, store = null;
    try { mine = (await (await fetch('./bundle-manifest.json', { cache: 'no-store' })).json()).app; } catch (error) {}
    if (!mine || !mine.version) { if (versionLine) versionLine.textContent = ''; return; }
    var installed = 'Version ' + mine.version + (mine.build ? ' (' + mine.build + ')' : '');
    if (mine.platform === 'macOS') {
      // The shared App Store ID resolves to the iOS version, on a separate release train.
      if (versionLine) versionLine.textContent = installed;
      return;
    }
    try { var data = await (await fetch('https://itunes.apple.com/lookup?id=6813510395', { cache: 'no-store' })).json(); store = data && data.results && data.results[0]; } catch (error) {}
    if (!versionLine) versionLine = document.createElement('p');
    if (!store || !store.version) { versionLine.textContent = installed + '. Could not check the App Store right now.'; return; }
    if (compareVersions(store.version, mine.version) <= 0) { versionLine.textContent = installed + ' · the newest version.'; return; }
    versionLine.textContent = installed + ' · Phloem ' + store.version + ' is on the App Store. ';
    versionLine.append(updateLink('Update'));
    try { if (localStorage.getItem(UPDATE_DISMISSED_KEY) === store.version) return; } catch (error) {}
    var banner = document.createElement('div');
    banner.className = 'native-update-banner';
    banner.setAttribute('role', 'status');
    var message = document.createElement('span');
    message.textContent = 'Phloem ' + store.version + ' is on the App Store.';
    var link = updateLink('Update');
    link.className = 'button';
    var dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'icon-btn';
    dismiss.setAttribute('aria-label', 'Dismiss update notice');
    dismiss.textContent = '×';
    dismiss.addEventListener('click', function () {
      try { localStorage.setItem(UPDATE_DISMISSED_KEY, store.version); } catch (error) {}
      banner.remove();
    });
    banner.append(message, link, dismiss);
    document.body.insertBefore(banner, document.querySelector('main'));
  }
  setTimeout(checkAppVersion, 2500);

  document.addEventListener('click', function (event) {
    var anchor = event.target.closest && event.target.closest('a[href]');
    if (!anchor || anchor.hasAttribute('download') || event.defaultPrevented) return;
    var url;
    try { url = new URL(anchor.href, window.location.href); } catch (error) { return; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
    if (url.origin === window.location.origin) return;
    event.preventDefault();
    if (nativeBrowser && capacitor.isNativePlatform && capacitor.isNativePlatform()) {
      nativeBrowser.open({ url: url.href }).catch(function () {
        window.alert('Could not open that link. Please try again.');
      });
    } else if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      window.open(url.href, '_blank', 'noopener,noreferrer');
    } else {
      window.alert('External links are unavailable in this app.');
    }
  }, true);
})();
