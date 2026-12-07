/**
 * S4A 학교 미니홈피 — 구글 시트 연결 프로그램 (Apps Script)
 *
 * 처음 한 번만 (또는 이 글을 새로 바꿨을 때):
 *  1) 구글 시트 메뉴 [확장 프로그램] → [Apps Script] 를 열고, 이 글 전체를 붙여넣고 저장
 *  2) 위쪽에서 함수 "setup" 을 고르고 [실행] → 권한 허용 → 시트에 빠진 탭들이 생겨요 (있던 내용은 그대로)
 *  3) "설정" 탭에서 입장암호·관리자암호를 바꿔 주세요
 *  4) [배포] → 처음이면 [새 배포], 바꿨으면 [배포 관리] → 연필 → 버전 "새 버전" → 배포
 *
 * 게시판(시트 탭)은 아래 BOARDS 한 곳에서 정해요: 탭 이름, 칸, 누가 쓰고 지우는지.
 * 관리자가 글을 지우려면 시트에서 그 줄을 지우면 돼요.
 * 추억 사진은 구글 드라이브 "S4A 추억 사진" 폴더에 비공개로 저장되고,
 * 관리자가 공개하면(홈페이지에서 ✅ 또는 시트 "사진확인" 칸에 O) 링크가 있는 사람만 볼 수 있게 바뀌어요.
 */

// ---------- 게시판 목록: [시트 칸 이름, 홈페이지 이름, 최대 글자 수] ----------
const BOARDS = {
  guestbook: { sheet: '방명록', write: 'everyone', remove: 'password', need: ['msg'], columns: [
    ['id', 'id'], ['시간', 'at'], ['캐릭터', 'char', 20], ['음료', 'drink', 20], ['직종', 'job', 20], ['직종(직접 입력)', 'jobText', 20],
    ['이름', 'name', 12], ['내용', 'msg', 200], ['비밀번호(암호화)', 'pw']] },
  notice: { sheet: '공지사항', write: 'admin', remove: 'admin', need: ['title', 'body'], columns: [
    ['id', 'id'], ['시간', 'at'], ['제목', 'title', 40], ['내용', 'body', 1000]] },
  memories: { sheet: '추억', write: 'everyone', remove: 'password', need: ['topic', 'story'], columns: [
    ['id', 'id'], ['시간', 'at'], ['소품', 'topic', 20], ['직종', 'job', 20], ['직종(직접 입력)', 'jobText', 20], ['이름', 'name', 12],
    ['이야기', 'story', 300], ['사진 파일', 'photoFile'], ['사진확인', 'photoState'], ['나도 기억나요', 'likes'], ['비밀번호(암호화)', 'pw']] },
  comments: { sheet: '댓글', write: 'everyone', remove: 'password', need: ['postId', 'text'], columns: [
    ['id', 'id'], ['시간', 'at'], ['추억 id', 'postId', 40], ['이름', 'name', 12], ['내용', 'text', 150], ['비밀번호(암호화)', 'pw']] },
  requests: { sheet: '소품요청', write: 'everyone', remove: 'admin', need: ['name'], columns: [
    ['id', 'id'], ['시간', 'at'], ['소품', 'name', 20], ['떠오르는 추억', 'why', 100], ['나도 원해요', 'likes']] }
};

// 게시판이 아닌 탭
const TABS = {
  설정: ['항목', '값', '설명'],
  행정실: ['칸', '소제목', '내용', '상태'],
  방문자: ['날짜', '방문 수'],
  휴게실소품: ['id', '아이콘', '이름', '주제', '열기 (추억 상자만: O)']
};
Object.keys(BOARDS).forEach((k) => { TABS[BOARDS[k].sheet] = BOARDS[k].columns.map((c) => c[0]); });

const DEFAULT_SETTINGS = [
  ['입장암호', 's4a', '홈페이지에 들어올 때 넣는 암호 (바꿔 주세요)'],
  ['관리자암호', 'admin-바꿔주세요', '공지 쓰기·사진 공개·요청 지우기 때 넣는 암호 (꼭 바꿔 주세요)'],
  ['오늘의한마디', '케세라세라', '프로필에 보이는 한마디'],
  ['사진확인방식', '관리자확인', '관리자확인: 관리자가 확인한 뒤 공개 / 바로공개: 올리자마자 공개']
];

