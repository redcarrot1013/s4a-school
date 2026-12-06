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

  // ---------- 행정실 (4단계에서 조사한 초안을 넣을 자리) ----------
  const OFFICE = {
    contract: { title: '📑 계약 서랍', head: '계약 관련 안내',
      plan: ['계약 종류와 진행 순서', '준비할 서류', '담당자와 문의 방법'] },
    cert: { title: '🪪 증명서 창구', head: '경력증명서 신청 방법',
      plan: ['어디서 신청하나요', '준비할 것', '발급까지 걸리는 시간', '문의'] }
  };
  function openOffice(id) {
    const o = OFFICE[id];
    const body = el('div', { class: 'office' },
      el('div', { class: 'badge' }, '🛠️ 준비 중'),
      el('h3', { text: o.head }),
      el('p', { text: '이 자리에 들어갈 내용을 준비하고 있어요. 4단계에서 조사한 초안을 넣고, 행정실 선생님 확인을 받은 뒤 구글 시트에서 고칠 수 있게 할게요.' }),
      el('p', { class: 'muted', text: '들어갈 내용' }),
      el('ul', {}, o.plan.map((p) => el('li', { text: p })))
    );
    openModal(o.title, body);
  }

  // ---------- 방명록 저장 (4단계 전까지는 이 컴퓨터에만 저장) ----------
  const GB_KEY = 's4a-guestbook';
  const JOBS = ['교사', '교육행정직', '시설주무관', '교육공무직', '외부업체', '비밀'];
  const gb = {
    list() { try { return JSON.parse(localStorage.getItem(GB_KEY)) || []; } catch (e) { return []; } },
    save(all) { localStorage.setItem(GB_KEY, JSON.stringify(all)); },
    async add(entry, pw) { const all = gb.list(); entry.pw = await hash(pw); all.unshift(entry); gb.save(all); },
    async remove(id, pw) {
      const all = gb.list(), i = all.findIndex((e) => e.id === id);
      if (i < 0 || all[i].pw !== await hash(pw)) return false;
      all.splice(i, 1); gb.save(all); return true;
    }
  };
  async function hash(pw) {
    const text = 's4a-guestbook:' + pw;
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 0; for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'x' + h;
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
      await gb.add({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        char: ch ? ch.id : 'bear', drink: drink.id, job: jobSel.value, jobText: jobText.value.trim(),
        name: name.value.trim(), msg: msg.value.trim(), at: new Date().toISOString()
      }, pw.value);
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
    return (kind === 'notice' ? notices.list() : gb.list()).filter((e) => e.at > since).length;
  }
  function markSeen(kind) {
    const s = seen(); s[kind] = new Date().toISOString();
    localStorage.setItem(SEEN_KEY, JSON.stringify(s)); onBadges();
  }

  // ---------- 복도: 공지사항 (관리자만 글쓰기) ----------
  // 4단계 전까지는 관리자 비밀번호를 이 컴퓨터에서 처음 쓸 때 정해요. 4단계부터는 구글 시트 "설정"에서 관리해요.
  const NOTICE_KEY = 's4a-notices', ADMIN_KEY = 's4a-admin-pw';
  const notices = {
    list() { try { return JSON.parse(localStorage.getItem(NOTICE_KEY)) || []; } catch (e) { return []; } },
    save(all) { localStorage.setItem(NOTICE_KEY, JSON.stringify(all)); }
  };
  let adminOk = false; // 이 창을 연 동안만 관리자 상태 유지
  function openNotices() {
    const all = notices.list();
    const list = el('ul', { class: 'gb-list notice-list' });
    if (!all.length) list.appendChild(el('li', { class: 'empty', text: '아직 공지가 없어요.' }));
    all.forEach((n) => {
      const li = el('li', {}, el('div', { class: 'gb-text' },
        el('div', { class: 'gb-who' }, el('b', { text: n.title }), el('span', { class: 'muted', text: ` ${when(n.at)}` })),
        el('p', { text: n.body })));
      if (adminOk) li.appendChild(el('button', { class: 'pix small', type: 'button', 'aria-label': '이 공지 지우기', text: '🗑',
        onclick: () => { notices.save(notices.list().filter((x) => x.id !== n.id)); toast('공지를 지웠어요'); onBadges(); openNotices(); } }));
      list.appendChild(li);
    });
    const tools = el('div', { class: 'row' });
    if (adminOk) tools.appendChild(el('button', { class: 'pix primary', type: 'button', text: '✏️ 공지 쓰기', onclick: openNoticeForm }));
    else tools.appendChild(el('button', { class: 'pix', type: 'button', text: '🔑 관리자 글쓰기', onclick: openAdminLogin }));
    openModal(`📌 공지사항 (${all.length})`, el('div', {}, list, tools));
    markSeen('notice');
  }
  function openAdminLogin() {
    const first = !localStorage.getItem(ADMIN_KEY);
    const pw = el('input', { id: 'ad-pw', type: 'password', required: '', minlength: '4', autocomplete: 'off' });
    const msg = el('p', { class: 'muted', text: first ? '처음이라 관리자 비밀번호를 새로 정해요. (4단계부터는 구글 시트에서 관리해요)' : '관리자 비밀번호를 넣어 주세요.' });
    const form = el('form', { class: 'gb-form' }, msg,
      el('div', { class: 'field' }, el('label', { for: 'ad-pw', text: first ? '새 관리자 비밀번호 (4자 이상)' : '관리자 비밀번호' }), pw),
      el('div', { class: 'row' },
        el('button', { class: 'pix', type: 'button', text: '← 공지 목록', onclick: openNotices }),
        el('button', { class: 'pix primary', type: 'submit', text: '확인' })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const h = await hash('admin:' + pw.value);
      if (first) localStorage.setItem(ADMIN_KEY, h);
      if (localStorage.getItem(ADMIN_KEY) === h) { adminOk = true; toast('관리자로 들어왔어요 🔑'); openNoticeForm(); }
      else { pw.value = ''; msg.textContent = '비밀번호가 달라요. 다시 넣어 주세요.'; pw.focus(); }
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
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const all = notices.list();
      all.unshift({ id: Date.now().toString(36), title: title.value.trim(), body: body.value.trim(), at: new Date().toISOString() });
      notices.save(all); toast('📌 공지를 올렸어요!'); openNotices();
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
    const all = gb.list();
    const list = el('ul', { class: 'gb-list' });
    if (!all.length) list.appendChild(el('li', { class: 'empty', text: '아직 방명록이 없어요. 카운터에서 음료를 골라 첫 글을 남겨 보세요!' }));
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
        if (await gb.remove(e.id, pw.value)) { toast('글을 지웠어요'); openBoard(); }
        else { pw.value = ''; pw.placeholder = '비밀번호가 달라요'; pw.focus(); }
      });
      list.appendChild(el('li', {},
        icons,
        el('div', { class: 'gb-text' },
          el('div', { class: 'gb-who' }, el('b', { text: who(e) }), el('span', { class: 'muted', text: ` ${dr.name} · ${when(e.at)}` })),
          el('p', { text: e.msg }),
          delBox),
        del));
    });
    openModal(`📖 S4A 카페 방명록 (${all.length})`, el('div', {},
      el('p', { class: 'muted', text: '지금은 이 컴퓨터에만 저장돼요. 4단계에서 구글 시트로 연결하면 모두가 함께 봐요.' }),
      list,
      el('div', { class: 'row' }, el('button', { class: 'pix primary', type: 'button', onclick: openMenu, text: '☕ 음료 고르고 방명록 쓰기' }))));
    markSeen('guestbook');
  }

  window.S4A.ui = {
    toast, openModal, closeModal, setupModal, openOffice, openMenu, openBoard, openNotices, newCount,
    onBadges(fn) { onBadges = fn; },
    setCharacterGetter(fn) { getCharacter = fn; }
  };
})();
