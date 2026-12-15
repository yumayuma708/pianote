/* ぴあノート LP のしくみ
 *
 * ▼ 書きかえるのは、この CONFIG だけ（手順は README.md）
 *   値が空のあいだは、登録ボタンを押しても送信せず「準備中」と表示する。
 *   ENTRY_SOURCE・POSTHOG_KEY が空のあいだは、その記録だけをしない（ほかはふつうに動く）。
 */
const CONFIG = {
  // Googleフォームの送信先。フォームの「事前入力したURL」から作る。
  // 例: 'https://docs.google.com/forms/d/e/1FAIpQLSxxxxxxxx/formResponse'
  GOOGLE_FORM_ACTION: 'https://docs.google.com/forms/d/e/1FAIpQLSdjY1BfQC_A0omYNWgi763Hf8We1Ym8et_Ne9-dyWzIKFrwZQ/formResponse',
  // メールアドレスの質問の番号。例: 'entry.123456789'
  ENTRY_EMAIL: 'entry.455022768',
  // どこから来たかを記録する質問（「流入元」）の番号。例: 'entry.987654321'。
  // 入れると、スプレッドシートのメアドの横に「x / profile」のように経路が並ぶ。
  ENTRY_SOURCE: 'entry.2079979533',
  // （任意）Meta（Instagram広告）のピクセルID。数字だけ。使わないなら空のまま。
  META_PIXEL_ID: '1482773327313953',
  // PostHog のプロジェクトのキー（phc_ ではじまる文字列）。LPを開いた数を、経路ごとに数える。
  // アプリに入れるときも同じ PostHog を使う。使わないなら空のまま。
  POSTHOG_KEY: '',
  // PostHog のサーバー。アカウントを作るときに選んだ地域に合わせる（米国 us / 欧州 eu）。
  POSTHOG_HOST: 'https://us.i.posthog.com',
  // App Store のアプリのページ。例: 'https://apps.apple.com/jp/app/id1234567890'
  // 入れると「リリース後」の表示になる：iPhone・iPad には「App Storeでダウンロード」ボタン、
  // それ以外（Android・PC）には「Android版のお知らせ」の登録フォームを出す。空のあいだは事前登録のまま。
  APP_STORE_URL: '',
};

