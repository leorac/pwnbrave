(() => {
  let open = false;
  const tell = kind => {
    try {
      chrome.runtime.sendMessage({ kind }).catch(() => {});
    } catch {}
  };

  addEventListener("contextmenu", e => {
    if (!e.isTrusted) return;
    open = true;
    tell("menuOpened");
  }, true);

  addEventListener("pointerdown", e => {
    if (!e.isTrusted || !open || e.button === 2) return;
    open = false;
    tell("menuClosed");
  }, true);
})();
