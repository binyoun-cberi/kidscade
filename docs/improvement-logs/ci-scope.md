# 공통 PR 검사 · 2026-12-12

[PR #793](https://github.com/binyoun-cberi/kidscade/pull/793) · ci/scoped-pr-nightly-1212 · 기준 7ac1804 · 부분 검증 · 미병합·미배포

게임 공통 CI 변경. 개별 게임 파일은 변경하지 않음. 대표 연관 게임은 swipe_spelling, high_story_builder, korean_farm. 기존 PR에서 전 게임 브라우저 검사가 순차 실행되어 사용자 요청으로 범위를 조정했다. 야간 실행은 추가하지 않았다.

- .github/workflows/architecture-tests.yml의 기존 두 작업 이름을 유지하고 선택한 브라우저의 실행·업로드에만 조건을 적용했다.
- scripts/ci-scope.cjs와 scripts/run-ci-tests.cjs에서 PR의 병합 결과 양쪽 부모를 확인한다. 게임 폴더 참조와 명시된 연결을 기준으로 검사한다. 경로가 불분명하거나 전체에 영향을 주면 모든 검사를 한다. 테스트가 동적으로 경로를 구성하면 명시 연결이 필요하다.
- 전체 브라우저 검사는 Actions → Kidscade architecture checks → Run workflow에서 실행한다. npm run test:ci는 PR 플래그 없이 기존 전체 Node 검사를 실행한다. 배포 흐름은 그대로 유지한다.

## 검증

1. tests/ci-scope.test.cjs에서 가상 게임 이름을 라우팅 테스트 자체가 참조해 미분류 검사가 실패했다. 자기 참조를 제외하고 node --test tests/ci-scope.test.cjs 3/3 통과.
2. 로컬 테스트 사본과 최신 목록으로 임시 Git 병합을 생성했다. node scripts/run-ci-tests.cjs --pr --plan은 공유 맞춤법 자료에 15/298개를 선택했다. 직접 경로 모의 검사에서 농장은 20개와 농장 브라우저, 문서만 변경하면 12개와 개별 브라우저 0개였다. node scripts/run-ci-tests.cjs --plan은 298개와 브라우저 8개다. 실행 시간 측정값은 아니다.

다음은 실제 게임 PR의 선택 로그와 누락 여부를 확인하는 것이다. 이 PR 자체는 워크플로 변경으로 전체 검사 대상이다. 독립 워크플로의 트리거는 변경하지 않았다.
