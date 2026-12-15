# 공통 홈 UI: 캐릭터 로비
- 날짜: 2026-12-15
- 요청: 추천 배너 약 2/3, 우측 로그인 및 닉네임/아바타 꾸미기, 사이드바 중복 정리.
- 대상: 공통 홈 (게임 ID 변경 없음), 기준 main 1607c5a86ddd6ac6563a003fbb696b7e9f0fa696.
- 1차: home-v2.js에서 추천/게임 목록 갱신 영역과 프로필 영역 분리. ui-information-architecture.js에서 기존 identity/preview/gate DOM을 이동하고 검색·전체형 홈·모바일 프로필 탭에서 복원. CSS로 2:1 반응형 및 캐릭터 크기 조정. 기존 계정/아바타 렌더링 및 교사·학급 기능을 유지하도록 설계.
- 검토: ID·이벤트 리스너 중복 및 시간별 홍보 갱신에 따른 노드 재생성 방지. 새 전역 subtree 관찰은 추가하지 않고 기존 관찰과 body 상태 필터를 사용.
- 검증: 변경된 JS 3개 구문 파싱 성공. 추가된 DOM 이동/복귀 및 이벤트 중복 방지 테스트를 JavaScript 도구 내 가상 DOM과 Node 모듈 모의 구현으로 실행해 통과. 실제 Node 전체 테스트는 미실행. 최초 커밋의 node-tests 및 kkwaekkori-browser-audit CI 실행 중으로 확인. 실제 로그인·태블릿 화면은 미검증.
- 다음: 게스트/개인/학급/교사 로그인 상태, 추천 갱신, 검색, 모바일 메뉴 및 다크 모드 실기기 확인.
- 브랜치: ui/home-character-lobby-20261215
- PR: https://github.com/revernus-dev/kidscade/pull/831
- 병합 및 배포하지 않음. 학생 데이터·계정 API·Cloudflare·비밀정보 변경 없음.


## 3차 — 홈 사이드바 제거 및 미리보기 폭 회귀 수정
- 기준 main d45ac2855d673e49bfe8d9aec0e252de0352ffaf. 사용자 캡처: 왼쪽에 등급/씨앗/업적/방문 통계/랭킹이 남아 있고 우측 캐릭터 영역은 세로선만 보임.
- 원인 후보를 CSS에서 구체적으로 확인: .avatar-plaza-card의 기존 align-items:center가 column flex로 바뀐 뒤 폭 없는 absolute 자식의 preview를 가로로 축소시킴. width:100%, align-items/self:stretch, min-width:0 명시. 아틀라스 초기화 전에도 버튼/빈 상태 제공. 실제 브라우저에서 캡처 재현은 아직 미실행.
- 추천 홈 좌측 컬럼 제거(검색·전체 목록·모바일 프로필 모드에서는 기존 화면 복원), 원본 등급/씨앗·업적·랭킹 노드는 우측 카드, 통계·저작권은 하단으로 이동. 서버 통계 재배치도 홈 하단을 우선하여 충돌 방지.
- 미병합 PR #832의 계정 메뉴와 CSS 계절 무대 디자인을 최신 main에 반영. #832는 중복되므로 별도 병합하지 않는 것을 권장.
- 변경: home-v2.css, ui-information-architecture.js, avatar-integration.js, server-stats.js, tests/home-v2.test.cjs. 데이터/인증/DB/배포 변경 없음.
- 브랜치 fix/home-character-sidebar-20261215. 병합/배포 미실행.

- 검증: 변경 JS 4개와 후속 테스트 구문 파싱 성공. 도킹·복원, 사이드바 노드 이동·복원, 계정 메뉴 및 계절 경계 테스트를 JS 도구에서 Node 모듈 모의 구현/가상 DOM으로 실행하여 3/3 통과. 로컬 Chromium 축소 재현 fixture 실행을 두 번 시도했지만 타임아웃으로 결과 없음. CI의 실제 CSS 브라우저 테스트(1280/800/390px) 추가, 실행 결과 미확인. 실제 로그인 화면 미확인.
- PR: https://github.com/revernus-dev/kidscade/pull/837. 다음: CI 폭 테스트 결과 및 배포 후 로그인 상태의 캐릭터/버튼 실물 확인.
