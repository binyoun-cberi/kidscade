# 원주율 외우기 · 기존 개선 로그 없음

### 2026-12-14 · 8차 최고 기록·실력 랭크 시범

[PR #816](https://github.com/binyoun-cberi/kidscade/pull/816) · feat/skill-ranks · 미병합, 미배포. 174개 활성 게임 분류표는 docs/skill-rank-catalog.md 참조.

- games/math_pi_memory/index.html. 기존 SDK 기록은 계정별 최고점으로 확정할 수 없어 자동 이전 제외. 도전 종료 때만 서버에 최대 1,000자리 비교를 요청하고 개수만 저장한다. 실버부터 목표는 5·10·20·30·50·100자리. 계정 확인은 로비 안에서 실행할 때 지원한다.
- 최초 로드 1회, 더 낮은 점수 제출 생략과 계정 변경 시 전송 중단을 VM에서 확인. 실패 시 자동 재전송은 없다.

1. 기존 Worker 기록 API에 등급 환산을 연결하고 빌드 및 SQLite 등 16건 통과.
2. 계정 전환, 보스 시간, 원주율 UI 검증 보완 후 17건 통과. 최종 빌드 후 node --test tests/{game-records.test.mjs,source-owned-integrations.test.cjs,game-outcome-profiles.test.cjs,accounts.test.mjs,game-launcher.test.cjs} 총 40건 통과. health:strict, deployment-audit --strict, storage-audit --strict, architecture-ratchet 통과.
3. 로컬 SQLite와 VM 모의 검사로 실제 플레이와 기기 간 확인은 미실시. 다음은 태블릿 화면, 실제 점수 분포와 난이도 검수. 입력 일관성 검사는 자동 입력을 배제하지 못하므로 보상과 시즌 연결은 보류한다.
