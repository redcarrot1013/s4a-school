// 방 블록: 운동장 (그림과 걷기는 js/world/yard.js)
S4A.rooms.add({
  id: 'yard', kind: 'yard', title: 'S4A 운동장', tab: '운동장', help: '현관문을 누르면 건물로 들어가요',
  signs: [
    { text: 'S4A 학교', color: 'pink', x: 50, y: 9 },
    { text: '현관 → 복도', color: 'yellow', x: 50, y: 16 },
    { text: '운동장', color: 'mint', x: 50, y: 61 },
    { text: 'S4A 교문', color: '', x: 42, y: 83 }
  ]
});