(() => {
  'use strict';

  /* ---------- どこから来たか ----------
   * 1. URLの末尾の目印（utm_source など）を見る。X・インスタのプロフィールや広告のリンクには、これを付けておく
   * 2. 目印がなければ、どのサイトから来たか（リファラー）を見る
   * 3. それもなければ、どのアプリの中のブラウザで開いたかを見る（インスタ・LINE・Facebook）
   * 4. どれもなければ「直接」
   * 最初に来た経路はブラウザに覚えておく。インスタで見て、あとで検索して登録した人も「インスタ」と分かるように。
   */
  const params = new URLSearchParams(location.search);
  const REF_NAMES = [
    [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'x'],
    [/(^|\.)instagram\.com$/, 'instagram'],
    [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook'],
    [/(^|\.)(line\.me|line-apps\.com)$/, 'line'],
    [/(^|\.)threads\.(net|com)$/, 'threads'],
    [/(^|\.)google\./, 'google'],
    [/(^|\.)yahoo\./, 'yahoo'],
  ];
  const touchNow = () => {
    const utm = {
      source: params.get('utm_source'),
      medium: params.get('utm_medium'),
      campaign: params.get('utm_campaign'),
      content: params.get('utm_content'),
    };
    if (utm.source) return utm;
    if (document.referrer) {
      try {
        const host = new URL(document.referrer).hostname;
        if (host !== location.hostname) {
          const hit = REF_NAMES.find(([re]) => re.test(host));
          return { source: hit ? hit[1] : host, medium: 'referral' };
        }
      } catch (_) { /* 読めないリファラーは無視 */ }
    }
    const ua = navigator.userAgent;
    if (/Instagram/i.test(ua)) return { source: 'instagram', medium: 'inapp' };
    if (/\bLine\//i.test(ua)) return { source: 'line', medium: 'inapp' };
    if (/FBAN|FBAV/i.test(ua)) return { source: 'facebook', medium: 'inapp' };
    return null; // 直接（ブックマーク・URLの手入力・目印なしのリンクなど）
  };
  const label = (t) => (t ? [t.source, t.medium, t.campaign, t.content].filter(Boolean).join(' / ') : 'direct');

  const FIRST_KEY = 'pianote_first_touch';
  const store = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* 保存できないブラウザでは覚えない */ } },
  };
  const now = touchNow();
  let first = store.get(FIRST_KEY);
  if (!first) {
    first = { ...(now || { source: 'direct' }), date: new Date().toISOString().slice(0, 10) };
    store.set(FIRST_KEY, first);
  }
  const firstLabel = label(first.source === 'direct' ? null : first);
  const nowLabel = label(now);
  // スプレッドシートの「流入元」に入る文字。最初と登録したときがちがえば、両方書く
  const baseSource = firstLabel === nowLabel ? firstLabel : `${firstLabel}（登録時: ${nowLabel}）`;
  // リリース後にフォームから登録するのは、iPhone 以外（主に Android）の人。スプレッドシートで分かるように印を付ける
  const sourceText = CONFIG.APP_STORE_URL ? `${baseSource}【Android版待ち】` : baseSource;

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

  /* ---------- PostHog（LPを開いた数・登録した数を、経路ごとに数える） ----------
   * メールアドレスは送らない。送るのは「どこから来たか」と「登録した」という出来事だけ。
   */
  // 読み込みに失敗しても、登録フォームは動くようにする（try で包む）
  if (CONFIG.POSTHOG_KEY) try {
    /* PostHog が配っている読み込み用コード（公式のものと同じ） */
    !function (t, e) { var o, n, p, r; e.__SV || (window.posthog = e, e._i = [], e.init = function (i, s, a) { function g(t, e) { var o = e.split('.'); 2 == o.length && (t = t[o[0]], e = o[1]), t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; } (p = t.createElement('script')).type = 'text/javascript', p.crossOrigin = 'anonymous', p.async = !0, p.src = s.api_host.replace('.i.posthog.com', '-assets.i.posthog.com') + '/static/array.js', (r = t.getElementsByTagName('script')[0]).parentNode.insertBefore(p, r); var u = e; for (void 0 !== a ? u = e[a] = [] : a = 'posthog', u.people = u.people || [], u.toString = function (t) { var e = 'posthog'; return 'posthog' !== a && (e += '.' + a), t || (e += ' (stub)'), e; }, u.people.toString = function () { return u.toString(1) + '.people (stub)'; }, o = 'capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group'.split(' '), n = 0; n < o.length; n++) g(u, o[n]); e._i.push([i, s, a]); }, e.__SV = 1); }(document, window.posthog || []);
    window.posthog.init(CONFIG.POSTHOG_KEY, {
      api_host: CONFIG.POSTHOG_HOST,
      person_profiles: 'identified_only', // 名前もメアドも持たない、匿名の数としてだけ数える
      persistence: 'localStorage',
      autocapture: false, // 押したボタンを全部送るのはやめて、必要な出来事だけ送る
      disable_session_recording: true,
    });
    // これ以降のすべての記録に「最初に来た経路」を付ける（PostHog の画面で経路ごとに分けられる）
    window.posthog.register({ first_source: first.source, first_medium: first.medium || null, first_content: first.content || null, first_label: firstLabel });
  } catch (err) { console.warn('PostHog を読み込めませんでした', err); }
  const capture = (name, props) => { if (window.posthog && window.posthog.capture) window.posthog.capture(name, props); };

  // 登録できたとき：Meta には「Lead」、PostHog には「signup」を送る
  const trackSignup = () => {
    if (window.fbq) window.fbq('track', 'Lead', { content_name: firstLabel });
    capture('signup', { source: sourceText, now_label: nowLabel });
  };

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

  /* ---------- リリース後の表示（CONFIG.APP_STORE_URL を入れたとき） ---------- */
  const ua = navigator.userAgent;
  // iPad は「Mac」と名乗ることがあるので、タッチできるかでも見分ける
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const released = Boolean(CONFIG.APP_STORE_URL);
  const showStore = released && isIOS;
  const DONE_TEXT = released
    ? '登録ありがとうございます！Android版ができたらメールでお知らせします。'
    : '事前登録ありがとうございます！リリースしたらメールでお知らせします。';
  const SUBMIT_TEXT = released ? 'Android版のお知らせを受け取る' : '事前登録する';

  // App Store へ進んだことを記録する（Meta には独自イベント、PostHog には app_store_click）
  const trackStore = (where) => {
    if (window.fbq) window.fbq('trackCustom', 'AppStoreClick', { content_name: firstLabel, placement: where });
    capture('app_store_click', { source: baseSource, placement: where });
  };

  if (showStore) {
    document.body.classList.add('is-store');
    forms.forEach((form, i) => {
      form.classList.add('is-store');
      const a = document.createElement('a');
      a.className = 'signup-btn store-btn';
      a.href = CONFIG.APP_STORE_URL;
      a.textContent = 'App Storeでダウンロード';
      a.addEventListener('click', () => trackStore(i === 0 ? 'top' : 'bottom'));
      form.querySelector('.signup-btn').after(a);
      form.querySelector('.signup-note').textContent = '基本の機能は無料です。';
    });
    const header = document.querySelector('.header-btn');
    header.textContent = 'ダウンロード';
    header.href = CONFIG.APP_STORE_URL;
    header.addEventListener('click', () => trackStore('header'));
  } else if (released) {
    forms.forEach((form) => {
      form.querySelector('.signup-btn').textContent = SUBMIT_TEXT;
      const note = form.querySelector('.signup-note');
      note.innerHTML = 'いまはiPhone版だけです。Android版ができたら、メールでお知らせします。<br>iPhoneの方は<a class="store-link" href="">App Store</a>から。<br><a href="privacy.html">プライバシーポリシー</a>に同意のうえ登録してください。';
      const link = note.querySelector('.store-link');
      link.href = CONFIG.APP_STORE_URL;
      link.addEventListener('click', () => trackStore('note'));
    });
    document.querySelector('.header-btn').textContent = 'お知らせ登録';
  }

  if (localStorage.getItem(DONE_KEY) && !showStore) markAllDone(DONE_TEXT);

  forms.forEach((form) => {
    const input = form.querySelector('.signup-input');
    const btn = form.querySelector('.signup-btn');
    input.addEventListener('input', () => { input.removeAttribute('aria-invalid'); setMsg(form, '', null); });
    input.addEventListener('focus', () => capture('signup_start'), { once: true });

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
      if (CONFIG.ENTRY_SOURCE) body.append(CONFIG.ENTRY_SOURCE, sourceText);

      try {
        // Googleフォームは別のサイトなので、返事の中身は読めない（no-cors）。
        // 通信自体が失敗したときだけ catch に入る。
        await fetch(CONFIG.GOOGLE_FORM_ACTION, { method: 'POST', mode: 'no-cors', body });
        localStorage.setItem(DONE_KEY, '1');
        markAllDone(DONE_TEXT);
        trackSignup();
      } catch (err) {
        setMsg(form, '送信できませんでした。通信状態を確かめて、もう一度お試しください。', 'err');
        btn.disabled = false;
        btn.textContent = SUBMIT_TEXT;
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

  // 固定バーのボタン：iPhone でリリース後は App Store へ。それ以外は最初の登録欄へ移動して、入力欄にカーソルを置く
  const barBtn = bar.querySelector('a');
  if (showStore) {
    barBtn.textContent = 'ダウンロード';
    barBtn.href = CONFIG.APP_STORE_URL;
    barBtn.addEventListener('click', () => trackStore('sticky'));
  } else if (released) {
    barBtn.textContent = 'お知らせを受け取る';
  }
  if (!showStore) barBtn.addEventListener('click', (e) => {
    e.preventDefault();
    topForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => topForm.querySelector('.signup-input')?.focus({ preventScroll: true }), 500);
  });
})();
