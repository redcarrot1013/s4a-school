// 게시판: 복도 공지사항 (누구나 읽고, 관리자만 쓰고 지워요)
// 관리자 비밀번호: 구글 시트 "설정" 탭의 관리자암호 (시험 모드에선 처음 넣은 암호)
(function () {
  const S = window.S4A, store = S.store, B = S.boards;
  const { el, toast, openModal, busy, when } = S.ui;
  let adminPw = null; // 페이지를 연 동안만 기억
  const adminOk = () => adminPw !== null;

  function openList() {
    const all = store.list('notice');
    const list = el('ul', { class: 'gb-list notice-list' });
    if (!all.length) list.appendChild(el('li', { class: 'empty', text: '아직 공지가 없어요.' }));
    const fresh = B.isFresh('notice');
    all.forEach((n) => {
      const li = el('li', { class: fresh(n) ? 'is-new' : '' }, el('div', { class: 'gb-text' },
        el('div', { class: 'gb-who' }, B.newTag(fresh(n)), el('b', { text: n.title }), el('span', { class: 'muted', text: ` ${when(n.at)}` })),
        el('p', { text: n.body })));
      if (adminOk()) {
        const b = el('button', { class: 'pix small', type: 'button', 'aria-label': '이 공지 지우기', text: '🗑' });
        b.addEventListener('click', async () => {
          if (!confirm(`"${n.title}" 공지를 지울까요?`)) return;
          if (await busy(b, () => store.remove('notice', n.id, adminPw))) { toast('공지를 지웠어요'); B.badgesChanged(); openList(); }
        });
        li.appendChild(b);
      }
      list.appendChild(li);
    });
    const tools = el('div', { class: 'row' });
    if (adminOk()) tools.appendChild(el('button', { class: 'pix primary', type: 'button', text: '✏️ 공지 쓰기', onclick: openForm }));
    else tools.appendChild(el('button', { class: 'pix', type: 'button', text: '🔑 관리자 글쓰기', onclick: openAdminLogin }));
    openModal(`📌 공지사항 (${all.length})`, el('div', {}, list, tools));
    B.markSeen('notice');
  }
  function openAdminLogin() {
    const first = store.adminIsNew();
    const pw = el('input', { id: 'ad-pw', type: 'password', required: '', minlength: '4', autocomplete: 'off' });
    const msg = el('p', { class: 'muted', text: first ? '시험 모드라 관리자 비밀번호를 새로 정해요. (구글 시트를 연결하면 시트 "설정"의 관리자암호를 써요)' : '관리자 비밀번호를 넣어 주세요.' });
    const form = el('form', { class: 'gb-form' }, msg,
      el('div', { class: 'field' }, el('label', { for: 'ad-pw', text: first ? '새 관리자 비밀번호 (4자 이상)' : '관리자 비밀번호' }), pw),
      el('div', { class: 'row' },
        el('button', { class: 'pix', type: 'button', text: '← 공지 목록', onclick: openList }),
        el('button', { class: 'pix primary', type: 'submit', text: '확인' })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = await busy(form.querySelector('[type=submit]'), () => store.adminCheck(pw.value));
      if (ok) { adminPw = pw.value; toast('관리자로 들어왔어요 🔑'); openForm(); }
      else if (ok === false) { pw.value = ''; msg.textContent = '비밀번호가 달라요. 다시 넣어 주세요.'; pw.focus(); }
    });
    openModal('🔑 관리자 확인', form);
  }
  function openForm() {
    const title = el('input', { id: 'nt-title', type: 'text', maxlength: '40', required: '' });
    const body = el('textarea', { id: 'nt-body', maxlength: '1000', rows: '5', required: '' });
    const form = el('form', { class: 'gb-form' },
      el('div', { class: 'field' }, el('label', { for: 'nt-title', text: '제목' }), title),
      el('div', { class: 'field' }, el('label', { for: 'nt-body', text: '내용' }), body),
      el('div', { class: 'row' },
        el('button', { class: 'pix', type: 'button', text: '← 공지 목록', onclick: openList }),
        el('button', { class: 'pix primary', type: 'submit', text: '공지 올리기 📌' })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!await busy(form.querySelector('[type=submit]'), () => store.add('notice', { title: title.value.trim(), body: body.value.trim() }, adminPw))) return;
      toast('📌 공지를 올렸어요!'); openList();
    });
    openModal('✏️ 공지 쓰기', form);
  }

  B.add({ id: 'notice', title: '공지사항', news: '📌 공지사항', label: '공지', open: openList });
})();
