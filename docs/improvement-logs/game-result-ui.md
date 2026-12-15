# 공통 게임 결과 화면 · 2026-12-16

- 기준 211429ba1296b40ca57e675b8ef2bfaae5879388; 대상 high_seed_volleyball, swipe_spelling, high_bridge_builder. 기존 공통 결과 스타일 로그 없음. 각 게임 개선 로그 확인.
- 분석: 기존 게임 내 종료 판정 및 랭크/업적 이벤트는 이미 존재. 중도 나가기와 완료를 구분하려면 공통 강제 팝업 대신 각 실제 결과 패널을 공유 스타일로 개선하는 편이 안전.
- 1차: 공통 CSS, 배구 실제 승패/점수판/랠리, 맞춤법 첫 시도 정답/실제 로컬 최고점 갱신/복습 구분, 다리 실제 단계와 획득 별. 기존 재도전/오답 복습/다음 단계, SDK 및 개인 랭크 요청 보존. 다리/배구 JS 캐시 버전 갱신. 신규 에셋 없음.
- 검증: JS 런타임 new Function 구문 파싱 7개 성공. 실제 배구 finish 함수 추출 후 모의 DOM/SDK로 CPU 승/패·2P 3/3 성공, 중복 호출 1회 결과 및 랭크 모드 확인. Node 테스트 추가/수정(기존 CI 등록 파일). 실제 Node 전체 CI, 다리 및 맞춤법 신규 테스트 실행과 모바일 브라우저 검증 미완료.
- 제한: 시즌 순위 변동, SP 지급 차이, 신규 업적/의상 이미지 종합 연출은 이번 PR 범위 제외; 기존 별도 알림과 서버 기록만 사용. 중도 종료에 승리 표시하지 않음. 계정·DB·키·배포 설정 변경 없음.
- 브랜치 ui/game-result-pilot-20261216; [PR #847](https://github.com/revernus-dev/kidscade/pull/847). 미병합·미배포. 다음: 실브라우저 및 실제 계정 성취 표시 확인 후 서버 응답 기반 보상 연출 확대.

- 2차 검증: 기존 Node 테스트 파일을 JS 런타임에서 Node vm/fs/assert 대역으로 실행: tests/swipe-spelling.test.cjs 1개 통과, 0개 실패; tests/bridge-builder-interaction.test.cjs 6개 통과, 0개 실패. 실제 Node/Chrome 미실행.
