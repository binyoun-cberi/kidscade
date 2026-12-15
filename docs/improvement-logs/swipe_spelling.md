# 마춤뻡 뀌주 — 개선 이력

- 게임 ID `swipe_spelling` · 2026-12-12
- 기준 main에서 분기한 `fix/swipe-spelling-context-1212` · 코드 및 테스트 c0fae04
- [PR #790](https://github.com/binyoun-cberi/kidscade/pull/790) · 부분 검증 · 미병합 · 미배포
- 기존 로그 없음. 사용자 요청은 앞선 UI, 난이도, 문항 및 플레이 평가에서 드러난 문제 해결.

## 현재 남은 문제

다음 시작점은 태블릿 실기기에서 긴 문장과 스와이프를 확인하고 811문항 전체의 표준어 및 복수 정답 여부를 대조하는 일이다. 적응형 난이도와 별도 스테이지는 구현하지 않았다. 기존 저장 키를 유지하며 교체된 일부 단어의 과거 오답은 보존하되 출제하지 않는다.

## 작업 기록

### 2026-12-12

1. 마춤뻡 뀌주.html 및 data/spelling-quiz-expanded.js. 기존 11문제 종료 시 12/11 및 55%, 빈 조건 0%, 반복 틀 360개를 확인했다. 문맥 빈칸으로 교체하고 보기를 직접 선택하게 했다. 조사 검사에서 야반도주 뒤 두 오류를 수정했다. 출제 중복, 실제 분모, 숙달 및 점수도 수정했다.
2. tests/swipe-spelling.test.cjs. 로컬 파일명만 바꾼 `node --test sw12_test.cjs`에서 첫 실행은 테스트 환경의 setTimeout 누락으로 실패했다. 타이머 대역 추가 뒤 1/1 통과. 52개 조합, 811키, 925점, 오답 한 개, 숙달과 재진입을 확인했다.
3. Edge headless --dump-dom 자동 진행 및 synthetic pointer 이벤트로 선택을 확인했다. 1000×676에서 해설 화면 높이가 704px라 여백 조정 후 676px로 재확인했다. --screenshot으로 정답 화면을 확인했다. 실제 학생 플레이 및 전체 CI 미확인.

기존 자산과 저장소를 재사용했다. 서버, 배포, 유료 API, 키, 학생 기록에는 접근하거나 변경하지 않았다.

### 2026-12-12 디자인 수정 · [PR #790](https://github.com/binyoun-cberi/kidscade/pull/790)

요청은 획일적인 디자인 개선과 질문의 정답 노출 확인. 브랜치 fix/swipe-spelling-context-1212, 미병합·미배포.
1. 마춤뻡 뀌주.html의 세 화면을 공책, 직접 그린 SVG 연필, 교정 표시로 통일했다. Edge --screenshot으로 시작, 빈칸, 결과 화면을 확인했다. 좁은 화면은 510px 창으로 확인했다.
2. data/spelling-quiz-expanded.js의 날짜 문항을 소풍 예시로 변경했다. tests/swipe-spelling.test.cjs에 보기 문자열 누출 검사를 추가했다. Edge --dump-dom에서 문맥 360개 모두 선택 전 질문에 두 보기가 없고 선택 후 완성 문장이 맞는지 확인했다.
3. 채점 전후 화면에서 보기 위치 변화와 두 번 출력된 화살표를 발견했다. 해설 공간을 확보하고 중복 기호를 지웠다. 1024×768 전후 캡처 및 node --test sw12_test.cjs (로컬 파일 경로 치환) 1/1 통과. 실기기와 전체 CI는 미확인. 다음은 긴 문장과 실제 손가락 스와이프 확인.

### 2026-12-12 · [PR #790](https://github.com/binyoun-cberi/kidscade/pull/790) 병합 전 호환성 수정

fix/swipe-spelling-context-1212 · 공유 문제은행 변경 후 Actions 48968793532에서 tests/story-builder-spelling.test.cjs의 규칙 1300개 조건 실패. games/high_story_builder/game.js에서 빈칸을 완성 문장으로 검사하고 단어 경계를 확인한다. 기존 검사 기준 유지. 금새는 기존 별도 규칙에서도 검출되어 문맥 보호 사례로 들이키다를 검사했다. node --test tests/story-builder-spelling.test.cjs tests/swipe-spelling.test.cjs 37/37 통과, 규칙 1381개. 이야기 만들기 실기기 미검증. 다음은 기존 금새 문맥별 오검출 점검. 기록 시점 미병합·미배포.

## 2026-12-13 · 성취 보상 [#804](https://github.com/binyoun-cberi/kidscade/pull/804)
- SDK 결과 연결, 일반 20문제 최초 정답 18개 이상만 주근깨 후보. 재출제/오답복습은 최초 정답에 미포함. 기존 점수와 문제은행 보존. V8 Node 호환 모의 기존 테스트 1/1 및 공통 조건 통과. 실제 브라우저·계정·최신 CI 미검증. 다음은 실기기 및 옷장 연동. 미병합·미배포.

### 2026-12-15 · 개인 실력 랭크 확대 [PR #817](https://github.com/binyoun-cberi/kidscade/pull/817)

 20문제 첫 시도 정답 수 

- 기존 결과 화면과 game_records 연결. 배구는 듀스 두 점 차, 풋살은 같은 계정으로 진행한 정규 리그, 맞춤법은 일반 20문항, 다리는 단계별 최고 별만 집계한다. 배구 검증에서 듀스 누락을 발견해 수정했다.
- npm run build 통과. 파일 버전 검사 조정 후 Node 11개 파일 105건 중 101건 통과. 기록 13건 통과. seed-fc-manager의 분류, 효과음, 리플레이 인원, 저장 버전 4건은 변경 전 #816 기준으로도 실패. SQLite와 모의 검사이며 실제 기기 플레이는 미실시.
- 다음은 결과 화면과 난이도 검수. 입력 위조를 완전히 판별하지 못해 경쟁 보상 제외. 미병합·미배포.


### 2026-12-16 · 공통 결과 화면 파일럿
- 요청: 종료/보상 연출 우선 개편. 기준 main 211429ba1296b40ca57e675b8ef2bfaae5879388; 실제 기존 결과 판정, SDK 발행, 개인 랭크 제출 유지. 공통 app/platform/game-result.css를 사용하며 기존 버튼·저장 규칙 유지. 새 SP/아이템 지급 및 DB 변경 없음.
- 확인: 변경 JS/인라인 JS/4개 테스트 구문 파싱, 배구 실제 finish 함수 CPU 승/패 및 2인 3개 모의 DOM 사례 실행 통과(중복 종료/점수/랭크 분리). 실제 Node CI와 브라우저, 실기기 미실행. 맞춤법·다리 추가 회귀는 CI에서 확인 필요.
- 브랜치 ui/game-result-pilot-20261216; 공통 기록 game-result-ui.md 참고. 다음: 브라우저 결과 화면 및 실제 랭크/업적 알림 확인. 병합·배포 없음.
