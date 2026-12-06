// 창(모달), 알림, 행정실 안내, 카페 주문과 방명록
(function () {
  const S = window.S4A;
  const $ = (id) => document.getElementById(id);
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    });
    kids.flat().forEach((k) => { if (k != null) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return e;
  }

  // ---------- 알림 (젤리처럼 뽀용) ----------
  let toastTimer;
  function toast(text) {
    const slot = $('toast-slot');
    slot.textContent = '';
    const t = el('div', { class: 'toast', role: 'status' });
    text.split('\n').forEach((line, i) => { if (i) t.appendChild(el('br')); t.appendChild(document.createTextNode(line)); });
    slot.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { slot.textContent = ''; }, 2800);
  }

  // ---------- 창 ----------
  let lastFocus = null;
  function openModal(title, body) {
    lastFocus = document.activeElement;
    $('modal-title').textContent = title;
    const b = $('modal-body'); b.textContent = ''; b.appendChild(body);
    const m = $('modal'); m.hidden = false;
    const win = m.querySelector('.modal-win'); win.classList.remove('pop'); void win.offsetWidth; win.classList.add('pop');
    (b.querySelector('button, input, select, textarea') || m.querySelector('.modal-x')).focus();
  }
  function closeModal() {
    $('modal').hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function setupModal() {
    $('modal').querySelector('.modal-x').addEventListener('click', closeModal);
    $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('modal').hidden) closeModal(); });
  }

  // ---------- 행정실 (내용은 구글 시트 "행정실" 탭에서 고쳐요) ----------
  const store = S.store;
  const OFFICE = { contract: { title: '📑 계약 서랍', box: '계약 서랍' }, cert: { title: '🪪 증명서 창구', box: '증명서 창구' } };
  function openOffice(id) {
    const o = OFFICE[id];
    const items = store.office.filter((x) => String(x.box).trim() === o.box);
    const unchecked = items.some((x) => String(x.status).trim() !== '확인 완료');
    const body = el('div', { class: 'office' },
      unchecked ? el('div', { class: 'badge' }, '⚠️ 확인 전 초안') : null,
      unchecked ? el('p', { class: 'muted', text: 'Claude가 공개 자료를 보고 만든 초안이에요. 행정실 확인 전이니 꼭 행정실에 다시 물어봐 주세요.' }) : null,
      items.length ? null : el('p', { text: '아직 내용이 없어요.' }),
      items.map((x) => el('section', { class: 'office-item' }, el('h3', { text: x.title }), el('p', { text: x.body }))));
    openModal(o.title, body);
  }

  const JOBS = ['교사', '교육행정직', '시설주무관', '교육공무직', '외부업체', '비밀'];
  // 기다리는 동안 버튼을 잠깐 멈춰요
  async function busy(btn, fn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = '잠깐만요…';
    try { return await fn(); } catch (e) { toast('연결이 잠깐 안 돼요. 다시 해 주세요'); return null; }
    finally { btn.disabled = false; btn.textContent = old; }
  }

  // ---------- 카페: 음료 고르기 → 방명록 쓰기 ----------
  let getCharacter = () => null;
  function openMenu() {
    const grid = el('div', { class: 'drink-grid' });
    S.DRINKS.forEach((d) => {
      const b = el('button', { class: 'pix drink', type: 'button', 'aria-label': `${d.name} 고르기`, onclick: () => openForm(d) });
      const cv = d.canvas(3); cv.setAttribute('aria-hidden', 'true');
      b.append(cv, el('span', { text: d.name }));
      grid.appendChild(b);
    });
    openModal('☕ S4A 카페 메뉴', el('div', {}, el('p', { class: 'lead', text: '오늘은 어떤 음료를 마실까요? 고른 음료는 방명록 글 옆에 붙어요.' }), grid));
  }
  function openForm(drink) {
    const ch = getCharacter();
    const jobSel = el('select', { id: 'gb-job', required: '' }, JOBS.map((j) => el('option', { value: j, text: j === '비밀' ? '비밀 🤫' : j })));
    const jobText = el('input', { id: 'gb-jobtext', type: 'text', maxlength: '20', placeholder: '예: 급식 납품, 방과후 강사' });
    const jobTextRow = el('div', { class: 'field', hidden: '' }, el('label', { for: 'gb-jobtext', text: '어떤 일을 하세요?' }), jobText);
    jobSel.addEventListener('change', () => { jobTextRow.hidden = jobSel.value !== '외부업체'; jobText.required = jobSel.value === '외부업체'; });
    const name = el('input', { id: 'gb-name', type: 'text', maxlength: '12', placeholder: '비우면 "익명"으로 보여요' });
    const msg = el('textarea', { id: 'gb-msg', maxlength: '200', rows: '3', required: '', placeholder: '오늘도 화이팅!' });
    const pw = el('input', { id: 'gb-pw', type: 'password', inputmode: 'numeric', pattern: '[0-9]{4}', maxlength: '4', required: '', placeholder: '숫자 4자리' });
    const chosen = el('div', { class: 'chosen' });
    if (ch) { const c = ch.canvas(2); c.setAttribute('aria-hidden', 'true'); chosen.appendChild(c); }
    const dc = drink.canvas(3); dc.setAttribute('aria-hidden', 'true');
    chosen.append(dc, el('span', { text: `${ch ? ch.name + ' + ' : ''}${drink.name}` }));
    const form = el('form', { class: 'gb-form' },
      chosen,
      el('div', { class: 'field' }, el('label', { for: 'gb-job', text: '직종' }), jobSel),
      jobTextRow,
      el('div', { class: 'field' }, el('label', { for: 'gb-name', text: '이름 (선택)' }), name),
      el('div', { class: 'field' }, el('label', { for: 'gb-msg', text: '남길 말' }), msg),
      el('div', { class: 'field' }, el('label', { for: 'gb-pw', text: '지울 때 쓸 비밀번호' }), pw),
      el('div', { class: 'row' },
        el('button', { class: 'pix', type: 'button', onclick: openMenu, text: '← 음료 다시 고르기' }),
        el('button', { class: 'pix primary', type: 'submit', text: '방명록 남기기 ✍️' }))
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!/^\d{4}$/.test(pw.value)) { pw.setCustomValidity('숫자 4자리를 넣어 주세요'); pw.reportValidity(); pw.setCustomValidity(''); return; }
      const ok = await busy(form.querySelector('[type=submit]'), () => store.addGuestbook({
        char: ch ? ch.id : 'bear', drink: drink.id, job: jobSel.value, jobText: jobText.value.trim(),
        name: name.value.trim(), msg: msg.value.trim()
      }, pw.value));
      if (!ok) return;
      toast('☕ 방명록을 남겼어요!');
      openBoard();
    });
    openModal(`☕ ${drink.name} 한 잔 하며 방명록 쓰기`, form);
  }

  // ---------- 새 글 표시: 마지막으로 본 뒤에 올라온 글 수 ----------
  const SEEN_KEY = 's4a-seen';
  let onBadges = () => {};
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { return {}; } }
  function newCount(kind) {
    const since = seen()[kind] || '';
    return (kind === 'notice' ? store.notices : store.guestbook).filter((e) => e.at > since).length;
  }
  // 목록 안 NEW 표시: 아직 안 본 글 + 하루 안에 올라온 글 (내가 쓴 글도 하루 동안 NEW)
  function isFresh(kind) {
    const since = seen()[kind] || '', day = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    return (e) => e.at > since || e.at > day;
  }
  function recentCount(kind) {
    const f = isFresh(kind);
    return (kind === 'notice' ? store.notices : store.guestbook).filter(f).length;
  }
  const newTag = (on) => (on ? el('span', { class: 'new-tag', text: 'NEW' }) : null);
  function markSeen(kind) {
    const s = seen(); s[kind] = new Date().toISOString();
    localStorage.setItem(SEEN_KEY, JSON.stringify(s)); onBadges();
  }

  // ---------- 복도: 공지사항 (관리자만 글쓰기) ----------
  // 관리자 비밀번호: 구글 시트 "설정" 탭의 관리자암호 (시험 모드에선 처음 넣은 암호)
  let adminPw = null; // 페이지를 연 동안만 기억
  const adminOk = () => adminPw !== null;
  function openNotices() {
    const all = store.notices;
    const list = el('ul', { class: 'gb-list notice-list' });
    if (!all.length) list.appendChild(el('li', { class: 'empty', text: '아직 공지가 없어요.' }));
    const fresh = isFresh('notice');
    all.forEach((n) => {
      const li = el('li', { class: fresh(n) ? 'is-new' : '' }, el('div', { class: 'gb-text' },
        el('div', { class: 'gb-who' }, newTag(fresh(n)), el('b', { text: n.title }), el('span', { class: 'muted', text: ` ${when(n.at)}` })),
        el('p', { text: n.body })));
      if (adminOk()) {
        const b = el('button', { class: 'pix small', type: 'button', 'aria-label': '이 공지 지우기', text: '🗑' });
        b.addEventListener('click', async () => {
          if (!confirm(`"${n.title}" 공지를 지울까요?`)) return;
          if (await busy(b, () => store.deleteNotice(adminPw, n.id))) { toast('공지를 지웠어요'); onBadges(); openNotices(); }
        });
        li.appendChild(b);
      }
      list.appendChild(li);
    });
    const tools = el('div', { class: 'row' });
    if (adminOk()) tools.appendChild(el('button', { class: 'pix primary', type: 'button', text: '✏️ 공지 쓰기', onclick: openNoticeForm }));
    else tools.appendChild(el('button', { class: 'pix', type: 'button', text: '🔑 관리자 글쓰기', onclick: openAdminLogin }));
    openModal(`📌 공지사항 (${all.length})`, el('div', {}, list, tools));
    markSeen('notice');
  }
  function openAdminLogin() {
    const first = store.adminIsNew();
    const pw = el('input', { id: 'ad-pw', type: 'password', required: '', minlength: '4', autocomplete: 'off' });
    const msg = el('p', { class: 'muted', text: first ? '시험 모드라 관리자 비밀번호를 새로 정해요. (구글 시트를 연결하면 시트 "설정"의 관리자암호를 써요)' : '관리자 비밀번호를 넣어 주세요.' });
    const form = el('form', { class: 'gb-form' }, msg,
      el('div', { class: 'field' }, el('label', { for: 'ad-pw', text: first ? '새 관리자 비밀번호 (4자 이상)' : '관리자 비밀번호' }), pw),
      el('div', { class: 'row' },
        el('button', { class: 'pix', type: 'button', text: '← 공지 목록', onclick: openNotices }),
        el('button', { class: 'pix primary', type: 'submit', text: '확인' })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = await busy(form.querySelector('[type=submit]'), () => store.adminCheck(pw.value));
      if (ok) { adminPw = pw.value; toast('관리자로 들어왔어요 🔑'); openNoticeForm(); }
      else if (ok === false) { pw.value = ''; msg.textContent = '비밀번호가 달라요. 다시 넣어 주세요.'; pw.focus(); }
    });
    openModal('🔑 관리자 확인', form);
  }
  function openNoticeForm() {
    const title = el('input', { id: 'nt-title', type: 'text', maxlength: '40', required: '' });
    const body = el('textarea', { id: 'nt-body', maxlength: '1000', rows: '5', required: '' });
    const form = el('form', { class: 'gb-form' },
      el('div', { class: 'field' }, el('label', { for: 'nt-title', text: '제목' }), title),
      el('div', { class: 'field' }, el('label', { for: 'nt-body', text: '내용' }), body),
      el('div', { class: 'row' },
        el('button', { class: 'pix', type: 'button', text: '← 공지 목록', onclick: openNotices }),
        el('button', { class: 'pix primary', type: 'submit', text: '공지 올리기 📌' })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!await busy(form.querySelector('[type=submit]'), () => store.addNotice(adminPw, title.value.trim(), body.value.trim()))) return;
      toast('📌 공지를 올렸어요!'); openNotices();
    });
    openModal('✏️ 공지 쓰기', form);
  }

  // ---------- 카페: 방명록 게시판 ----------
  function who(e) {
    const job = e.job === '외부업체' && e.jobText ? `외부업체(${e.jobText})` : e.job === '비밀' ? '비밀 🤫' : e.job;
    return `${job} · ${e.name || '익명'}`;
  }
  function when(iso) {
    return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' }).format(new Date(iso));
  }
  function openBoard() {
    const all = store.guestbook;
    const list = el('ul', { class: 'gb-list' });
    if (!all.length) list.appendChild(el('li', { class: 'empty', text: '아직 방명록이 없어요. 카운터에서 음료를 골라 첫 글을 남겨 보세요!' }));
    const fresh = isFresh('guestbook');
    all.forEach((e) => {
      const ch = S.CHARACTERS.find((c) => c.id === e.char) || S.CHARACTERS[0];
      const dr = S.DRINKS.find((d) => d.id === e.drink) || S.DRINKS[0];
      const icons = el('div', { class: 'gb-icons', 'aria-hidden': 'true' });
      icons.append(ch.canvas(2), dr.canvas(2));
      const del = el('button', { class: 'pix small', type: 'button', 'aria-label': '이 글 지우기', text: '🗑' });
      const delBox = el('form', { class: 'gb-del', hidden: '' });
      const pw = el('input', { type: 'password', inputmode: 'numeric', maxlength: '4', placeholder: '비밀번호 4자리', 'aria-label': '비밀번호 4자리' });
      delBox.append(pw, el('button', { class: 'pix small', type: 'submit', text: '지우기' }));
      del.addEventListener('click', () => { delBox.hidden = !delBox.hidden; if (!delBox.hidden) pw.focus(); });
      delBox.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const ok = await busy(delBox.querySelector('[type=submit]'), () => store.deleteGuestbook(e.id, pw.value));
        if (ok) { toast('글을 지웠어요'); openBoard(); }
        else if (ok === false) { pw.value = ''; pw.placeholder = '비밀번호가 달라요'; pw.focus(); }
      });
      list.appendChild(el('li', { class: fresh(e) ? 'is-new' : '' },
        icons,
        el('div', { class: 'gb-text' },
          el('div', { class: 'gb-who' }, newTag(fresh(e)), el('b', { text: who(e) }), el('span', { class: 'muted', text: ` ${dr.name} · ${when(e.at)}` })),
          el('p', { text: e.msg }),
          delBox),
        del));
    });
    openModal(`📖 S4A 카페 방명록 (${all.length})`, el('div', {},
      store.remote ? null : el('p', { class: 'muted', text: '시험 모드: 지금은 이 컴퓨터에만 저장돼요. 구글 시트를 연결하면 모두가 함께 봐요.' }),
      list,
      el('div', { class: 'row' }, el('button', { class: 'pix primary', type: 'button', onclick: openMenu, text: '☕ 음료 고르고 방명록 쓰기' }))));
    markSeen('guestbook');
  }

  window.S4A.ui = {
    toast, openModal, closeModal, setupModal, openOffice, openMenu, openBoard, openNotices, newCount, recentCount,
    onBadges(fn) { onBadges = fn; },
    setCharacterGetter(fn) { getCharacter = fn; }
  };
})();
