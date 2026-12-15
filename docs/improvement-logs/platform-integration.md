# 2026-12-15 · 계정 및 시즌 통합 검증

[PR #822](https://github.com/binyoun-cberi/kidscade/pull/822) · 기존 동일 로그 없음. #821 위의 검증 전용 초안이며 원본 변경을 다시 병합하지 않는다. Git fetch는 TLS 인증서 오류로 실패했다. GitHub PR 메타데이터의 main 기준 d757a5d와 로컬 main이 일치했다.

## 검토 대상

- [#810](https://github.com/binyoun-cberi/kidscade/pull/810) fix/student-revision-guard · ca61c3a7b
- [#811](https://github.com/binyoun-cberi/kidscade/pull/811) docs/cloud-save-audit · cb3a1c698
- [#812](https://github.com/binyoun-cberi/kidscade/pull/812) feat/student-goal-history · a6f4dbf9f
- [#813](https://github.com/binyoun-cberi/kidscade/pull/813) feat/bounded-cloud-save · 98c4ddc07
- [#814](https://github.com/binyoun-cberi/kidscade/pull/814) feat/class-invite-self-signup · 2f2ffb5d0
- [#815](https://github.com/binyoun-cberi/kidscade/pull/815) feat/google-student-login · 1c874ee77
- [#816](https://github.com/binyoun-cberi/kidscade/pull/816) feat/skill-ranks · ca4deedbe
- [#817](https://github.com/binyoun-cberi/kidscade/pull/817) feat/rank-four · 51de3a794
- [#818](https://github.com/binyoun-cberi/kidscade/pull/818) feat/overall-skills · 90d02cc57
- [#819](https://github.com/binyoun-cberi/kidscade/pull/819) feat/season-skills · 1f8bd4bfe
- [#820](https://github.com/binyoun-cberi/kidscade/pull/820) feat/season-shop · 44f171a4f
- [#821](https://github.com/binyoun-cberi/kidscade/pull/821) feat/season-v4 · 0fec22ebc

로컬에서 각 단계의 변경을 합친 뒤 #821 기준의 추가 변경을 커밋했다. 개별 PR 병합 이력을 만들지 않았다. 검증 브랜치의 업로드 트리 SHA를 로컬과 비교했다.

## 결과

1. 전체 마이그레이션 25개 파일을 순서대로 로컬 SQLite에 적용했다. 기존에 번호 0013이 두 개라 전체 파일명으로 정렬했다. 운영 DB의 적용 내역은 미확인이다. 0017까지의 스키마에서 시즌 테이블이 없어도 교실전쟁 개인 최고 기록을 보존하고 공개 순위는 숨긴다. 다른 SQL 실패는 재시도하지 않는다. 신규 기능은 해당 스키마가 필요하다.
2. Worker 통합 검사에서 딱! 타임 동시 성공 요청 8개를 1회만 반영했다. 계정 불일치, 게임 저장 버전 충돌, 게스트 누적 분리, 시즌 SP의 누적 게임 제외를 검토했다. 133건 통과 후 로그아웃 실패를 무시하던 경로를 수정했다. 응답 누락·500·성공 본문 누락 및 중복 탭을 VM으로 확인했다.
3. 최종 Node 20개 파일 134건 통과. npm run build, npm run health:strict, deployment-audit.cjs --strict, storage-audit.cjs --strict, architecture-ratchet.cjs 통과. 별도 avatar-v4 및 seed-fc-manager 17건 중 12건 통과. Chrome 실행 파일 부재 1건과 기존 풋살 분류·효과음·리플레이 인원·저장 버전 불일치 4건 실패. 전체 원격 CI와 실제 브라우저 플레이를 대신하지 않는다.

## 운영 전 남은 확인

- 실제 Google·학교 계정 정책과 공용 기기 세션, 학급 이동·삭제, 동의 절차 확인. 오프라인 로그아웃은 서버 확인 전까지 끝나지 않는다.
- 경량 게임 저장은 타코야키와 냠냠 우주 여행 2개로 제한한다. 전체 월드 이전, 전 게임 랭크, 자동 입력 판별은 지원하지 않는다.
- 0018~0024 스키마와 각 기능 플래그, 테스트 환경 검증 및 실제 부하 측정 필요. GitHub Actions 배포와 원격 마이그레이션은 별도 절차다. 이번 작업에서 병합·배포·원격 데이터 변경을 하지 않았다.

## 2026-12-15 · feature/google-account · #822 후속

- 기준 750e3c79. 공용 기기에서 두 탭이 Google 인증을 시작하면 쿠키가 교체된다. app/platform/google-student.js와 worker/google-students.mjs에서 연결·가입 양식과 시작 nonce를 대조한다. tests/class-invites.test.mjs에서 오래된 양식과 누락된 값이 다른 탭의 인증을 소비하지 않는지 검사했다.
- scripts/build-cloudflare.cjs의 로비 팝업 헤더, wrangler.jsonc의 keep_vars 추가. 배포 전 대상 계정의 기존 변수와 기능 플래그를 확인해야 한다. scripts/build-student-goals.cjs와 scripts/compose-lobby-build.cjs에서 Windows 줄바꿈으로 실패한 검사와 로비 조립을 수정했다.
- 빌드 전 산출물 검사 2건 실패 후 빌드 산출물로 재검사했다. npm run build 최종 성공, 174개 게임. node --test tests/accounts.test.mjs tests/class-invites.test.mjs tests/cloud-saves.test.mjs tests/student-revision.test.mjs tests/student-recovery.test.cjs tests/platform-integration.test.mjs tests/game-records.test.mjs tests/season-shop.test.mjs tests/profile-history.test.cjs tests/chibi-account.test.mjs 87건 통과. health:strict 및 deployment-audit.cjs --strict 차단 오류 없음.
- 실제 계정 로그인과 학교 정책, 운영 D1, 전체 CI 미검증. 병합·배포·원격 마이그레이션 미실시. 다음 단계는 승인된 대상 호스트와 웹 클라이언트 확인 후 테스트 환경에서 로그인 검증.

### [PR #823](https://github.com/binyoun-cberi/kidscade/pull/823) · 이전 준비

웹 클라이언트의 공개 ID와 새 원본을 wrangler.jsonc에 연결했다. 모의 환경에서 새 원본만 활성화되고 이전 주소와 preview는 비활성임을 확인했다. 위 87건 재통과. 배포와 농장 확인 워크플로의 검사 주소는 저장소 변수 KIDSCADE_TARGET이 revernus일 때 전환한다. 이 변수는 배포 계정 선택과 별개다.

전환 전 대상 D1 바인딩과 데이터 이관, 기존 암호화 설정의 연속성, Durable Objects의 진행 중인 방 처리, Actions 연결과 중복 빌드 여부를 점검한다. 주소가 바뀌면 기존 브라우저의 로컬 저장과 쿠키가 자동 이전되지 않는다. 기존 주소에서 동기화를 마친 뒤 새 주소에서 다시 로그인하는 검증이 필요하다. 실제 이전과 배포는 승인 대기 중이다.

### 이전 대상 D1 준비

revernus의 빈 kidscade-stats 생성 후 테이블 0개 확인. 배포 작업에서 KIDSCADE_TARGET=revernus일 때만 임시 체크아웃의 DB 식별자를 변경한다. 대상 계정용 Actions 인증 설정이 별도로 필요하다. 기존 DB 가져오기 전에 빈 DB에 마이그레이션을 먼저 적용하지 않는다. 원본 백업, 데이터 이관, 소유권 이전과 실제 배포 대기 중.

### #823 · 신규 서비스로 전환

기존 계정 이관 계획을 취소했다. 새 D1에 빈 상태로 25개 마이그레이션을 적용하고 미적용 0개, 외래 키 오류 0건, 학생·교사·학급·Google 연결·게임 저장·기록·시즌 최고 기록 0건을 확인했다. 기존 서비스 보호를 위해 Wrangler와 배포 검사는 revernus로 고정하고 Actions에서는 REVERNUS_CLOUDFLARE_API_TOKEN 및 REVERNUS_CLOUDFLARE_ACCOUNT_ID를 사용한다. 이전 KIDSCADE_TARGET 설정은 폐기했다. 새 Worker 전용 인증 설정과 실제 배포, 로그인 검증 대기 중.
