# 학생 계정 동기화 · 2026-12-14

공통 기능으로 이전 account-sync 로그 없음. main d757a5d 기준.
기기 간 오래된 상태의 덮어쓰기를 막는 첫 단계. fix/student-revision-guard.

1. node --test tests/student-revision.test.mjs 실행 시 모의 D1에서 지연 저장, 잘못된 요청, 동일 버전 경합 3건 모두 실패했다.
2. 학생 요청에 loginId와 baseRevision을 묶고 UPDATE 조건에 원본 버전을 넣었다. 후속 SELECT 대신 이번 쓰기의 버전만 응답한다. 충돌 시 저장을 멈추고 화면에 경고한다. 재화 최댓값 병합은 하지 않는다.
3. 빌드 전 game-records 테스트의 dist 파일 누락을 확인했다. npm run build로 산출물 생성 후 node --test tests/{student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,class-teacher-accounts,avatar-wardrobe}.test.* 51건 통과. node --check account-client.js 통과.

구버전 탭은 409가 발생하므로 서비스 전환 전에 캐시 갱신과 구버전 안내 필요. 재로딩하면 로컬 변경이 사라질 수 있어 자동 병합, 계정별 복구 대기열 및 공용 태블릿 전환 검증 전 병합 보류. 실기기, 브라우저, 원격 DB 검증 없음. 병합 및 배포 안 함.

[fix/student-revision-guard](https://github.com/binyoun-cberi/kidscade/pull/810)

## 2026-12-14 · 충돌 병합과 탭 복구 후속 작업

main d757a5d, 작업 브랜치 fix/student-revision-guard, [초안 PR #810](https://github.com/binyoun-cberi/kidscade/pull/810).

1. 원본과 양쪽 상태를 비교한다. 의상 목표는 합집합으로, 서로 다른 게임의 이력은 게임 ID별로 합친다. 같은 게임의 상이한 변경, 양측의 상충하는 재화·인벤토리 변경 등은 임의 합산하지 않는다. 같은 계정의 최신 버전에 한 번만 재시도한다.
2. 전송 전과 지연 저장 중 pagehide에서 학급·로그인별 sessionStorage에 임시 저장한다. 실패 시 3회까지 간격을 늘려 재시도하고 온라인 복귀 및 수동 저장을 지원한다. 공유 탭 소유자 변경과 로그아웃을 감지한다. 새 학생에게 기존 로컬 프로필과 재화를 자동 귀속하지 않는다.
3. 기본 Chromium 실행 파일이 없어 임시 테스트용 Chromium 143으로 확인했다. 저장소 의존성 추가 없음. CHROMIUM_PATH=/tmp/kc-chrome node scripts/check-student-recovery.cjs 및 dist에서 같은 스크립트를 실행해 통과했다. 실제 클라이언트와 저장 모듈, 가상 API, 격리된 브라우저 컨텍스트 2개를 사용했다. 10→3 소비와 다른 기기 의상, 통신 실패 후 재로드, 지연 저장 직전 재로드, 공유 탭 학생 전환을 확인했다. 총 4회 쓰기. 전체 사이트나 실제 운영 서버 플레이는 아니다.
4. npm run build, npm run health:strict, git diff --check 통과. node --test tests/{student-recovery,student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,class-teacher-accounts,avatar-wardrobe,ui-information-architecture,ci-scope}.test.* 74건 통과. CI 목록에 회귀 테스트 두 파일 등록. 전체 CI 미실행.

탭 종료 후 영속 복구, 같은 게임의 이벤트 중복 제거, 수동 충돌 해결 UI, 모든 게임 키의 소유자 분리와 게스트 이관은 미완료. 상충 상태에서 최신 기록 불러오기를 확인하면 로컬 초안이 삭제된다. 다음 작업은 계정별 영속 복구와 거래·플레이 이벤트 검증이다. 실제 태블릿, 원격 D1 및 구버전 전환 미검증. 병합·배포 안 함.
