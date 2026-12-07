// 게시판: 행정실 안내 (읽기만. 내용은 구글 시트 "행정실" 탭에서 고쳐요)
(function () {
  const S = window.S4A, store = S.store, { el, openModal } = S.ui;
  const BOX = { contract: { title: '📑 계약 서랍', box: '계약 서랍' }, cert: { title: '🪪 증명서 창구', box: '증명서 창구' } };

  function open({ box }) {
    const o = BOX[box];
    if (!o) return;
    const items = store.list('office').filter((x) => String(x.box).trim() === o.box);
    const unchecked = items.some((x) => String(x.status).trim() !== '확인 완료');
    const body = el('div', { class: 'office' },
      unchecked ? el('div', { class: 'badge' }, '⚠️ 확인 전 초안') : null,
      unchecked ? el('p', { class: 'muted', text: 'Claude가 공개 자료를 보고 만든 초안이에요. 행정실 확인 전이니 꼭 행정실에 다시 물어봐 주세요.' }) : null,
      items.length ? null : el('p', { text: '아직 내용이 없어요.' }),
      items.map((x) => el('section', { class: 'office-item' }, el('h3', { text: x.title }), el('p', { text: x.body }))));
    openModal(o.title, body);
  }

  S.boards.add({ id: 'office', title: '행정실 안내', open });
})();
