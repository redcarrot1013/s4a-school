// 게시판: 카페 방명록 (음료 고르기 → 방명록 쓰기 / 보기·비밀번호로 지우기)
(function () {
  const S = window.S4A, store = S.store, B = S.boards;
  const { el, toast, openModal, busy, when } = S.ui;
  const JOBS = ['교사', '교육행정직', '시설주무관', '교육공무직', '외부업체', '비밀'];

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
    const ch = B.character();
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
      const ok = await busy(form.querySelector('[type=submit]'), () => store.add('guestbook', {
        char: ch ? ch.id : 'bear', drink: drink.id, job: jobSel.value, jobText: jobText.value.trim(),
        name: name.value.trim(), msg: msg.value.trim()
      }, pw.value));
      if (!ok) return;
      toast('☕ 방명록을 남겼어요!');
      openList();
    });
    openModal(`☕ ${drink.name} 한 잔 하며 방명록 쓰기`, form);
  }

  function who(e) {
    const job = e.job === '외부업체' && e.jobText ? `외부업체(${e.jobText})` : e.job === '비밀' ? '비밀 🤫' : e.job;
    return `${job} · ${e.name || '익명'}`;
  }
  function openList() {
    const all = store.list('guestbook');
    const list = el('ul', { class: 'gb-list' });
    if (!all.length) list.appendChild(el('li', { class: 'empty', text: '아직 방명록이 없어요. 카운터에서 음료를 골라 첫 글을 남겨 보세요!' }));
    const fresh = B.isFresh('guestbook');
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
        const ok = await busy(delBox.querySelector('[type=submit]'), () => store.remove('guestbook', e.id, pw.value));
        if (ok) { toast('글을 지웠어요'); openList(); }
        else if (ok === false) { pw.value = ''; pw.placeholder = '비밀번호가 달라요'; pw.focus(); }
      });
      list.appendChild(el('li', { class: fresh(e) ? 'is-new' : '' },
        icons,
        el('div', { class: 'gb-text' },
          el('div', { class: 'gb-who' }, B.newTag(fresh(e)), el('b', { text: who(e) }), el('span', { class: 'muted', text: ` ${dr.name} · ${when(e.at)}` })),
          el('p', { text: e.msg }),
          delBox),
        del));
    });
    openModal(`📖 S4A 카페 방명록 (${all.length})`, el('div', {},
      store.remote ? null : el('p', { class: 'muted', text: '시험 모드: 지금은 이 컴퓨터에만 저장돼요. 구글 시트를 연결하면 모두가 함께 봐요.' }),
      list,
      el('div', { class: 'row' }, el('button', { class: 'pix primary', type: 'button', onclick: openMenu, text: '☕ 음료 고르고 방명록 쓰기' }))));
    B.markSeen('guestbook');
  }

  B.add({ id: 'guestbook', title: '방명록', news: '☕ 방명록', label: '방명록', open: (o) => (o.view === 'menu' ? openMenu() : openList()) });
})();
