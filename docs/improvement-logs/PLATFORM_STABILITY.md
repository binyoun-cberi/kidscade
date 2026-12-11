# 플랫폼 안정화 — 자동 업데이트

- 기준 main: 55c6f01caa6f8d1ab0e31e8223d5b7945ce51f69
- 범위: 공통 로비, 모든 게임 진입 전후 자동 업데이트 (개별 게임 ID 없음).
- 2026-12-12: 부분 검증. 기존 platform.md 없음; PLATFORM_RETURN_NUDGE.md와 기존 규칙 확인.
- 요청: 롤백/반복 새로고침/기능 충돌 방지, 기존 기능과 데이터 유지.
- 브랜치: fix/platform-auto-update-races-20261212
- 회차 1: 기존 예약의 대상 변경/취소 누락, 중복 초기화 및 동일 URL 재시도 확인. auto-update.js에서 예약과 안내를 정리하고 동일 대상 재시도 방지, 중복 초기화 가드 추가. 새 테스트와 CI 등록. 기존 코드는 신규 6개 테스트 중 1 pass/5 fail; 수정 후 기존 포함 11 pass/0 fail (실제 Node 24 CLI, 가상 DOM/타이머).
- 비평: kc_update URL에 남은 동일 대상은 수동 새로고침이나 새 대상에서만 재시도; SHA의 시간 순서는 클라이언트가 판단하지 않음. 실패/느린 네트워크에서 응답 없는 fetch 및 교차 버전 자산은 미해결.
- 변경: auto-update.js, tests/auto-update-race.test.cjs, scripts/run-ci-tests.cjs, 이 로그 및 INDEX. 기존 테스트 삭제/완화 없음.
- 실제 브라우저/갤럭시탭, 전체 회귀와 빌드, 학생 데이터 보존 검증 별도 필요. 배포 및 원격 D1, 비밀정보, 유료 서비스, main 병합 없음.
- 다음 시작점: PR CI 확인 후 배포 신선도 검사, 추천 홈 3초 초기화 및 오류 격리 별도 PR. 전체 게임 등록 경로, 30회 실행/종료 및 홈 전환, 스크립트/CSS 실패·느린 네트워크 테스트 필요.

- PR: https://github.com/binyoun-cberi/kidscade/pull/786 (draft/open, 병합·배포 미실시)
