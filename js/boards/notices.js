// 게시판: 복도 공지사항 (누구나 읽고, 관리자만 쓰고 지워요)
// 관리자 확인은 게시판 공용(board.js)
(function () {
  const S = window.S4A, store = S.store, B = S.boards;
  const { el, toast, openModal, busy, when } = S.ui;
  const adminOk = () => B.admin.ok();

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
          if (await busy(b, () => store.remove('notice', n.id, B.admin.pw))) { toast('공지를 지웠어요'); B.badgesChanged(); openList(); }
        });
        li.appendChild(b);
      }
      list.appendChild(li);
    });
    const tools = el('div', { class: 'row' });
    if (adminOk()) tools.appendChild(el('button', { class: 'pix primary', type: 'button', text: '✏️ 공지 쓰기', onclick: openForm }));
    else tools.appendChild(el('button', { class: 'pix', type: 'button', text: '🔑 관리자 글쓰기', onclick: () => B.admin.login(openForm, openList) }));
    openModal(`📌 공지사항 (${all.length})`, el('div', {}, list, tools));
    B.markSeen('notice');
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
      if (!await busy(form.querySelector('[type=submit]'), () => store.add('notice', { title: title.value.trim(), body: body.value.trim() }, B.admin.pw))) return;
      toast('📌 공지를 올렸어요!'); openList();
    });
    openModal('✏️ 공지 쓰기', form);
  }

  B.add({ id: 'notice', title: '공지사항', news: '📌 공지사항', label: '공지', open: openList });
})();
