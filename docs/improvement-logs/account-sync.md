# 학생 계정 동기화 · 2026-12-14

공통 기능으로 이전 account-sync 로그 없음. main d757a5d 기준.
기기 간 오래된 상태의 덮어쓰기를 막는 첫 단계. fix/student-revision-guard.

1. node --test tests/student-revision.test.mjs 실행 시 모의 D1에서 지연 저장, 잘못된 요청, 동일 버전 경합 3건 모두 실패했다.
2. 학생 요청에 loginId와 baseRevision을 묶고 UPDATE 조건에 원본 버전을 넣었다. 후속 SELECT 대신 이번 쓰기의 버전만 응답한다. 충돌 시 저장을 멈추고 화면에 경고한다. 재화 최댓값 병합은 하지 않는다.
3. 빌드 전 game-records 테스트의 dist 파일 누락을 확인했다. npm run build로 산출물 생성 후 node --test tests/{student-revision,accounts,earned-wardrobe,account-ui-observer,game-records,chibi-account,class-teacher-accounts,avatar-wardrobe}.test.* 51건 통과. node --check account-client.js 통과.

구버전 탭은 409가 발생하므로 서비스 전환 전에 캐시 갱신과 구버전 안내 필요. 재로딩하면 로컬 변경이 사라질 수 있어 자동 병합, 계정별 복구 대기열 및 공용 태블릿 전환 검증 전 병합 보류. 실기기, 브라우저, 원격 DB 검증 없음. 병합 및 배포 안 함.

[fix/student-revision-guard](https://github.com/binyoun-cberi/kidscade/pull/810)
