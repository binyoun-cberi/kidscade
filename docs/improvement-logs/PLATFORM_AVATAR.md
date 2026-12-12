# 공통 캐릭터 메뉴 정리

- 2026-12-12 · 공통 로비 및 관리자 화면 · 부분 검증 · 기준 main b8779c597d8deb925505f90531af4986a46392ef
- cleanup/pixel-only-navigation-b8779 · [PR #792](https://github.com/binyoun-cberi/kidscade/pull/792)
- 3D 계정 캐릭터 연동 게임을 검색했으나 찾지 못함. games/teacher-classroom-sim-prototype/game.js에서 Chibi 모델을 직접 로드하므로 공용 모델·저장 데이터·기존 편집기 URL 보존.

| 회차 | 조치 | 검증 |
| --- | --- | --- |
| 1 | index_base.html, avatar-integration.js, avatar-studio.html, teacher/index.html에서 3D 진입 제거. tests/chibi-account.test.mjs, tests/character-3d-studio.test.mjs의 메뉴 기대값 변경 | 89/90. 부분 체크아웃에 Three 파일 누락 |
| 2 | 저장소의 기존 Three 의존 파일 4개를 테스트 환경에 가져옴 | 90/90. composeLobby 결과에서 chibi-account-entry 미포함 확인 |
| 3 | main 계정 코드와 #791 코드 양쪽에서 재검사 | 독립 90/90, 통합 119/119 |

`node --check avatar-integration.js; node --test --test-reporter=spec tests/chibi-account.test.mjs tests/character-3d-studio.test.mjs` 실행. #791과 함께 계정 테스트 29건 추가 실행.
브라우저·모바일 플레이, 전체 CI, 배포용 전체 빌드 미검증. 병합 및 배포 안 함.
다음은 태블릿에서 픽셀 옷장 열기·닫기와 담임교사 시뮬레이터 실행 확인. 직접 URL 폐기와 원본 파일 삭제는 미결정.
