// 게시판 친구(공용): 창(모달), 알림, 새 글 표시(NEW·빨간 숫자), 게시판 목록
// 게시판마다 파일 하나(guestbook.js, notices.js, office-info.js)가 S4A.boards.add({...})로 자기를 끼워요.
//   id: 창고지기(store)의 게시판 이름, open(opts): 창 열기, news: 프로필 "새 소식"에 보일 이름(없으면 안 보임),
//   label: 빨간 숫자 읽어 주는 이름, items(): NEW를 셀 목록(없으면 창고지기 목록)
(function () {
  const S = window.S4A;
  const $ = (id) => document.getElementById(id);
  const store = S.store;

  // 글자는 언제나 textContent로만 넣어요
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

  // 기다리는 동안 버튼을 잠깐 멈춰요 (연결이 안 되면 null)
  async function busy(btn, fn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = '잠깐만요…';
    try { return await fn(); } catch (e) { toast('연결이 잠깐 안 돼요. 다시 해 주세요'); return null; }
    finally { btn.disabled = false; btn.textContent = old; }
  }
  function when(iso) {
    return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' }).format(new Date(iso));
  }

  // ---------- 새 글 표시: 마지막으로 본 뒤에 올라온 글 수 ----------
  const SEEN_KEY = 's4a-seen';
  let onBadges = () => {};
  function seen() { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { return {}; } }
  // 게시판의 items()가 있으면 그것(추억 = 글 + 댓글), 없으면 창고지기 목록
  const itemsOf = (board) => { const b = boards.find((x) => x.id === board); return b && b.items ? b.items() : store.list(board); };
  // 알림은 오늘(김해 시간) 올라온 글에만 붙고, 밤 12시가 지나면 사라져요
  function todayStart() {
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
    return new Date(ymd + 'T00:00:00+09:00').toISOString();
  }
  // 빨간 숫자: 오늘 올라왔고 아직 안 본 글
  function newCount(board) {
    const since = seen()[board] || '', day = todayStart();
    return itemsOf(board).filter((e) => e.at > since && e.at >= day).length;
  }
  // 목록 안 NEW·프로필 새 소식: 오늘 올라온 글 (내가 쓴 글도 오늘 하루 NEW)
  function isFresh() {
    const day = todayStart();
    return (e) => e.at >= day;
  }
  function recentCount(board) { return itemsOf(board).filter(isFresh(board)).length; }
  const newTag = (on) => (on ? el('span', { class: 'new-tag', text: 'NEW' }) : null);
  function markSeen(board) {
    const s = seen(); s[board] = new Date().toISOString();
    localStorage.setItem(SEEN_KEY, JSON.stringify(s)); onBadges();
  }

  // ---------- 관리자 (공지 쓰기, 사진 공개, 요청 지우기) ----------
  // 관리자 비밀번호: 구글 시트 "설정" 탭의 관리자암호 (시험 모드에선 처음 넣은 암호). 페이지를 연 동안만 기억
  let adminPw = null;
  function adminLogin(next, back) {
    const first = store.adminIsNew();
    const pw = el('input', { id: 'ad-pw', type: 'password', required: '', minlength: '4', autocomplete: 'off' });
    const msg = el('p', { class: 'muted', text: first ? '시험 모드라 관리자 비밀번호를 새로 정해요. (구글 시트를 연결하면 시트 "설정"의 관리자암호를 써요)' : '관리자 비밀번호를 넣어 주세요.' });
    const form = el('form', { class: 'gb-form' }, msg,
      el('div', { class: 'field' }, el('label', { for: 'ad-pw', text: first ? '새 관리자 비밀번호 (4자 이상)' : '관리자 비밀번호' }), pw),
      el('div', { class: 'row' },
        back ? el('button', { class: 'pix', type: 'button', text: '← 돌아가기', onclick: back }) : null,
        el('button', { class: 'pix primary', type: 'submit', text: '확인' })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = await busy(form.querySelector('[type=submit]'), () => store.adminCheck(pw.value));
      if (ok) { adminPw = pw.value; toast('관리자로 들어왔어요 🔑'); next(); }
      else if (ok === false) { pw.value = ''; msg.textContent = '비밀번호가 달라요. 다시 넣어 주세요.'; pw.focus(); }
    });
    openModal('🔑 관리자 확인', form);
  }

  // ---------- 게시판 목록 ----------
  const boards = [];
  let getCharacter = () => null;
  S.boards = {
    add(b) { boards.push(b); },
    get(id) { return boards.find((b) => b.id === id); },
    list() { return boards.slice(); },
    open(id, opts) { const b = S.boards.get(id); if (b) b.open(opts || {}); },
    newCount, recentCount, isFresh, newTag, markSeen,
    onBadges(fn) { onBadges = fn; },
    badgesChanged() { onBadges(); },
    setCharacterGetter(fn) { getCharacter = fn; },
    character() { return getCharacter(); },
    admin: { get pw() { return adminPw; }, ok: () => adminPw !== null, login: adminLogin }
  };
  // 창과 알림 도구 (모든 게시판·건물 틀이 함께 써요)
  S.ui = { el, toast, openModal, closeModal, setupModal, busy, when };
})();
