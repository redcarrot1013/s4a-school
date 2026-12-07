// 데이터 창고: 구글 시트(연결됐을 때) 또는 이 컴퓨터(시험 모드)
(function () {
  const S = window.S4A;
  const URL_ = (S.CONFIG && S.CONFIG.SHEET_URL || '').trim();
  const PW_KEY = 's4a-entry';

  // 시험 모드·시트 연결 전에 보이는 행정실 초안 (시트 "행정실" 탭과 같은 내용)
  const OFFICE_DRAFT = [
    ['계약 서랍', '먼저 알아 두기', '학교 계약은 지방계약법(지방자치단체를 당사자로 하는 계약에 관한 법률)과 교육청 지침을 따라요. 금액과 종류에 따라 방법이 달라지니, 진행 전에 행정실과 먼저 상의해 주세요.'],
    ['계약 서랍', '진행 순서', '① 필요한 물품·용역 정하기 → ② 품의(내부 결재) → ③ 견적 받기 → ④ 계약 → ⑤ 납품·검수 → ⑥ 대금 지급'],
    ['계약 서랍', '소액 수의계약', '추정가격 2천만 원 이하는 1인 견적으로 수의계약이 가능해요. 여성기업·장애인기업 등은 5천만 원 이하까지 가능한 경우가 있어요. 보통 학교장터(S2B, www.s2b.kr)를 이용해요.'],
    ['계약 서랍', '준비할 것', '품의서, 견적서(또는 학교장터 견적 요청), 사업자등록증 등 업체 서류. 계약 종류에 따라 추가 서류가 있을 수 있어요.'],
    ['계약 서랍', '문의', '우리 학교 행정실 계약 담당자'],
    ['증명서 창구', '어디서 받나요', '근무했던 학교(기관)에서 발급해요. 먼저 그 학교 행정실에 발급할 수 있는지 물어봐 주세요. 나이스·정부24 온라인 발급이 되는 경우도 있으니 행정실에 함께 물어봐 주세요.'],
    ['증명서 창구', '준비할 것', '본인: 신분증 / 대리인: 위임장 + 위임하는 사람과 받는 사람의 신분증'],
    ['증명서 창구', '순서', '① 신청(방문 전 예약하면 빨라요) → ② 증명서 작성 → ③ 방문해서 받기'],
    ['증명서 창구', '문의', '우리 학교 행정실 / 경남교육청 민원공감마루 055-268-1365']
  ].map(([box, title, body]) => ({ box, title, body, status: '확인 전' }));

  // 휴게실 추억 소품 5개와 추억 상자 3개 (시트 "휴게실소품" 탭에서 이름·주제를 고치고, 상자를 열어요)
  const LOUNGE_DRAFT = {
    props: [
      { id: 'radio', icon: '📼', name: '카세트 라디오', topic: '그 시절 노래' },
      { id: 'lunchbox', icon: '🍱', name: '양은 도시락통', topic: '급식·간식' },
      { id: 'flags', icon: '🚩', name: '운동회 만국기', topic: '운동회·소풍·수학여행' },
      { id: 'pager', icon: '📟', name: '삐삐·폴더폰', topic: '학교생활' },
      { id: 'mailbox', icon: '✉️', name: '빨간 우체통', topic: '편지' }
    ],
    boxes: [1, 2, 3].map((n) => ({ id: 'box' + n, icon: '🎁', name: '추억 상자 ' + n, topic: '', open: false })),
    photoMode: '관리자확인' // 또는 '바로공개'
  };

  let data = { motto: '케세라세라', guestbook: [], notices: [], office: OFFICE_DRAFT, visits: { today: 0, total: 0 },
    memories: [], comments: [], requests: [], lounge: LOUNGE_DRAFT };
  const listeners = [];
  const emit = () => listeners.forEach((fn) => fn());
  function take(d) {
    data = {
      motto: d.motto || '케세라세라',
      guestbook: d.guestbook || [], notices: d.notices || [],
      office: d.office && d.office.length ? d.office : OFFICE_DRAFT,
      visits: d.visits || { today: 0, total: 0 },
      memories: d.memories || [], comments: d.comments || [], requests: d.requests || [],
      lounge: {
        props: d.lounge && d.lounge.props && d.lounge.props.length ? d.lounge.props : LOUNGE_DRAFT.props,
        boxes: d.lounge && d.lounge.boxes && d.lounge.boxes.length ? d.lounge.boxes : LOUNGE_DRAFT.boxes,
        photoMode: (d.lounge && d.lounge.photoMode) || LOUNGE_DRAFT.photoMode
      }
    };
    emit();
  }

  // ---------- 구글 시트 ----------
  async function get(pw) {
    const r = await fetch(`${URL_}?pw=${encodeURIComponent(pw)}&t=${Date.now()}`);
    return r.json();
  }
  async function post(body) {
    const r = await fetch(URL_, { method: 'POST', body: JSON.stringify(Object.assign({ pw: localStorage.getItem(PW_KEY) || '' }, body)) });
    const d = await r.json();
    if (d.ok) take(d);
    return d;
  }

  // ---------- 이 컴퓨터 (시험 모드) ----------
  const L = {
    read(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } },
    write(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
    load() {
      take({ motto: '케세라세라', guestbook: L.read('s4a-guestbook', []), notices: L.read('s4a-notices', []), office: OFFICE_DRAFT, visits: L.read('s4a-visits', {}),
        memories: L.read('s4a-memories', []), comments: L.read('s4a-comments', []), requests: L.read('s4a-requests', []), lounge: L.read('s4a-lounge', null) });
    }
  };
  async function hash(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const now = () => new Date().toISOString();
  const pwOf = (pw) => hash('s4a-guestbook:' + pw); // 글쓴이 비밀번호는 암호로만 오가요
  // 시험 모드에서 한 줄 더하기·지우기
  function localAdd(key, item) { const all = L.read(key, []); all.unshift(item); L.write(key, all); L.load(); return true; }
  function localRemove(key, id, pwHash) {
    const all = L.read(key, []), i = all.findIndex((e) => e.id === id);
    if (i < 0 || (pwHash !== undefined && all[i].pw !== pwHash)) return false;
    all.splice(i, 1); L.write(key, all); return true;
  }
  // 나도 기억나요·나도 원해요: 한 사람이 한 번만 (이 브라우저가 기억해요)
  const LIKED_KEY = 's4a-liked';
  const liked = () => L.read(LIKED_KEY, {});
  // 화면에 보이는 글에서 비밀번호 칸은 빼요
  // 확인 전 사진은 주소도 감춰요 (hasPhoto로 '확인 중'만 보여요)
  const strip = (arr) => arr.map((e) => {
    const o = Object.assign({}, e); delete o.pw;
    if (o.photo && !o.photoOk) { o.hasPhoto = true; o.photo = ''; }
    return o;
  });

  const store = {
    remote: !!URL_,
    get motto() { return data.motto; },
    get visits() { return data.visits; },
    onChange(fn) { listeners.push(fn); },
    hash,

    // 시작: 시트 모드면 저장된 입장암호로 불러와요. 암호가 없거나 틀리면 'password'
    async start() {
      if (!URL_) { L.load(); return 'ok'; }
      const pw = localStorage.getItem(PW_KEY);
      if (!pw) return 'password';
      return store.login(pw);
    },
    async login(pw) {
      try {
        const d = await get(pw);
        if (!d.ok) { localStorage.removeItem(PW_KEY); return 'password'; }
        localStorage.setItem(PW_KEY, pw); take(d); return 'ok';
      } catch (e) { return 'offline'; }
    },
    async refresh() {
      if (!URL_) { L.load(); return; }
      try { const d = await get(localStorage.getItem(PW_KEY) || ''); if (d.ok) take(d); } catch (e) { /* 잠깐 연결이 안 되면 다음에 다시 */ }
    },
    async visit() {
      if (URL_) { try { await post({ action: 'visit' }); } catch (e) {} return; }
      const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
      const c = L.read('s4a-visits', {});
      if (c.day !== day) { c.day = day; c.today = 0; }
      c.today = (c.today || 0) + 1; c.total = (c.total || 0) + 1;
      L.write('s4a-visits', c); L.load();
    },
    // ---------- 게시판 공용: list / add / remove ----------
    // board: 'guestbook'(방명록, 글쓴이 비밀번호) · 'notice'(공지, 관리자 비밀번호) · 'office'(행정실 안내, 읽기만)
    list(board) {
      return { guestbook: data.guestbook, notice: data.notices, office: data.office,
        memories: strip(data.memories), comments: strip(data.comments), requests: data.requests }[board] || [];
    },
    // 휴게실 소품·추억 상자·사진 확인 방식
    get lounge() { return data.lounge; },
    async add(board, item, pw) {
      if (board === 'guestbook') {
        const pwHash = await hash('s4a-guestbook:' + pw);
        if (URL_) return (await post({ action: 'guestbook.add', entry: item, pwHash })).ok;
        const all = L.read('s4a-guestbook', []);
        all.unshift(Object.assign({ id: newId(), at: new Date().toISOString(), pw: pwHash }, item));
        L.write('s4a-guestbook', all); L.load(); return true;
      }
      if (board === 'notice') {
        if (URL_) return (await post({ action: 'notice.add', adminPw: pw, title: item.title, body: item.body })).ok;
        const all = L.read('s4a-notices', []);
        all.unshift({ id: newId(), title: item.title, body: item.body, at: new Date().toISOString() });
        L.write('s4a-notices', all); L.load(); return true;
      }
      if (board === 'memories') {
        // 사진은 관리자가 확인한 뒤에 보여요 (설정 "사진확인방식"이 바로공개면 바로)
        const pwHash = await pwOf(pw);
        if (URL_) return (await post({ action: 'memory.add', entry: item, pwHash })).ok;
        const photoOk = !item.photo || data.lounge.photoMode === '바로공개';
        return localAdd('s4a-memories', Object.assign({ id: newId(), at: now(), pw: pwHash, likes: 0, photoOk }, item));
      }
      if (board === 'comments') {
        const pwHash = await pwOf(pw);
        if (URL_) return (await post({ action: 'comment.add', entry: item, pwHash })).ok;
        return localAdd('s4a-comments', Object.assign({ id: newId(), at: now(), pw: pwHash }, item));
      }
      if (board === 'requests') {
        if (URL_) return (await post({ action: 'request.add', entry: item })).ok;
        return localAdd('s4a-requests', Object.assign({ id: newId(), at: now(), likes: 0 }, item));
      }
      throw new Error('쓸 수 없는 게시판: ' + board);
    },
    async remove(board, id, pw) {
      if (board === 'guestbook') {
        const pwHash = await hash('s4a-guestbook:' + pw);
        if (URL_) return (await post({ action: 'guestbook.delete', id, pwHash })).ok;
        const all = L.read('s4a-guestbook', []), i = all.findIndex((e) => e.id === id);
        if (i < 0 || all[i].pw !== pwHash) return false;
        all.splice(i, 1); L.write('s4a-guestbook', all); L.load(); return true;
      }
      if (board === 'notice') {
        if (URL_) return (await post({ action: 'notice.delete', adminPw: pw, id })).ok;
        L.write('s4a-notices', L.read('s4a-notices', []).filter((n) => n.id !== id)); L.load(); return true;
      }
      if (board === 'memories' || board === 'comments') {
        const pwHash = await pwOf(pw);
        if (URL_) return (await post({ action: board === 'memories' ? 'memory.delete' : 'comment.delete', id, pwHash })).ok;
        if (!localRemove('s4a-' + board, id, pwHash)) return false;
        if (board === 'memories') L.write('s4a-comments', L.read('s4a-comments', []).filter((c) => c.postId !== id)); // 그 글의 댓글도 함께
        L.load(); return true;
      }
      if (board === 'requests') { // 관리자만
        if (URL_) return (await post({ action: 'request.delete', adminPw: pw, id })).ok;
        localRemove('s4a-requests', id); L.load(); return true;
      }
      throw new Error('지울 수 없는 게시판: ' + board);
    },
    // ❤️ 나도 기억나요 / 👍 나도 원해요
    hasLiked(board, id) { return (liked()[board] || []).includes(id); },
    async like(board, id) {
      if (store.hasLiked(board, id)) return false;
      if (URL_) { if (!(await post({ action: 'like', board, id })).ok) return false; }
      else {
        const key = 's4a-' + board, all = L.read(key, []), e = all.find((x) => x.id === id);
        if (!e) return false;
        e.likes = (Number(e.likes) || 0) + 1; L.write(key, all); L.load();
      }
      const l = liked(); (l[board] = l[board] || []).push(id); L.write(LIKED_KEY, l);
      return true;
    },
    // 관리자: 확인 전 사진 보기 { 글id: 사진 }
    async pendingPhotos(adminPw) {
      if (URL_) { const d = await post({ action: 'photo.pending', adminPw }); return d.ok ? d.pending || {} : {}; }
      const out = {}; data.memories.forEach((e) => { if (e.photo && !e.photoOk) out[e.id] = e.photo; }); return out;
    },
    // 관리자: 사진 공개
    async approvePhoto(adminPw, id) {
      if (URL_) return (await post({ action: 'photo.approve', adminPw, id })).ok;
      const all = L.read('s4a-memories', []), e = all.find((x) => x.id === id);
      if (e) { e.photoOk = true; L.write('s4a-memories', all); L.load(); }
      return true;
    },
    // 관리자: 시트 모드는 시트 "설정"의 관리자암호, 시험 모드는 처음 넣은 암호
    adminIsNew() { return !URL_ && !localStorage.getItem('s4a-admin-pw'); },
    async adminCheck(adminPw) {
      if (URL_) return (await post({ action: 'admin.check', adminPw })).ok;
      const h = await hash('admin:' + adminPw);
      if (!localStorage.getItem('s4a-admin-pw')) localStorage.setItem('s4a-admin-pw', h);
      return localStorage.getItem('s4a-admin-pw') === h;
    }
  };
  S.store = store;
})();
