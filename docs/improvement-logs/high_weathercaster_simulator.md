# 기상캐스터 시뮬레이터 · high_weathercaster_simulator

2026-12-13 · [#802](https://github.com/binyoun-cberi/kidscade/pull/802) · 이전 개별 기록 없음

- 학생 아바타 V4 단일화. 기상캐스터 미리보기에 공통 V4 연결.
- 로컬 Edge에서 진입 HTML의 두 아바타 스크립트를 분리해 확장 코디와 걷기 프레임 생성 확인.
- [공통 검증 및 제한](./PLATFORM_AVATAR_V4.md) 참고. 전체 경기 미검증. 다음은 학생 계정으로 기상캐스터 미리보기 확인.

## 현재 상태 · 2026-12-16
- 게임 ID: `high_weathercaster_simulator` (data/games.json)
- 기준 main: `686155554ca398defea20f309e421614d9c6f60d`
- 코드: `games/high_weathercaster_simulator/index.html`, README.md
- 최신 상태: **부분 검증** (v9 V8 문법 및 모의 DOM 로직, 최신 CI·브라우저 미검증)
- 다음 시작점: PR #856 최신 CI와 실제 학생 아바타·오디오 포함 5단계 브라우저 플레이, 동점 지목 및 모바일 화면 확인.

### 2026-12-16 — 방송국 리워크 v8
- 요청: 기상캐스터 시뮬레이터 리워크.
- 기준: 기존 6개 고정 시나리오, 자료 탭 클릭만 요구, 예보 수정 복귀 없음, 3번 동일 권역 지목, 긴급 지역 문제에 명시적 도시 단서 부족, 복습에서 다시 방송 가능, 비동기 오디오 경합 가능성. 이전 #802 아바타 부분 검증 기록은 유지.
- 수용 기준: 관측 시간·자료 확인, 선택 수정, 서로 다른 지도 지목, 정답을 읽고 속보 진행, 가상 실제 기온/예보 비교, 완료 후 복습의 결과 재제출 방지. 기존 ID, URL, 지도 SVG, V4, 오디오, 저장 키, 75/15/10 점수 배분 및 SDK 계약 유지.
- 브랜치: `chat/weathercaster-newsroom-rework` · [PR #856](https://github.com/revernus-dev/kidscade/pull/856)

| 회차 | 변경 및 근거 | 검증 환경 | 결과 |
| --- | --- | --- | --- |
| 1 | index.html: 방송국 레이아웃, 단계 표시, 관측 노트와 게이트, 예보 복귀, 비교 권역, 오후 기온 및 결과 비교, 중복 완료 방지, 오디오/키보드 가드 | V8 new Function 문법 검사, 모의 DOM 및 SDK 스파이 | 문법 통과, 6개 시나리오 33개 조건 통과. 긴급 피드백 자동 전환의 읽기 시간 부족을 재검토 |
| 2 | index.html: 수동 다음 단계, 올바른 속보 피드백, 중복 선택 차단, 포커스, 음성 합성 표시 정정 | 동일 V8 문법 검사 및 모의 DOM | 문법 통과, 6개 시나리오 93개 조건 통과 (기온 정합성, 방송 4멘트/3지목, 긴급 모달 진행 차단, 수동 진행, 중복 입력·결과 방지, 100점 업적, 복습 게이트) |

- 실제 브라우저/모바일, 학생 계정, V4·TTS·BGM 실동작, 전체 npm 검사 미실행. 실제 플레이 재미 및 화면 품질 평가는 보류. 모의 DOM은 실제 렌더링/이벤트 동작을 보증하지 않음.
- 가상 오후 기온은 학습 시나리오에 맞추어 설정했으며 실황 API를 사용하지 않음. 새 시나리오 생성이나 시즌 랭킹 연동은 이번 범위 밖.
- GitHub PR 제출. main 병합·Cloudflare 배포·D1 변경·유료 API·비밀정보 접근 없음. CI 결과 미확인.

### 2026-12-16 — v9 편성표·생방송 판독 개선
- 요청: v8 이후 추가 개선. main은 v7 상태이고 #856은 아직 열려 있어 기존 작업 브랜치에 누적. 최신 main의 게임 코드/로그와 기존 PR을 비교했다.
- 기존 PR CI run 49674418838: kkwaekkori-browser-audit 성공(기상캐스터 브라우저 검증 아님), node-tests 실패. 직접 로그 확인: audio-integration.test.cjs의 과거 AI 기상 데스크 문구 고정 assertion이 v8의 관측 해설 변경과 불일치. BGM, TTS, 데스크 ID 및 읽기 버튼 assertion을 유지/보강.
- 회차 1: index.html 편성 덱, 유형별 지역별 3개 온도 패턴, 최고/최저 비교 과제, 동점 수용, 첫 선택 잠금, 결과 피드백. 6개 유형 × 3개 온도 패턴 × 2개 지목 과제 = 36개 조합. V8 inline 문법 및 모의 DOM/SDK 스파이 485개 조건 통과(20회 편성 덱 포함, 오디오 HTML assertion 포함).
- 회차 2: tests/audio-integration.test.cjs에 재현 가능한 회귀 테스트 추가. 최초 V8 실행에서 return 직후 줄바꿈으로 ASI 발생, trimStart 적용 후 동일 저장 테스트 본문을 V8 assertion 하네스에서 480개 assertion 통과. 실제 Node CI는 아직 확인되지 않음.
- 변경 파일: 게임 index.html, README.md, tests/audio-integration.test.cjs, 개선 로그 및 INDEX. 기존 지도, V4, 오디오, SDK 결과 및 점수 비중 유지. 지역별 수치 변형이며 동적 물리 기상 엔진은 아님. 근무 번호는 세션 내 진행 표시만 제공.
- PR: [#856](https://github.com/revernus-dev/kidscade/pull/856) 갱신. main 병합/배포/D1/외부 API/비밀정보 접근 없음. 실제 브라우저 및 모바일, 계정, 오디오·TTS·V4 실동작 미검증.
- 다음: 최신 PR CI 통과 확인 및 실제 브라우저에서 관측→방송→속보→결과, 동점 지목, 모바일 조작 검수. 이후 강수 이동·바람 변화까지 동적 사례 확대.
