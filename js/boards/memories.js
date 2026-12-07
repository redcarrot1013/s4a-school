// 게시판: 휴게실 추억 게시판
// 소품(주제)마다 추억 이야기를 남겨요: 직종·이름(선택), 이야기 300자, 사진 1장(선택), 비밀번호 4자리
// 사진은 "내가 찍었거나 써도 되는 사진" + "사람이 나오지 않아요" 두 개를 체크해야 올릴 수 있고,
// 관리자가 확인한 뒤에 보여요 (그 전엔 "확인 중 🔍"). ❤️ 나도 기억나요는 한 사람이 한 번, 댓글은 150자.
(function () {
  const S = window.S4A, store = S.store, B = S.boards;
  const { el, toast, openModal, busy, when } = S.ui;
  const JOBS = ['교사', '교육행정직', '시설주무관', '교육공무직', '외부업체', '비밀'];
  const PHOTO_MAX = 640; // 사진은 긴 쪽 640칸으로 줄여서 올려요

  // 주제: 소품 5개 + 관리자가 연 추억 상자
  const topics = () => store.lounge.props.concat(store.lounge.boxes.filter((b) => b.open));
  const topicOf = (id) => topics().find((t) => t.id === id);
  // 주제를 고르면 휴게실의 그 물건이 띠용 (소품은 같은 이름, 추억 상자는 box1~3)
  function hopTopic(id) {
    const i = store.lounge.boxes.findIndex((b) => b.id === id);
    if (S._scenes) S._scenes.indoor.pick(i >= 0 ? 'box' + (i + 1) : id);
  }
  function who(e) {
    const job = e.job === '외부업체' && e.jobText ? `외부업체(${e.jobText})` : e.job === '비밀' ? '비밀 🤫' : e.job;
    return `${job || '비밀 🤫'} · ${e.name || '익명'}`;
  }
  const pwInput = (id) => el('input', { id, type: 'password', inputmode: 'numeric', pattern: '[0-9]{4}', maxlength: '4', required: '', placeholder: '숫자 4자리' });
  function fourDigits(pw) {
    if (/^\d{4}$/.test(pw.value)) return true;
    pw.setCustomValidity('숫자 4자리를 넣어 주세요'); pw.reportValidity(); pw.setCustomValidity(''); return false;
  }
  // 비밀번호로 지우기 (작은 칸이 열려요)
  function deleteBox(label, onDelete) {
    const btn = el('button', { class: 'pix small', type: 'button', 'aria-label': label, text: '🗑' });
    const box = el('form', { class: 'gb-del', hidden: '' });
    const pw = el('input', { type: 'password', inputmode: 'numeric', maxlength: '4', placeholder: '비밀번호 4자리', 'aria-label': '비밀번호 4자리' });
    box.append(pw, el('button', { class: 'pix small', type: 'submit', text: '지우기' }));
    btn.addEventListener('click', () => { box.hidden = !box.hidden; if (!box.hidden) pw.focus(); });
    box.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const ok = await busy(box.querySelector('[type=submit]'), () => onDelete(pw.value));
      if (ok === false) { pw.value = ''; pw.placeholder = '비밀번호가 달라요'; pw.focus(); }
    });
    return { btn, box };
  }

  // ---------- 목록 ----------
  let current = null; // 보고 있는 주제 (null = 전체)
  let pending = {};   // 관리자에게만: 확인 전 사진
  let pendingLoaded = false;
  async function openList(opts) {
    if (opts && 'topic' in opts) current = opts.topic || null;
    // 관리자는 확인 전 사진도 봐요 (처음 한 번만 받아 와요. 느려지지 않게)
    if (B.admin.ok() && !pendingLoaded) { pending = await loadPending(); pendingLoaded = true; }
    const t = current && topicOf(current);
    const posts = store.list('memories').filter((p) => !current || p.topic === current);
    const comments = store.list('comments');
    const fresh = B.isFresh('memories');

    // 주제 고르기
    const chips = el('div', { class: 'mem-topics', role: 'group', 'aria-label': '추억 주제' },
      el('button', { class: 'pix small', type: 'button', 'aria-pressed': String(!current), text: '전체', onclick: () => openList({ topic: null }) }),
      topics().map((x) => el('button', { class: 'pix small', type: 'button', 'aria-pressed': String(current === x.id), text: `${x.icon} ${x.name}`, onclick: () => { hopTopic(x.id); openList({ topic: x.id }); } })));

    const list = el('ul', { class: 'mem-list' });
    if (!posts.length) list.appendChild(el('li', { class: 'empty', text: t ? `아직 "${t.topic || t.name}" 추억이 없어요. 첫 이야기를 남겨 주세요!` : '아직 추억이 없어요. 소품을 누르고 첫 이야기를 남겨 주세요!' }));
    posts.forEach((p) => list.appendChild(postItem(p, comments.filter((c) => c.postId === p.id), fresh)));

    const tools = el('div', { class: 'row' },
      el('button', { class: 'pix primary', type: 'button', text: '✏️ 추억 남기기', onclick: () => openForm(current) }),
      B.admin.ok() ? null : el('button', { class: 'pix small', type: 'button', text: '🔑 관리자', onclick: () => B.admin.login(() => openList(), () => openList()) }));
    openModal(t ? `${t.icon} ${t.name} · ${t.topic || '추억'} (${posts.length})` : `📖 추억 게시판 (${posts.length})`, el('div', {},
      store.remote ? null : el('p', { class: 'muted', text: '시험 모드: 지금은 이 컴퓨터에만 저장돼요.' }),
      chips, list, tools));
    B.markSeen('memories');
  }
  async function loadPending() {
    try { return await store.pendingPhotos(B.admin.pw); } catch (e) { return {}; }
  }

  function postItem(p, cs, fresh) {
    const t = topicOf(p.topic);
    const li = el('li', { class: 'mem-item' + (fresh(p) ? ' is-new' : '') });
    const newComment = cs.some((c) => fresh(c));
    li.appendChild(el('div', { class: 'gb-who' },
      B.newTag(fresh(p)),
      newComment ? el('span', { class: 'new-tag comment', text: '💬 새 댓글' }) : null,
      t ? el('span', { class: 'mem-chip', text: `${t.icon} ${t.name}` }) : null,
      el('b', { text: who(p) }), el('span', { class: 'muted', text: ` ${when(p.at)}` })));
    li.appendChild(el('p', { class: 'mem-story', text: p.story }));

    // 사진: 확인된 것만 보여요. 관리자는 확인 전 사진을 보고 공개할 수 있어요
    if (p.photo && p.photoOk) li.appendChild(el('img', { class: 'mem-photo', src: p.photo, alt: '추억 사진', loading: 'lazy' }));
    else if (p.hasPhoto || (p.photo && !p.photoOk)) {
      const src = pending[p.id];
      if (B.admin.ok() && src) {
        const ok = el('button', { class: 'pix small primary', type: 'button', text: '✅ 사진 공개' });
        ok.addEventListener('click', async () => { if (await busy(ok, () => store.approvePhoto(B.admin.pw, p.id))) { toast('사진을 공개했어요'); delete pending[p.id]; openList(); } });
        li.appendChild(el('div', { class: 'mem-pending' }, el('img', { class: 'mem-photo', src, alt: '확인 전 사진 (관리자만 보여요)' }), el('p', { class: 'muted', text: '관리자만 보여요. 사람이 없고 써도 되는 사진이면 공개해 주세요.' }), ok));
      } else li.appendChild(el('div', { class: 'mem-wait', text: '📷 사진 확인 중 🔍 (관리자가 확인하면 보여요)' }));
    }

    // ❤️ 나도 기억나요 · 💬 댓글 · 🗑
    const likedIt = store.hasLiked('memories', p.id);
    const heart = el('button', { class: 'pix small mem-like', type: 'button', 'aria-pressed': String(likedIt), text: `${likedIt ? '❤️' : '🤍'} 나도 기억나요 ${Number(p.likes) || 0}` });
    heart.addEventListener('click', async () => {
      if (store.hasLiked('memories', p.id)) { toast('이미 눌렀어요 ❤️'); return; }
      if (await busy(heart, () => store.like('memories', p.id))) openList();
    });
    const talk = el('button', { class: 'pix small', type: 'button', 'aria-expanded': String(newComment), text: `💬 댓글 ${cs.length}` });
    const del = deleteBox('이 추억 지우기', async (pw) => { const ok = await store.remove('memories', p.id, pw); if (ok) { toast('추억을 지웠어요'); openList(); } return ok; });
    li.appendChild(el('div', { class: 'mem-bar' }, heart, talk, del.btn));
    li.appendChild(del.box);

    const thread = commentThread(p, cs, fresh);
    thread.hidden = !newComment;
    talk.addEventListener('click', () => { thread.hidden = !thread.hidden; talk.setAttribute('aria-expanded', String(!thread.hidden)); });
    li.appendChild(thread);
    return li;
  }

  // 댓글 (대댓글 없이 한 줄로)
  function commentThread(p, cs, fresh) {
    const box = el('div', { class: 'mem-thread' });
    const ul = el('ul', { class: 'mem-comments' });
    cs.slice().reverse().forEach((c) => { // 먼저 단 댓글이 위에
      const d = deleteBox('이 댓글 지우기', async (pw) => { const ok = await store.remove('comments', c.id, pw); if (ok) { toast('댓글을 지웠어요'); openList(); } return ok; });
      ul.appendChild(el('li', {},
        el('div', {}, B.newTag(fresh(c)), el('b', { text: c.name || '익명' }), el('span', { class: 'muted', text: ` ${when(c.at)}` }), d.btn),
        el('p', { text: c.text }), d.box));
    });
    const n = p.id.replace(/[^a-z0-9]/gi, '');
    const name = el('input', { id: 'cm-name-' + n, type: 'text', maxlength: '12', placeholder: '이름 (선택)', 'aria-label': '이름 (선택)' });
    const text = el('input', { id: 'cm-text-' + n, type: 'text', maxlength: '150', required: '', placeholder: '댓글 (150자)', 'aria-label': '댓글' });
    const pw = pwInput('cm-pw-' + n); pw.setAttribute('aria-label', '지울 때 쓸 비밀번호 4자리');
    const form = el('form', { class: 'mem-cform' }, name, text, pw, el('button', { class: 'pix small primary', type: 'submit', text: '댓글 달기' }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!fourDigits(pw)) return;
      if (await busy(form.querySelector('[type=submit]'), () => store.add('comments', { postId: p.id, name: name.value.trim(), text: text.value.trim() }, pw.value))) { toast('💬 댓글을 달았어요'); openList(); }
    });
    box.append(ul, form);
    return box;
  }

  // ---------- 쓰기 ----------
  function openForm(topicId) {
    const topicSel = el('select', { id: 'mm-topic', required: '' }, topics().map((x) => el('option', { value: x.id, text: `${x.icon} ${x.name} · ${x.topic || '추억'}` })));
    if (topicId && topicOf(topicId)) topicSel.value = topicId;
    const jobSel = el('select', { id: 'mm-job' }, JOBS.map((j) => el('option', { value: j, text: j === '비밀' ? '비밀 🤫' : j })));
    const jobText = el('input', { id: 'mm-jobtext', type: 'text', maxlength: '20', placeholder: '예: 급식 납품, 방과후 강사' });
    const jobTextRow = el('div', { class: 'field', hidden: '' }, el('label', { for: 'mm-jobtext', text: '어떤 일을 하세요?' }), jobText);
    jobSel.addEventListener('change', () => { jobTextRow.hidden = jobSel.value !== '외부업체'; });
    const name = el('input', { id: 'mm-name', type: 'text', maxlength: '12', placeholder: '비우면 "익명"으로 보여요' });
    const story = el('textarea', { id: 'mm-story', maxlength: '300', rows: '5', required: '', placeholder: '그때 그 시절 이야기를 들려주세요 (300자)' });
    const count = el('span', { class: 'muted', text: '0 / 300' });
    story.addEventListener('input', () => { count.textContent = `${story.value.length} / 300`; });

    // 사진 1장 (선택): 고르면 약속 두 개가 나와요
    const file = el('input', { id: 'mm-photo', type: 'file', accept: 'image/*' });
    const preview = el('img', { class: 'mem-photo', alt: '고른 사진 미리보기', hidden: '' });
    const ok1 = el('input', { id: 'mm-ok1', type: 'checkbox' }), ok2 = el('input', { id: 'mm-ok2', type: 'checkbox' });
    const promise = el('div', { class: 'mem-promise', hidden: '' },
      el('label', { for: 'mm-ok1' }, ok1, ' 내가 찍었거나, 써도 되는 사진이에요 (저작권 OK)'),
      el('label', { for: 'mm-ok2' }, ok2, ' 사람(얼굴·몸)이 나오지 않아요'),
      el('p', { class: 'muted', text: '사진은 관리자가 확인한 뒤에 보여요.' }),
      el('button', { class: 'pix small', type: 'button', text: '사진 빼기', onclick: () => { file.value = ''; photo = ''; preview.hidden = true; promise.hidden = true; } }));
    let photo = '';
    file.addEventListener('change', async () => {
      const f = file.files[0];
      if (!f) return;
      try { photo = await shrink(f); preview.src = photo; preview.hidden = false; promise.hidden = false; ok1.required = true; ok2.required = true; }
      catch (e) { toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요'); file.value = ''; }
    });
    const pw = pwInput('mm-pw');
    const form = el('form', { class: 'gb-form' },
      el('div', { class: 'field' }, el('label', { for: 'mm-topic', text: '어떤 추억인가요?' }), topicSel),
      el('div', { class: 'field' }, el('label', { for: 'mm-job', text: '직종' }), jobSel), jobTextRow,
      el('div', { class: 'field' }, el('label', { for: 'mm-name', text: '이름 (선택)' }), name),
      el('div', { class: 'field' }, el('label', { for: 'mm-story', text: '추억 이야기' }), story, count),
      el('div', { class: 'field' }, el('label', { for: 'mm-photo', text: '사진 1장 (선택)' }), file, preview, promise),
      el('div', { class: 'field' }, el('label', { for: 'mm-pw', text: '지울 때 쓸 비밀번호' }), pw),
      el('div', { class: 'row' },
        el('button', { class: 'pix', type: 'button', text: '← 추억 목록', onclick: () => openList() }),
        el('button', { class: 'pix primary', type: 'submit', text: '추억 남기기 📼' })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!fourDigits(pw)) return;
      if (photo && !(ok1.checked && ok2.checked)) { (ok1.checked ? ok2 : ok1).reportValidity(); return; }
      const ok = await busy(form.querySelector('[type=submit]'), () => store.add('memories', {
        topic: topicSel.value, job: jobSel.value, jobText: jobText.value.trim(), name: name.value.trim(), story: story.value.trim(), photo
      }, pw.value));
      if (!ok) return;
      if (photo) pendingLoaded = false; // 새 사진이 있으면 관리자 목록을 다시 받아요
      toast(photo && store.lounge.photoMode !== '바로공개' ? '📼 추억을 남겼어요!\n사진은 관리자가 확인한 뒤에 보여요' : '📼 추억을 남겼어요!');
      openList({ topic: topicSel.value });
    });
    openModal('✏️ 추억 남기기', form);
  }

  // 사진을 긴 쪽 640칸 JPEG로 줄여요 (사진 속 위치 정보 같은 것도 함께 없어져요)
  function shrink(f) {
    return new Promise((resolve, reject) => {
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => {
        const k = Math.min(1, PHOTO_MAX / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('사진을 못 열었어요')); };
      img.src = url;
    });
  }

  B.add({ id: 'memories', title: '추억 게시판', news: '📼 추억', label: '추억',
    items: () => store.list('memories').concat(store.list('comments')), open: openList });
})();
