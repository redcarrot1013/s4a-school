// 오류 알림: 문제가 생기면 번호를 화면에 보여줘요. 어디로도 보내지 않습니다.
// 번호 뜻은 docs/고장났을때.md
(() => {
  const AREA = { 'world.js': '화면', 'ui.js': '메뉴', 'places.js': '내용', 'three.min.js': '화면' };
  const seen = [];
  function report(code, err) {
    const line = code + ' | ' + (err?.message || err) + ' | ' + (String(err?.stack || '').split('\n')[1] || '').trim().replace(/^.*\//, '');
    console.error(line); if (seen.includes(line) || seen.length > 4) return; seen.push(line);
    const show = () => {
      let box = document.querySelector('#oops');
      if (!box) {
        box = document.createElement('div'); box.id = 'oops';
        box.innerHTML = '<b></b><span>나머지는 계속 쓸 수 있어요. 아래 단추를 눌러 복사한 뒤 담당자에게 보내주세요.</span><button type="button">오류 내용 복사</button><button type="button">닫기</button>';
        const [copy, close] = box.querySelectorAll('button');
        copy.onclick = () => { const text = seen.join('\n') + '\n' + new Date().toLocaleString('ko-KR') + '\n' + navigator.userAgent; navigator.clipboard.writeText(text).then(() => { copy.textContent = '복사했어요'; }, () => prompt('아래 글자를 복사하세요', text)); };
        close.onclick = () => box.remove(); document.body.append(box);
      }
      box.querySelector('b').textContent = '문제가 생겼어요 (' + code + ')';
    };
    document.body ? show() : addEventListener('DOMContentLoaded', show);
  }
  // 한 부분이 고장 나도 다음 부분은 실행되게 감싸요.
  window.safe = (code, fn, fallback) => { try { return fn(); } catch (e) { report(code, e); return fallback; } };
  window.report = report;
  addEventListener('error', (e) => { const file = (e.filename || '').split('/').pop().split('?')[0]; if (e.message) report((AREA[file] || '기타') + '-00', e.error || e.message); else if (e.target?.src) report('파일-01', e.target.src.split('/').pop() + ' 를 못 불러옴'); }, true);
  addEventListener('unhandledrejection', (e) => report('기타-01', e.reason));
})();
