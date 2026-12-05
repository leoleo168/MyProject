(() => {
  'use strict';

  const TOUCH_OFFSET = 72;
  const canvas = document.querySelector('#game canvas');

  if (canvas) {
    const active = new Set();
    let gesture = false;

    function handleTouch(event) {
      if (event.pointerType !== 'touch') return;

      if (event.type === 'pointerdown') {
        active.add(event.pointerId);
        if (active.size > 1) gesture = true;
      }

      if (!active.has(event.pointerId)) return;

      if (!gesture && event.type !== 'pointercancel' &&
          event.type !== 'lostpointercapture') {
        // 只修改遊戲監聽器讀到的座標；事件本身仍保有原始 pointerId，
        // 所以原有的 pointer capture 與放手投放邏輯可以照常運作。
        Object.defineProperty(event, 'clientY', {
          configurable: true,
          value: Math.max(
            canvas.getBoundingClientRect().top,
            event.clientY - TOUCH_OFFSET
          )
        });
      }

      if (event.type === 'pointerup' || event.type === 'pointercancel' ||
          event.type === 'lostpointercapture') {
        active.delete(event.pointerId);
        if (active.size === 0) gesture = false;
      }
    }

    for (const type of [
      'pointerdown', 'pointermove', 'pointerup',
      'pointercancel', 'lostpointercapture'
    ]) {
      canvas.addEventListener(type, handleTouch, { capture: true });
    }
  }

  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js').catch(error => {
      console.warn('餃子下落：離線快取安裝失敗。', error);
    });
  }
})();
