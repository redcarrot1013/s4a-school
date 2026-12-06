/**
 * S4A 학교 미니홈피 — 구글 시트 연결 프로그램 (Apps Script)
 *
 * 처음 한 번만:
 *  1) 구글 시트 메뉴 [확장 프로그램] → [Apps Script] 를 열고, 이 글 전체를 붙여넣고 저장
 *  2) 위쪽에서 함수 "setup" 을 고르고 [실행] → 권한 허용 → 시트에 탭들이 생겨요
 *  3) "설정" 탭에서 입장암호·관리자암호를 바꿔 주세요
 *  4) [배포] → [새 배포] → 유형 "웹 앱", 실행: 나, 액세스: 모든 사용자 → 배포 → 웹 앱 URL 복사
 *
 * 시트 탭: 설정 / 방명록 / 공지사항 / 행정실 / 방문자
 * 관리자가 방명록·공지를 지우려면 시트에서 그 줄을 지우면 돼요.
 */

const TABS = {
  설정: ['항목', '값', '설명'],
  방명록: ['id', '시간', '캐릭터', '음료', '직종', '직종(직접 입력)', '이름', '내용', '비밀번호(암호화)'],
  공지사항: ['id', '시간', '제목', '내용'],
  행정실: ['칸', '소제목', '내용', '상태'],
  방문자: ['날짜', '방문 수']
};

const DEFAULT_SETTINGS = [
  ['입장암호', 's4a', '홈페이지에 들어올 때 넣는 암호 (바꿔 주세요)'],
  ['관리자암호', 'admin-바꿔주세요', '공지사항을 쓸 때 넣는 암호 (꼭 바꿔 주세요)'],
  ['오늘의한마디', '케세라세라', '프로필에 보이는 한마디']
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
  const set = ss.getSheetByName('설정');
  if (set.getLastRow() === 1) DEFAULT_SETTINGS.forEach((r) => set.appendRow(r));
  const off = ss.getSheetByName('행정실');
  if (off.getLastRow() === 1) OFFICE_DRAFT.forEach((r) => off.appendRow(r));
  const first = ss.getSheets()[0];
  if (first.getName() === '시트1' && first.getLastRow() === 0) ss.deleteSheet(first);
}

// ---------- 도우미 ----------
function sheet(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function rows(name) {
  const sh = sheet(name), n = sh.getLastRow();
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

function load() {
  const visits = rows('방문자');
  const t = visits.find((r) => (r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[0])) === today());
  return {
    ok: true,
    motto: setting('오늘의한마디'),
    guestbook: rows('방명록').filter((r) => r[0]).map((r) => ({ id: String(r[0]), at: iso(r[1]), char: r[2], drink: r[3], job: r[4], jobText: r[5], name: r[6], msg: r[7] })).reverse(),
    notices: rows('공지사항').filter((r) => r[0]).map((r) => ({ id: String(r[0]), at: iso(r[1]), title: r[2], body: r[3] })).reverse(),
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
function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json({ ok: false, error: 'bad' }); }
  if (b.pw !== setting('입장암호')) return json({ ok: false, error: 'password' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (b.action === 'visit') {
      const sh = sheet('방문자'), list = rows('방문자');
      const i = list.findIndex((r) => (r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[0])) === today());
      if (i < 0) sh.appendRow(["'" + today(), 1]); else sh.getRange(i + 2, 2).setValue((Number(list[i][1]) || 0) + 1);
    } else if (b.action === 'guestbook.add') {
      const g = b.entry || {};
      if (!g.msg || !/^[0-9a-f]{64}$/.test(String(b.pwHash))) return json({ ok: false, error: 'bad' });
      sheet('방명록').appendRow([Utilities.getUuid(), new Date(), safe(clip(g.char, 20)), safe(clip(g.drink, 20)), safe(clip(g.job, 20)), safe(clip(g.jobText, 20)), safe(clip(g.name, 12)), safe(clip(g.msg, 200)), b.pwHash]);
    } else if (b.action === 'guestbook.delete') {
      const list = rows('방명록'), i = list.findIndex((r) => String(r[0]) === String(b.id));
      if (i < 0 || String(list[i][8]) !== String(b.pwHash)) return json({ ok: false, error: 'wrongpw' });
      sheet('방명록').deleteRow(i + 2);
    } else if (b.action === 'admin.check') {
      if (b.adminPw !== setting('관리자암호')) return json({ ok: false, error: 'wrongpw' });
    } else if (b.action === 'notice.add') {
      if (b.adminPw !== setting('관리자암호')) return json({ ok: false, error: 'wrongpw' });
      if (!b.title || !b.body) return json({ ok: false, error: 'bad' });
      sheet('공지사항').appendRow([Utilities.getUuid(), new Date(), safe(clip(b.title, 40)), safe(clip(b.body, 1000))]);
    } else if (b.action === 'notice.delete') {
      if (b.adminPw !== setting('관리자암호')) return json({ ok: false, error: 'wrongpw' });
      const list = rows('공지사항'), i = list.findIndex((r) => String(r[0]) === String(b.id));
      if (i >= 0) sheet('공지사항').deleteRow(i + 2);
    } else return json({ ok: false, error: 'bad' });
  } finally { lock.releaseLock(); }
  return json(load());
}
