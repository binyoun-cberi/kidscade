# 플랫폼 공통 계정과 학급 관리

- 범위는 게임 공통 기능. 기존 platform.md 없음. 기준 main b8779c597d8deb925505f90531af4986a46392ef.
- 2026-12-12 · 부분 검증 · fix/shared-account-cleanup-b8779 · [PR #791](https://github.com/binyoun-cberi/kidscade/pull/791)
- 요청은 교사·학생 계정과 캐릭터 저장 정리. 학생 기록과 3D 저장 형식 보존. 원격 D1 변경 없음.

| 회차 | 근거와 변경 | 검증 |
| --- | --- | --- |
| 1 | 로그아웃 가로채기, 종료 후 카드 잔존, 분류형 옷장의 빈 배열 변환 재현. account-client.js, account-session-safety.js, teacher-accounts.js 및 worker/accounts.mjs, teacher-auth.mjs, account-state.mjs 정리 | 최초 24/26. 테스트 DOM에 getElementById가 빠져 모의 렌더링 중단. 보완 후 26/26 |
| 2 | 별도 픽셀 v3 구매 내역도 계정 저장. tests/shared-account.test.mjs 및 scripts/run-ci-tests.cjs 추가·연결 | 픽셀 저장 왕복 포함 27/27 |
| 3 | 계정 전환, 저장 충돌, 탭 로그아웃과 관리 종료 후 지연 응답 점검 | 대상 29/29. #792와 함께 119/119 |

Node 24에서 `node --test --test-reporter=spec tests/accounts.test.mjs tests/teacher-management.test.mjs tests/account-ui-observer.test.cjs tests/shared-account.test.mjs` 실행. 통합 시 tests/chibi-account.test.mjs tests/character-3d-studio.test.mjs 추가.
실제 브라우저·모바일 플레이, 실계정, D1 동시 접속, 전체 CI는 미검증. 병합·배포 안 함.
다음은 테스트 DB에서 두 기기 동일 버전 동시 저장과 세션 만료, 구버전 탭의 새로고침 확인. 구버전 요청은 409로 거부되며 자동 병합하지 않음. 이미 유실된 보유품 복구는 범위 밖.
