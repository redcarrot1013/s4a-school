// 블록 판: 방 블록을 끼우는 곳
// 방 파일(js/rooms/*.js)이 S4A.rooms.add({...})로 자기를 끼우면,
// 건물 틀(app.js)이 끼운 순서대로 메뉴 탭과 표지판을 달고, 실내 그리기(indoor.js)가 방을 그려요.
//
// 방 블록 모양
//   id, title(화면 제목), tab(탭 글자), help(도움말), badge(탭에 붙일 새 글 숫자: 게시판 id)
//   signs: [{ text, color, x, y(%), badge, spot, open }]   spot(걸어가서 열기)이나 open(바로 열기)이 있으면 누를 수 있는 분홍 표지판
//   kind: 'yard'면 운동장 장면, 아니면 실내 장면. 실내 방은 아래도 있어요
//   windows, clock, draw(g, rnd), props, solid, doors: [{ x, w, to }], exit(아래 매트로 나가는 곳),
//   spawn: { 온 곳: { x, y } }, spots: [{ id, rect, stand, open(), hint }], lamps, lights,
//   seats: [{ x, y(앉은 발 위치), stand: { x, y }(의자 앞), z(그리는 순서) }], live(ctx, state): 매 장면 덧그리기
(function () {
  const list = [];
  window.S4A.rooms = {
    add(room) { list.push(Object.assign({ kind: 'indoor', signs: [], spots: [], seats: [], doors: [], solid: [], props: [], lamps: [], windows: [] }, room)); },
    get(id) { return list.find((r) => r.id === id); },
    list() { return list.slice(); },
    // 모든 방에서 id로 누를 곳 찾기 (주소 ?open= 미리보기용)
    spot(id) { for (const r of list) { const s = r.spots.find((x) => x.id === id); if (s) return { room: r, spot: s }; } return null; }
  };
})();
