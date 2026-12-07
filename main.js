/* ぴあノート LP のしくみ
 *
 * ▼ 書きかえるのは、この CONFIG だけ（手順は README.md）
 *   値が空のあいだは、登録ボタンを押しても送信せず「準備中」と表示する。
 */
const CONFIG = {
  // Googleフォームの送信先。フォームの「事前入力したURL」から作る。
  // 例: 'https://docs.google.com/forms/d/e/1FAIpQLSxxxxxxxx/formResponse'
  GOOGLE_FORM_ACTION: 'https://docs.google.com/forms/d/e/1FAIpQLSdjY1BfQC_A0omYNWgi763Hf8We1Ym8et_Ne9-dyWzIKFrwZQ/formResponse',
  // メールアドレスの質問の番号。例: 'entry.123456789'
  ENTRY_EMAIL: 'entry.455022768',
  // （任意）どこから来たかを記録する質問の番号。例: 'entry.987654321'。使わないなら空のまま。
  ENTRY_SOURCE: '',
  // （任意）Meta（Instagram広告）のピクセルID。数字だけ。使わないなら空のまま。
  META_PIXEL_ID: '1482773327313953',
};

(() => {
  'use strict';

  /* ---------- Meta ピクセル（広告の成果を測る） ---------- */
  if (CONFIG.META_PIXEL_ID) {
    /* Meta が配っている読み込み用コード（公式のものと同じ） */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', CONFIG.META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }
  const track = (name) => { if (window.fbq) window.fbq('track', name); };

  /* ---------- どこから来たか（広告のURLに付ける utm_source など） ---------- */
  const params = new URLSearchParams(location.search);
  const source = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']
    .map((k) => params.get(k)).filter(Boolean).join(' / ') || (document.referrer ? 'ref:' + new URL(document.referrer).hostname : 'direct');

  /* ---------- 登録フォーム ---------- */
  const DONE_KEY = 'pianote_registered';
  const forms = [...document.querySelectorAll('form.signup')];
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const setMsg = (form, text, kind) => {
    const el = form.querySelector('.signup-msg');
    el.textContent = text;
    el.classList.toggle('is-ok', kind === 'ok');
    el.classList.toggle('is-err', kind === 'err');
  };
  const markAllDone = (text) => forms.forEach((f) => { f.classList.add('is-done'); setMsg(f, text, 'ok'); });

  if (localStorage.getItem(DONE_KEY)) markAllDone('事前登録ありがとうございます。リリースしたらメールでお知らせします。');

  forms.forEach((form) => {
    const input = form.querySelector('.signup-input');
    const btn = form.querySelector('.signup-btn');
    input.addEventListener('input', () => { input.removeAttribute('aria-invalid'); setMsg(form, '', null); });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = input.value.trim();

      if (form.querySelector('.hp').value) return; // ロボットの入力は無視
      if (!EMAIL_RE.test(email)) {
        input.setAttribute('aria-invalid', 'true');
        setMsg(form, 'メールアドレスを正しく入力してください。', 'err');
        input.focus();
        return;
      }
      if (!CONFIG.GOOGLE_FORM_ACTION || !CONFIG.ENTRY_EMAIL) {
        setMsg(form, 'ただいま準備中です。もう少しお待ちください。', 'err');
        console.warn('main.js の CONFIG（GOOGLE_FORM_ACTION と ENTRY_EMAIL）が未設定です。');
        return;
      }

      btn.disabled = true;
      btn.textContent = '送信中…';
      const body = new URLSearchParams({ [CONFIG.ENTRY_EMAIL]: email });
      if (CONFIG.ENTRY_SOURCE) body.append(CONFIG.ENTRY_SOURCE, source);

      try {
        // Googleフォームは別のサイトなので、返事の中身は読めない（no-cors）。
        // 通信自体が失敗したときだけ catch に入る。
        await fetch(CONFIG.GOOGLE_FORM_ACTION, { method: 'POST', mode: 'no-cors', body });
        localStorage.setItem(DONE_KEY, '1');
        markAllDone('事前登録ありがとうございます！リリースしたらメールでお知らせします。');
        track('Lead');
      } catch (err) {
        setMsg(form, '送信できませんでした。通信状態を確かめて、もう一度お試しください。', 'err');
        btn.disabled = false;
        btn.textContent = '事前登録する';
      }
    });
  });

  /* ---------- 画面下の固定バー ---------- */
  // 最初の登録欄が見えなくなったら出し、最後の登録欄が見えたら引っこめる。
  const bar = document.querySelector('.sticky-bar');
  const topForm = document.getElementById('signup');
  const lastForm = document.querySelector('.final');
  const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  let ticking = false;
  const update = () => {
    ticking = false;
    const show = !onScreen(topForm) && !onScreen(lastForm) && window.scrollY > 200;
    bar.classList.toggle('is-shown', show);
    bar.setAttribute('aria-hidden', String(!show));
    bar.querySelector('a').tabIndex = show ? 0 : -1;
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  update();
  window.addEventListener('resize', onScroll, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  // 固定バーのボタン：最初の登録欄へ移動して、入力欄にカーソルを置く
  bar.querySelector('a').addEventListener('click', (e) => {
    e.preventDefault();
    topForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => topForm.querySelector('.signup-input')?.focus({ preventScroll: true }), 500);
  });
})();
