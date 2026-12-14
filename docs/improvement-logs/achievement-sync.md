# 학생 업적 동기화 · 2026-12-14

이전 공통 achievement-sync 로그 없음. main d757a5d와 [PR #810](https://github.com/binyoun-cberi/kidscade/pull/810)의 누적 기록 보호를 기반으로 feat/student-goal-history에서 분리했다.

1. 공통 업적과 카탈로그, 게임 결과 프로필을 실행해 활성 ID와 목표 560개를 추출했다. node scripts/build-student-goals.cjs --check로 Worker 목록 일치 확인. 카탈로그 수정 시 같은 명령에서 --check를 빼고 재생성한다.
2. 학생 상태에 ID별 [달성 시각, 진행값]을 넣고 기존 저장의 최초 달성일과 가장 높은 진행값을 보존한다. 목표 상한, 잘못된 ID·날짜·형식, 이전 클라이언트의 필드 누락을 검사한다. 클라이언트가 제출한 개인 기록은 검증된 경기 실적이 아니다. 재화와 경쟁 점수에 사용하지 않으며 기존 의상 판정을 유지한다.
3. node --test tests/{student-recovery,student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,class-teacher-accounts,avatar-wardrobe,ui-information-architecture,ci-scope,profile-history,game-launcher,achievement-state,achievement-system,index-base-achievement,rich-achievements-batch}.test.* 143건 통과. 분리한 JS 환경에서 달성일·진행률 복원과 다른 학생 분리를 확인했다. npm run build, npm run health:strict, node scripts/storage-audit.cjs --strict, node scripts/deployment-audit.cjs --strict, node scripts/architecture-ratchet.cjs, git diff --check 통과.

서로 다른 기기의 업적 진행량을 이벤트별로 더하는 처리, 세부 gameStats·playedGames 및 통합 보상 검증은 남았다. 전체 학생 상태는 기존 96KiB 한도를 유지한다. 실기기, 실제 서버 및 전체 CI 미실행. 브라우저 실행 파일 설치가 네트워크 정책으로 차단되어 이번 검증은 Node와 모의 환경이다. 병합·배포·원격 DB 변경 없음.

[PR #812](https://github.com/binyoun-cberi/kidscade/pull/812) · #810 선행 필요.