const OFFICE_DRAFT = [
  ['계약 서랍', '먼저 알아 두기', '학교 계약은 지방계약법(지방자치단체를 당사자로 하는 계약에 관한 법률)과 교육청 지침을 따라요. 금액과 종류에 따라 방법이 달라지니, 진행 전에 행정실과 먼저 상의해 주세요.', '확인 전'],
  ['계약 서랍', '진행 순서', '① 필요한 물품·용역 정하기 → ② 품의(내부 결재) → ③ 견적 받기 → ④ 계약 → ⑤ 납품·검수 → ⑥ 대금 지급', '확인 전'],
  ['계약 서랍', '소액 수의계약', '추정가격 2천만 원 이하는 1인 견적으로 수의계약이 가능해요. 여성기업·장애인기업 등은 5천만 원 이하까지 가능한 경우가 있어요. 보통 학교장터(S2B, www.s2b.kr)를 이용해요.', '확인 전'],
  ['계약 서랍', '준비할 것', '품의서, 견적서(또는 학교장터 견적 요청), 사업자등록증 등 업체 서류. 계약 종류에 따라 추가 서류가 있을 수 있어요.', '확인 전'],
  ['계약 서랍', '문의', '우리 학교 행정실 계약 담당자', '확인 전'],
  ['증명서 창구', '어디서 받나요', '근무했던 학교(기관)에서 발급해요. 먼저 그 학교 행정실에 발급할 수 있는지 물어봐 주세요. 나이스·정부24 온라인 발급이 되는 경우도 있으니 행정실에 함께 물어봐 주세요.', '확인 전'],
  ['증명서 창구', '준비할 것', '본인: 신분증 / 대리인: 위임장 + 위임하는 사람과 받는 사람의 신분증', '확인 전'],
  ['증명서 창구', '순서', '① 신청(방문 전 예약하면 빨라요) → ② 증명서 작성 → ③ 방문해서 받기', '확인 전'],
  ['증명서 창구', '문의', '우리 학교 행정실 / 경남교육청 민원공감마루 055-268-1365', '확인 전']
];

const LOUNGE_DRAFT = [
  ['radio', '📼', '카세트 라디오', '그 시절 노래', ''],
  ['lunchbox', '🍱', '양은 도시락통', '급식·간식', ''],
  ['flags', '🚩', '운동회 만국기', '운동회·소풍·수학여행', ''],
  ['pager', '📟', '삐삐·폴더폰', '학교생활', ''],
  ['mailbox', '✉️', '빨간 우체통', '편지', ''],
  ['box1', '🎁', '추억 상자 1', '', ''],
  ['box2', '🎁', '추억 상자 2', '', ''],
  ['box3', '🎁', '추억 상자 3', '', '']
];

// 처음 한 번 + 이 글을 바꿀 때마다: 빠진 탭·설정만 더해요 (있던 내용은 그대로)
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach((name) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(TABS[name]);
      sh.getRange(1, 1, 1, TABS[name].length).setFontWeight('bold').setBackground('#e4dcff');
      sh.setFrozenRows(1);
    }
  });
  const set = ss.getSheetByName('설정'), have = rows('설정').map((r) => String(r[0]).trim());
  DEFAULT_SETTINGS.forEach((r) => { if (!have.includes(r[0])) set.appendRow(r); });
  const off = ss.getSheetByName('행정실');
  if (off.getLastRow() === 1) OFFICE_DRAFT.forEach((r) => off.appendRow(r));
  const lounge = ss.getSheetByName('휴게실소품');
  if (lounge.getLastRow() === 1) LOUNGE_DRAFT.forEach((r) => lounge.appendRow(r));
  const first = ss.getSheets()[0];
  if (first.getName() === '시트1' && first.getLastRow() === 0) ss.deleteSheet(first);
  photoFolder(); // 사진 폴더도 미리 만들고 드라이브 권한을 받아 둬요
}

// ---------- 도우미 ----------
function sheet(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function rows(name) {
  const sh = sheet(name), n = sh ? sh.getLastRow() : 0;
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, TABS[name].length).getValues();
}
function setting(key) {
  const r = rows('설정').find((x) => String(x[0]).trim() === key);
  return r ? String(r[1]).trim() : '';
}
function json(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function iso(v) { return v instanceof Date ? v.toISOString() : String(v); }
function today() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); }
function clip(v, n) { return String(v == null ? '' : v).slice(0, n); }
// 시트에서 =, +, -, @ 로 시작하면 수식이 되니 앞에 ' 를 붙여요
function safe(v) { const s = String(v == null ? '' : v); return /^[=+\-@]/.test(s) ? "'" + s : s; }
const isHash = (h) => /^[0-9a-f]{64}$/.test(String(h));
const isAdmin = (b) => b.adminPw === setting('관리자암호');
const col = (board, key) => BOARDS[board].columns.findIndex((c) => c[1] === key);

