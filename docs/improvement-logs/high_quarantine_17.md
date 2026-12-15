# 격리구역 17 — 개선 이력

- 게임 ID: `high_quarantine_17` · 기존 로그 없음. 기준 #804 49e5768.
- 다음 시작점: PC/태블릿 브라우저에서 8주 검역·문서 4종 불일치·CCTV 긴급 출동·최종 q17_trust 이벤트 실검수. 2D 인물과 창구 시각 품질 평가.

## 작업 기록

### 2026-12-13 — 옷장 성취 보상 7차 (부분 검증)
- 요청: 게임 성취와 의상 연결. 숲 후드 · 8주 작전을 ‘철벽과 신뢰’ 엔딩으로 마치세요.
- games/high_quarantine_17/격리구역 17.html, games/high_quarantine_17/game-v2.js 및 공통 카탈로그·후보표 수정. 기존 7일 설명 대신 실제 최종 주차의 엔딩 판정 사용.
- tests/achievement-system.test.cjs 해당 판정 구간을 V8 모의 실행해 성공 및 미달 제외 통과. 전체 Node·브라우저 미실행. 다음은 실제 게임에서 q17_trust 수신 확인. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) · feature/avatar-achievement-rewards-phase1 · 미병합·미배포. 실제 옷장 잠금/계정 지급 없음.


### 2026-12-15 — 검역 중심 2D 리워크 (부분 검증)
- 사용자 요청: Papers, Please 및 Quarantine Zone의 검역 감성 회복, 저품질 3D 개선.
- 시작 상태: main 카탈로그 v29. 게임 진입 파일에서 Three.js 검역소·시설·출동 모듈 3개를 로드하고, 2·4·6주차 정기 전투가 강제되며 문서 대조 버튼이 정답을 직접 표시했다. 실제 브라우저 화면은 미확인.
- 수용 기준: 3D 없이 검역 진행, 실제 문서 정보의 직접 대조, 도구 결과가 다음 사건에 섞이지 않음, 정기 전투 없이 8주 엔딩 가능, 비상 출동 및 기존 저장/업적 유지.
- 1회차: `격리구역 17.html`, `game-v2.js`, `inspection-desk.css`, `surveillance-v11.js` 변경. 3D 모듈 로드 제외(기존 소스·공용 자산 보존), 자체 픽셀풍 초상과 문서 대조 기록, 종이 검사대/가변 레이아웃, 혈액 결과 즉시 반영, 브리핑/보고서/숨긴 탭 동안 시설 시간 정지. 정기 순찰 대신 2·4·6주차 정확도 88% 이상이면 기존 순찰 성공 효과(감염률 -2%p, 신뢰 +1, 점수 +220)를 지원팀으로 부여. 자발적 2D 긴급 출동 유지. `data/games.json` 기존 버전 핀 29→30 및 설명 변경.
- 2회차: `tests/quarantine-field-topdown.test.cjs`의 진입점/정기 순찰 기대값 변경 및 초상·문서, 혈액 기록, 시설 시간 정지 회귀 추가. V8 구문 검사(game-v2, surveillance, 테스트 코드) 및 JSON 파싱 성공. 실제 GitHub 읽기 결과를 사용한 V8 모의 node:test/단언 실행 4개 통과, 파일 존재 검사 11개는 우회되어 미검증. Node 정식 테스트 및 전체 CI·빌드·실브라우저 미실행. 컨테이너 `git ls-remote` 실패: GitHub DNS 해석 불가.
- 제한: 3D 레거시 코드 삭제는 하지 않음. 시설/현장 2D 기존 에셋 유지, 픽셀풍 인물·모바일 레이아웃 시각 검수 필요. 소각 판정, 시설 위험 및 8주 엔딩 기준·기존 최고점 키·q17_trust 신호는 유지. 전체 캠페인 및 실제 로비 보상 이벤트 미확인. API·계정·D1·배포 설정 변경 없음.
- 브랜치: `rework/q17-inspection-desk`. [PR #830](https://github.com/revernus-dev/kidscade/pull/830) 제출 완료. 최초 응답의 mergeable=false, 최신 충돌/CI 상태 재확인 필요. main 미병합·미배포.
