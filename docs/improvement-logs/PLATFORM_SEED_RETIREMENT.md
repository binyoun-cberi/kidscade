# 로비 씨앗 퇴역 · 2026-12-16

공통 플랫폼 PLATFORM_SEED_RETIREMENT. 기존 전용 로그 없음(404). seasons, game-result-ui 및 PLATFORM_AVATAR_REWARDS 참고.
기준 main 68615555, codex/retire-lobby-seeds-1216 [PR #857](https://github.com/revernus-dev/kidscade/pull/857). 부분 검증, 미병합·미배포.

- 요청: 기존 씨앗 결과·지급·구매 중단 및 출석 SP 전환.
- 1차: 종료·미션·최고 등급의 이중 지급과 활동 기록 잔여 문구 확인. 새싹력 유지, 기존 보유품 장착 유지. 출석은 시즌 상점 활성 학생에게 하루 3 SP로 설정. 랭크에는 미반영. 로컬 검증 복사본에서 모듈 두 개 누락으로 36/39, 의존 파일 보충 후 45/45.
- 2차: 로컬 출석과 서버 지급 알림 중복 가능성을 발견해 같은 날짜 알림을 교체. 출처·계정 검증 테스트 추가. Node 24.24.0 별도 작업 폴더에서 node --test tests/*.cjs tests/*.mjs (activity-feed, daily-ui, game-launcher, index-base-seed-wallet, shop-ui, season-shop, sprout-power) 47/47 통과. 인라인 JS 파싱 및 node --check (sprout-power.js, account-profile-gate.js, app/platform/skill-profile.js) 통과.
- 브라우저 플레이, 전체 CI, 원격 D1 확인 안 함. 기존 잔액·지갑 호환 코드 및 월드 내 별도 경제 유지. 운영 데이터 변경 없음.
- 다음: 승인 후 0026 적용, 시즌 상점 활성 환경에서 로그인·기기 전환·출석 및 게임 종료 화면 확인. 기존 테이블만 있으면 조회는 유지되고 출석 SP는 지급되지 않음.

변경 파일
- game-launcher.js
- daily-ui.js
- activity-feed.js
- index_base.html
- shop-ui.js
- account-profile-gate.js
- sprout-power.js
- migrations/0026_season_attendance.sql
- worker/season-shop.mjs
- worker/game-records.mjs
- app/platform/skill-profile.js
- tests/game-launcher.test.cjs
- tests/daily-ui.test.cjs
- tests/shop-ui.test.cjs
- tests/sprout-power.test.mjs
- tests/activity-feed.test.cjs
- tests/season-shop.test.mjs
- docs/improvement-logs/INDEX.md