// ---------- 게시판 공용: 읽기·더하기·찾기·지우기 ----------
function boardRows(board) {
  const B = BOARDS[board];
  return rows(B.sheet).filter((r) => r[0]).map((r) => {
    const o = {};
    B.columns.forEach((c, i) => { o[c[1]] = c[1] === 'at' ? iso(r[i]) : r[i]; });
    o.id = String(o.id);
    return o;
  });
}
function addRow(board, entry, extra) {
  const B = BOARDS[board];
  sheet(B.sheet).appendRow(B.columns.map((c) => (c[1] in extra ? extra[c[1]] : c[2] ? safe(clip(entry[c[1]], c[2])) : '')));
}
function findRow(board, id) { return rows(BOARDS[board].sheet).findIndex((r) => String(r[0]) === String(id)); }
function deleteRow(board, i) { sheet(BOARDS[board].sheet).deleteRow(i + 2); }
function setCell(board, i, key, v) { sheet(BOARDS[board].sheet).getRange(i + 2, col(board, key) + 1).setValue(v); }
// 비밀번호(암호화)로 지울 수 있나요
function pwOk(board, i, pwHash) { return i >= 0 && isHash(pwHash) && String(rows(BOARDS[board].sheet)[i][col(board, 'pw')]) === String(pwHash); }
// 홈페이지로 보낼 때는 비밀번호 칸을 빼요
function view(o) { const v = Object.assign({}, o); delete v.pw; return v; }

