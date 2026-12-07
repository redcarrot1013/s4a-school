// 게시판: 휴게실 소품 요청함
// "이런 소품도 있었으면!" 하고 요청하고, 다른 사람은 👍 나도 원해요 (한 사람이 한 번).
// 관리자가 골라서 시트에서 선반의 추억 상자를 열어 줘요.
(function () {
  const S = window.S4A, store = S.store, B = S.boards;
  const { el, toast, openModal, busy, when } = S.ui;

  function openList() {
    const all = store.list('requests').slice().sort((a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0) || (a.at < b.at ? 1 : -1));
    const fresh = B.isFresh('requests');
    const list = el('ul', { class: 'gb-list' });
    if (!all.length) list.appendChild(el('li', { class: 'empty', text: '아직 요청이 없어요. 휴게실에 있었으면 하는 옛날 소품을 알려 주세요!' }));
    all.forEach((r) => {
      const mine = store.hasLiked('requests', r.id);
      const up = el('button', { class: 'pix small', type: 'button', 'aria-pressed': String(mine), text: `👍 나도 원해요 ${Number(r.likes) || 0}` });
      up.addEventListener('click', async () => {
        if (store.hasLiked('requests', r.id)) { toast('이미 눌렀어요 👍'); return; }
        if (await busy(up, () => store.like('requests', r.id))) openList();
      });
      const li = el('li', { class: fresh(r) ? 'is-new' : '' },
        el('div', { class: 'gb-text' },
          el('div', { class: 'gb-who' }, B.newTag(fresh(r)), el('b', { text: r.name }), el('span', { class: 'muted', text: ` ${when(r.at)}` })),
          r.why ? el('p', { text: r.why }) : null,
          el('div', { class: 'row' }, up)));
      if (B.admin.ok()) {
        const del = el('button', { class: 'pix small', type: 'button', 'aria-label': '이 요청 지우기', text: '🗑' });
        del.addEventListener('click', async () => {
          if (!confirm(`"${r.name}" 요청을 지울까요?`)) return;
          if (await busy(del, () => store.remove('requests', r.id, B.admin.pw))) { toast('요청을 지웠어요'); openList(); }
        });
        li.appendChild(del);
      }
      list.appendChild(li);
    });
    const tools = el('div', { class: 'row' },
      el('button', { class: 'pix primary', type: 'button', text: '📮 소품 요청하기', onclick: openForm }),
      B.admin.ok() ? null : el('button', { class: 'pix small', type: 'button', text: '🔑 관리자', onclick: () => B.admin.login(openList, openList) }));
    openModal(`📮 소품 요청함 (${all.length})`, el('div', {},
      el('p', { class: 'lead', text: '많이 원하는 소품은 관리자가 골라서 선반의 🎁 추억 상자에 넣어 줘요.' }), list, tools));
    B.markSeen('requests');
  }
  function openForm() {
    const name = el('input', { id: 'rq-name', type: 'text', maxlength: '20', required: '', placeholder: '예: 난로 위 양은 도시락, 롤러스케이트' });
    const why = el('textarea', { id: 'rq-why', maxlength: '100', rows: '3', placeholder: '어떤 추억이 떠오르나요? (선택, 100자)' });
    const form = el('form', { class: 'gb-form' },
      el('div', { class: 'field' }, el('label', { for: 'rq-name', text: '있었으면 하는 소품' }), name),
      el('div', { class: 'field' }, el('label', { for: 'rq-why', text: '떠오르는 추억' }), why),
      el('div', { class: 'row' },
        el('button', { class: 'pix', type: 'button', text: '← 요청 목록', onclick: openList }),
        el('button', { class: 'pix primary', type: 'submit', text: '요청하기 📮' })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!await busy(form.querySelector('[type=submit]'), () => store.add('requests', { name: name.value.trim(), why: why.value.trim() }))) return;
      toast('📮 요청을 넣었어요!'); openList();
    });
    openModal('📮 소품 요청하기', form);
  }

  B.add({ id: 'requests', title: '소품 요청함', label: '소품 요청', open: openList });
})();