// ---------- 추억 사진 (구글 드라이브) ----------
function photoFolder() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('photoFolder');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* 지워졌으면 다시 만들어요 */ } }
  const f = DriveApp.createFolder('S4A 추억 사진');
  props.setProperty('photoFolder', f.getId());
  return f;
}
const photoUrl = (fileId) => `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
const approved = (state) => ['O', 'o', '공개'].includes(String(state).trim());
function sharePhoto(fileId) { DriveApp.getFileById(fileId).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
function savePhoto(dataUrl, name) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!m || m[1].length > 1500000) return null; // 홈페이지가 640칸 JPEG로 줄여서 보내요
  return photoFolder().createFile(Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', name + '.jpg')).getId();
}
// 관리자가 시트 "사진확인" 칸에 O를 적었으면, 그 사진을 공개로 바꾸고 "공개"로 적어 둬요
function publishMarkedPhotos() {
  rows(BOARDS.memories.sheet).forEach((r, i) => {
    const file = r[col('memories', 'photoFile')], state = String(r[col('memories', 'photoState')]).trim();
    if (file && (state === 'O' || state === 'o')) { try { sharePhoto(file); setCell('memories', i, 'photoState', '공개'); } catch (e) { /* 다음에 다시 */ } }
  });
}

function load() {
  publishMarkedPhotos();
  const visits = rows('방문자');
  const t = visits.find((r) => (r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[0])) === today());
  const lounge = rows('휴게실소품').filter((r) => r[0]).map((r) => ({ id: String(r[0]).trim(), icon: r[1], name: r[2], topic: r[3], open: String(r[4]).trim().toUpperCase() === 'O' }));
  return {
    ok: true,
    motto: setting('오늘의한마디'),
    guestbook: boardRows('guestbook').map(view).reverse(),
    notices: boardRows('notice').map(view).reverse(),
    memories: boardRows('memories').map((m) => {
      const ok = !!m.photoFile && approved(m.photoState);
      return { id: m.id, at: m.at, topic: m.topic, job: m.job, jobText: m.jobText, name: m.name, story: m.story, likes: Number(m.likes) || 0,
        photo: ok ? photoUrl(m.photoFile) : '', photoOk: ok, hasPhoto: !!m.photoFile && !ok };
    }).reverse(),
    comments: boardRows('comments').map(view).reverse(),
    requests: boardRows('requests').map((r) => Object.assign(view(r), { likes: Number(r.likes) || 0 })).reverse(),
    lounge: { props: lounge.filter((x) => !/^box/.test(x.id)), boxes: lounge.filter((x) => /^box/.test(x.id)), photoMode: setting('사진확인방식') || '관리자확인' },
    office: rows('행정실').filter((r) => r[0] && r[2]).map((r) => ({ box: r[0], title: r[1], body: r[2], status: r[3] })),
    visits: { today: t ? Number(t[1]) || 0 : 0, total: visits.reduce((s, r) => s + (Number(r[1]) || 0), 0) }
  };
}

// ---------- 읽기 (GET) ----------
function doGet(e) {
  const p = e.parameter || {};
  if (p.pw !== setting('입장암호')) return json({ ok: false, error: 'password' });
  return json(load());
}

// ---------- 쓰기 (POST) ----------
const bad = () => json({ ok: false, error: 'bad' });
const wrong = () => json({ ok: false, error: 'wrongpw' });
function filled(board, g) { return BOARDS[board].need.every((k) => String(g[k] == null ? '' : g[k]).trim()); }

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return bad(); }
  if (b.pw !== setting('입장암호')) return json({ ok: false, error: 'password' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let extra = {};
  try {
    const g = b.entry || {};
    switch (b.action) {
      case 'visit': {
        const sh = sheet('방문자'), list = rows('방문자');
        const i = list.findIndex((r) => (r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[0])) === today());
        if (i < 0) sh.appendRow(["'" + today(), 1]); else sh.getRange(i + 2, 2).setValue((Number(list[i][1]) || 0) + 1);
        break;
      }
      // 방명록
      case 'guestbook.add':
        if (!filled('guestbook', g) || !isHash(b.pwHash)) return bad();
        addRow('guestbook', g, { id: Utilities.getUuid(), at: new Date(), pw: b.pwHash });
        break;
      case 'guestbook.delete': {
        const i = findRow('guestbook', b.id);
        if (!pwOk('guestbook', i, b.pwHash)) return wrong();
        deleteRow('guestbook', i);
        break;
      }
      // 관리자·공지
      case 'admin.check':
        if (!isAdmin(b)) return wrong();
        break;
      case 'notice.add':
        if (!isAdmin(b)) return wrong();
        if (!filled('notice', b)) return bad();
        addRow('notice', b, { id: Utilities.getUuid(), at: new Date() });
        break;
      case 'notice.delete': {
        if (!isAdmin(b)) return wrong();
        const i = findRow('notice', b.id);
        if (i >= 0) deleteRow('notice', i);
        break;
      }
      // 휴게실 추억
      case 'memory.add': {
        if (!filled('memories', g) || !isHash(b.pwHash)) return bad();
        const id = Utilities.getUuid();
        let file = '', state = '';
        if (g.photo) {
          file = savePhoto(g.photo, id);
          if (!file) return bad();
          state = setting('사진확인방식') === '바로공개' ? '공개' : '확인 전';
          if (state === '공개') sharePhoto(file);
        }
        addRow('memories', g, { id, at: new Date(), photoFile: file, photoState: state, likes: 0, pw: b.pwHash });
        break;
      }
      case 'memory.delete': {
        const i = findRow('memories', b.id);
        if (!pwOk('memories', i, b.pwHash)) return wrong();
        const file = rows(BOARDS.memories.sheet)[i][col('memories', 'photoFile')];
        if (file) { try { DriveApp.getFileById(file).setTrashed(true); } catch (err) { /* 이미 없으면 그만 */ } }
        deleteRow('memories', i);
        // 그 글의 댓글도 함께 (아래 줄부터 지워요)
        const cs = rows(BOARDS.comments.sheet);
        for (let k = cs.length - 1; k >= 0; k--) if (String(cs[k][col('comments', 'postId')]) === String(b.id)) deleteRow('comments', k);
        break;
      }
      case 'comment.add':
        if (!filled('comments', g) || !isHash(b.pwHash) || findRow('memories', g.postId) < 0) return bad();
        addRow('comments', g, { id: Utilities.getUuid(), at: new Date(), pw: b.pwHash });
        break;
      case 'comment.delete': {
        const i = findRow('comments', b.id);
        if (!pwOk('comments', i, b.pwHash)) return wrong();
        deleteRow('comments', i);
        break;
      }
      // 소품 요청함
      case 'request.add':
        if (!filled('requests', g)) return bad();
        addRow('requests', g, { id: Utilities.getUuid(), at: new Date(), likes: 0 });
        break;
      case 'request.delete': {
        if (!isAdmin(b)) return wrong();
        const i = findRow('requests', b.id);
        if (i >= 0) deleteRow('requests', i);
        break;
      }
      // ❤️ 나도 기억나요 / 👍 나도 원해요 (한 사람 한 번은 홈페이지가 기억해요)
      case 'like': {
        if (b.board !== 'memories' && b.board !== 'requests') return bad();
        const i = findRow(b.board, b.id);
        if (i < 0) return bad();
        setCell(b.board, i, 'likes', (Number(rows(BOARDS[b.board].sheet)[i][col(b.board, 'likes')]) || 0) + 1);
        break;
      }
      // 관리자: 확인 전 사진 보기 / 공개
      case 'photo.pending': {
        if (!isAdmin(b)) return wrong();
        const pending = {};
        boardRows('memories').forEach((m) => {
          if (m.photoFile && !approved(m.photoState)) {
            try { pending[m.id] = 'data:image/jpeg;base64,' + Utilities.base64Encode(DriveApp.getFileById(m.photoFile).getBlob().getBytes()); } catch (err) { /* 파일이 없으면 건너뛰어요 */ }
          }
        });
        extra = { pending };
        break;
      }
      case 'photo.approve': {
        if (!isAdmin(b)) return wrong();
        const i = findRow('memories', b.id);
        if (i < 0) return bad();
        const file = rows(BOARDS.memories.sheet)[i][col('memories', 'photoFile')];
        if (file) { sharePhoto(file); setCell('memories', i, 'photoState', '공개'); }
        break;
      }
      default:
        return bad();
    }
  } finally { lock.releaseLock(); }
  return json(Object.assign(load(), extra));
}
