# V4 아바타 — 게임 성취 보상 전환

- 사용자 요청: 남녀 기본 코디를 제외하고 모든 아이템을 해당 게임의 성취로만 해금. 게임별 성취 조건을 순차 검수·연결.
- 작업 범위: 플랫폼 공통, 게임 파일 및 계정 저장 변경 없음.
- 기준: main에서 생성한 `feature/avatar-achievement-rewards-phase1` (PR #803 이후). 카탈로그 173개, V4 184개 선택지.
- 상태: 부분 검증 / 실제 잠금 미적용 / PR 미병합·미배포.

## 2026-12-13 — 1차: 기존 성취와 아이템을 연결하는 읽기 전용 기반

- `app/features/avatar/avatar-achievement-rewards.js`: 부위·0부터 시작하는 옵션 ID로 12개 게임의 고유 보상 연결. 활성 업적 정의와 해금 시각을 모두 검사하고 후보/미완료/미지원/미배정/기본/잘못된 ID를 구분한다. 후보는 소유권이 아니며 브라우저 저장 값을 신뢰해 지급하지 않는다.
- 기존 아이템 ID 및 184개 렌더러 선택지 유지. 기본안은 헤어·눈·입·상의·하의·신발 각각 0/1과 장식 미착용/맨손 0: 총 16개 무료 선택지, 168개 보상 대상. 정확한 두 기본 코디 및 기존 V4 코디 처리 정책은 운영 전 확정해야 한다.
- 실제 코드에서 철기 진입, 연속 무폐기 출고, 야구 승리, 예보 3개 정답, 최심부 탐사 귀환, 15일 캠페인 완료, 블랙홀 도달, 먹이사슬 공존, 시험 합격, 랜드마크, 다세포, 연산 승리/콤보 이벤트를 확인했다. 운전면허는 game-over 기반 mastery가 아닌 성공 mission의 first_mission 정의를 사용. 연산 승리와 콤보는 별도 도전에서 달성 가능. 마라탕은 우선 기존 15일 완료 이벤트이며 흑자 조건은 아직 없음.
- `tests/achievement-system.test.cjs`: 실제 카탈로그, 렌더러 부위/옵션 이름, 기존 업적 정의, 중복 및 결측, 기본값, 복수 업적, 활성 여부, 다른 계정 상태를 전달할 때 미완료로 돌아오는 점을 검사하도록 추가.
- 실제 실행: V8 Function에서 저장소 원본 5개 JS 모듈(렌더러 메타데이터는 모의 document/URL, Canvas 미사용), 실제 games.json을 로드. 활성 정의 429개, 게임 173개, 12개 매핑에 대한 101조건 모두 통과. 정식 node:test, CI, 실제 브라우저 및 서버 검증은 미실행.
- 실패/제한: 활성 업적과 게임 결과 이벤트는 클라이언트에서 발생하므로 조작 방지 및 서버 권한 판정으로 간주할 수 없다. 모든 선택지를 일괄 잠그면 156개 미배정 보상을 얻을 수 없게 되므로 이 단계에서 옷장 및 계정 저장 경로를 연결하지 않음.
- 학생 정보, 키, 씨앗, 계정 및 원격 D1 변경 없음. 실제 배포 및 main 직접 푸시 없음.

## 다음 순서 (한 번에 제한된 묶음)

1. 기존 성취 규칙이 있는 교육/퍼즐/스포츠 게임부터 실제 발행 조건과 난이도 확인, 고유 아이템 연결. 예: 워드리스, 원소주기율표, 한자 사천성, 포물선, 씨앗 배구, 풋살 히스토리그, 마춤뻡 뀌주.
2. 나머지 게임의 커스텀 성공 지표를 게임 소스에서 확인하거나 추가. 단순 접속, 패배 반복, 임의 종료로 의상을 지급하지 않음. 168개 보상 대상 전체의 배정률과 충돌을 검사. 물질 놀이터는 업적 opt-out, 우리 동네 좀비 대소동은 rework이며 범퍼 룰렛·마피아·묵찌빠는 개인 성취 판정이 어려워 전용 보상 제외 후보. 필요시 다른 게임으로 재배치.
3. 서버가 확인 가능한 성취·계정별 소유권과 멱등 지급 설계, 학생 계정 동기화 및 기존 보유 정책 검토. 클라이언트 업적의 신뢰 한계 명시. 원격 D1 적용은 별도 승인.
4. 새싹 옷장에 잠금·진행률·획득 방법·게임 이동·보상 알림 추가. 랜덤 코디와 저장 검증도 동일 소유권 적용. 기본 코디는 항상 사용 가능. 교실 연령 및 공포·음성 등 접근성 대안 검토.
5. 전체 보상 조건이 실제 달성 가능한지 검사한 후 단계적 전환. 기존 V4 코드 포맷과 학생 데이터 보존, 실기기·계정 A/B 및 재로그인 회귀 확인. PR 병합·배포는 별도 승인.

- PR: [#804](https://github.com/binyoun-cberi/kidscade/pull/804), main 미병합·미배포.


## 2026-12-13 — 2차: 교육·퍼즐·전략 보상 확대 (같은 PR #804)

- 19개 추가, 총 31/168개 (18.5%), 미배정 137개. 기존 12개 매핑 및 V4 ID 유지.
- 추가 게임: hanja_sichuan, low_perfect_pitch, low_wordris, low_blind_elephant, science_periodic_memory, math_pi_memory, low_pong_battle, low_speak_jjoayo, low_word_blaster, low_pattern_lock, world_flag_master, low_one_stroke, number_maze, high_rule_lab, korea_marble, picture_slide, daily_english, low_parabola_battle, language_word_siege.
- 실제 게임 소스의 result/milestone 발행 경계와 업적 정의 대조. 17개는 기존 업적 사용. 포물선은 여섯 과녁 캠페인 성공, 워드 시즈는 방어전 승리 result에 기존 비활성 mastery 슬롯을 활성화.
- 검토 중 단순 scope 또는 outcome만 확인하면 중단/잘못된 유형도 일치할 수 있어 achievement-state.js에 선택적 where 필드의 정확 일치 검사를 추가. 두 신규 규칙은 completed, scope, clear를 모두 요구. 기존 규칙(구조에 where 없음)은 유지.
- 기존 정의 재사용의 한계: 그림 조각, 수의 미궁, 패턴 락, 규칙 실험은 10회 성공이며 서로 다른 문제를 강제하지 않는다. 하루 한 입 영어는 레슨/복습 완료 10회를 포함한다. 워드 블라스터는 10단어 조건으로 보스 승리까지 요구하지 않는다. 발음 게임은 기존 콤보 판정(입력 모드 포함)을 사용한다. 원주율은 기존 50자리 기준. 난이도와 반복 악용 여부는 실기기 검증 후 조정.
- 씨앗 배구, 풋살 히스토리그, 마춤뻡 뀌주, 다리야 버텨줘는 확인한 진입/주요 소스에서 적합한 완료 이벤트를 찾지 못하여 이번 매핑 제외. 다음에 실제 성공 경계와 SDK 연결을 함께 수정해야 한다.
- 변경: avatar-achievement-rewards.js, achievement-catalog.js, achievement-state.js, tests/achievement-system.test.cjs 및 개선 기록.
- 실제 V8 모의 실행: 실제 31개 매핑의 ID/카탈로그/업적 등록/상태 및 두 규칙의 성공·실패 조건 261개 통과. 별도 실제 handleGameEvent 및 메모리 저장 모의 실행에서 실패/중단/잘못된 scope/누락 상태 거부, 정상 성공 및 중복 이벤트 멱등 판정 20개 통과. 총 281개 조건 통과. 정식 node:test/CI, Canvas, 브라우저, 학생 계정 서버 검증은 미실행. 이전 101조건 검증과 별도.
- 다음 시작점: 씨앗 배구 경기 종료 및 풋살 1부 우승 경계, 맞춤법 퀴즈 정답 수/정확도, 다리 게임 단계 통과 이벤트를 먼저 연결. 이후 기존 로직을 활용하는 다음 게임 묶음. 기본안, 운영 잠금, 서버 권한 및 이전 코디 정책 미변경. PR #804 미병합·미배포.


## 2026-12-13 — 3차: 네 게임의 실제 성취 발행 추가

- 사용자 요청: 계속 진행. 기준 #804 head b77b4de, main a5f38a16. 35/168개 후보(20.8%), 미배정 133개.
- 1회: 씨앗 배구(high_seed_volleyball) 실제 finish에서 경기 결과 발행, 중복 종료 방지. 7점제 이상 CPU 승리만 스포츠 컷 보상 후보. 풋살(high_seed_fc_manager)은 최종 라운드 완료·1부·1위만 축구 셔츠 후보. 배치/2부/준우승 제외. 마춤뻡 뀌주(swipe_spelling)는 SDK 추가, 일반 20문제에서 최초 정답 18개 이상만 주근깨 후보(오답복습 제외). 다리야 버텨줘(high_bridge_builder)는 실제 차량 통과 성공에서 stage 결과와 bridge_crossing 고유 단계 milestone 발행, 서로 다른 20개만 별 장갑 후보. 게임 플레이 및 기존 저장키 유지.
- 2회: 기존 성공 횟수 기반 반복 악용을 다리에서 방지하기 위해 uniqueBridgeCrossings 지표에 유효 단계 1~40만 집계. 등록된 extra metric 지원, 활성 mastery 설명 수정, JS/cache URL 버전 갱신 및 기존 버전 고정 검사 갱신.
- 검증: V8 Function으로 실제 변경 JS 및 맞춤법 인라인 구문 확인. 전체 35개 매핑과 활성 업적 정의(435개), 실패/중단/오답복습/중복 다리 등 200조건 통과. V8 Node 호환 모의 하네스에서 기존 맞춤법 1개 및 다리 상호작용 6개 테스트 7/7 통과(40단계 경로 포함). 실제 소스에서 배구 finish/풋살 finishRound를 추출한 모의 검증에서 승패·중복 및 배치/2부/미완주/준우승 제외, 1부 우승 이벤트 확인. 회귀 테스트 추가. 기존 2차 CI 49089883051은 cancelled. 최신 CI/정식 Node/실기기/계정 권한은 미검증.
- 변경 게임 JS/HTML, data/games.json, achievement-state.js, achievement-catalog.js, avatar-achievement-rewards.js, tests/achievement-system.test.cjs, tests/swipe-spelling.test.cjs, tests/bridge-builder*.test.cjs, tests/seed-futsal.test.cjs 및 개선 기록. 아이템 권한·학생 데이터·씨앗·원격 D1·배포 설정 변경 없음.
- 이전 시즌 우승의 소급 해금은 하지 않음. 배구 난이도는 모든 CPU 난이도 허용, 맞춤법은 일반 20개 출제 가능한 필터 인정. 다리는 순서와 무관하게 20개 고유 단계 성공. 기존 업적의 신뢰 한계 및 미배정 의상 잠금 미적용 유지.
- 다음 시작점: 실제 결과 발행이 이미 있는 액션/모험/생존 게임 묶음과 아직 남은 퍼즐의 고유 클리어 보상 검수. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) 미병합·미배포.


## 2026-12-13 — 4차: 액션·모험·생존 11개 추가
- 기준 #804 head 8344bd9, main a5f38a16. 46/168개(27.4%), 미배정 122개. 기존 35개 유지.
- 실제 result 경계 확인: high_corn_maze 탈출(비공포 모드도 허용), yi_sun_sin 역사 해전 승리(옥포만 강제하지 않음), squid_survival 6라운드 승리, high_ota_typographic_horror 엔딩, high_midnight_diner 10회 안전한 한입 및 승리, high_folklore_night_guard 6일차 특별 근무, high_haunted_school_exorcist 8회 봉인 및 성공. 기존 이벤트 재사용.
- hell_departure 일반 모드 30단계 성공 이벤트 추가, openmon_expedition 기존 포획 milestone에 누락된 SDK 로드 추가(5종 포획, 진화 강제하지 않음), trivia_drift_survival 기존 성공 엔딩을 정식 SDK result로 연결, high_code_quest 실제 임무 성공에서 40개 모두 완료 판정 추가(기존 완료 기록 포함). 카탈로그/스크립트 캐시 버전 갱신.
- 변경: 4게임 진입 HTML, 표류 game-2.js, 버그월드 topdown-game.js, data/games.json, achievement-catalog.js, avatar-achievement-rewards.js, tests/achievement-system.test.cjs. 기존 저장 형식, 게임 진행, 학생 데이터, 서버/배포 설정 변경 없음.
- 검증: 실제 저장소 소스를 V8 Function으로 로드하여 전체 46개 매핑과 445개 활성 정의, 성공/실패/중단/잘못된 scope/조건 부족 및 중복 포획, 버그월드 40개 임무와 꼴뚜기 6개 라운드 확인 총 304조건 통과. 수정 JS/인라인 구문 검사 통과. 실제 게임 플레이, 정식 node:test, 최신 CI, 서버 소유권은 미확인. 공포 게임 보상에는 비공포 대체 경로를 아직 만들지 않음.
- 다음 시작점: 나머지 액션(교실전쟁, 멍멍 곱셈 러너, 바람을 타고, 남극 탐험 등) 및 직업·경영·창작 게임의 실제 이벤트를 검사해 후보 확대. 미배정 잠금 금지 유지. PR #804 미병합·미배포.


## 2026-12-13 — 5차: 직업·경영·시뮬레이션 14개
- 사용자 요청: 계속. 기준 #804 head 2673d32. 60/168개(35.7%), 미배정 108개. 기존 46개 연결 유지.
- 실제 이벤트 재사용: 관제탑 6대 이상 사고 없이 근무 성공, 논두렁 너머 최초 수확물 판매, 싹싹 정리왕 주방 의뢰 완수, 촌장 자치 마을+신뢰 90(두 업적 별도 달성 가능), 에코폴리스 복원율 90%, 주스 5주문 완주.
- 8게임 실제 성공 경계 추가/SDK 보완: 네일 별4개 콤보3 이상 성공 주문, 경찰차 서로 다른 3종 임무, 드론 튜토리얼 제외 3종 임무, 진료 6명 중 5명 성공, 담임교사 8일차 최종 시험 성공, 문방구 90% 정확도, 아이스크림 10주문, 샌드위치 8주문. 기존 게임 저장/점수/조작 유지. police/drone 고유 임무 지표는 각 게임의 유효 타입 5개만 허용, 반복/잘못된 키/튜토리얼 제외. 의학 조건은 게임 판정이며 현실 진료 지침이 아님.
- 변경: achievement-state.js, achievement-catalog.js, avatar-achievement-rewards.js, tests/achievement-system.test.cjs, data/games.json, 위 8게임의 진입 HTML/성공 처리 JS(경찰 loader 포함) 및 개선 로그.
- 실제 V8 검사: 60개 매핑, 활성 정의 457개, 정상/실패/중단/조건 부족/중복/튜토리얼 제외 및 복수 업적 368조건 통과. 변경 게임의 JS 및 인라인 스크립트 9개 구문 검사 통과(ES import 제거 후 구문 검사). 경찰/드론 실제 종료 함수 추출 모의 및 기존 카탈로그 버전 수 유지 7조건 통과. 정식 node:test 및 이 단계 실제 브라우저 미실행.
- 이전 4차 CI 확인: Destiny Dice standalone smoke 49092330193, Chat-assisted game quality audit 49092330207, Bridge Builder real-browser playthrough 49092330184 성공. architecture 49092330188 실패: catalogManualVersionPins 72 / max 69, 이후 검사 스킵. 새로 추가된 수동 카탈로그 버전 6개(4·5차 합계)를 제거하고 기존 핀만 갱신; 실제 ratchet 정규식 기준 69/69. 전체 최신 CI는 별도 확인 필요.
- 제한: 이미 최초 판매를 마친 농장 기록의 소급 인정은 미구현, 새 보상 UI/서버 소유권/기존 코디 및 난이도 검수 미완료. 실제 학생 계정, 원격 D1, 씨앗, 배포 설정 변경 없음.
- 다음 시작점: 남은 직업/경영 게임(타코야키, 그릴, 분식집, 피자, 버거, 메트로, 격리구역, 벽란도 등) 및 액션/창작/유아 게임을 확대. 기존 실제 성공 이벤트 우선. PR [#804](https://github.com/binyoun-cberi/kidscade/pull/804) 미병합·미배포.


## 2026-12-13 — 6차: 남은 식당 및 생활 경영 7개, 이전 CI 회귀 수정
- 사용자 요청: 계속. 기준 #804 head 76ad2f6, main a5f38a16. 67/168개(39.9%), 미배정 101개.
- 7개 실제 성공 경계에 SDK 연결: 타코야키 12구 팬 주문 성공 및 마감, 그릴 일반 5라운드 A등급(360점), 분식집 목표 매출 5,200원, 피자 분수 주문 5콤보, 버거 5콤보, 메트로 5개 이상 도시 운행 및 월 흑자, 우리 동네 마트 한 주 결산 및 직접 요리 3끼. 기존 저장/게임 진행 유지. 새 mastery 정의 및 후보 매핑, 회귀 테스트 추가.
- 5차 CI 49096909754 architecture 실패(공통/영향 검사 7개 실패), 주사위 smoke 49096909755, 다리 브라우저 49096909773, 품질 audit 49096909805 성공. 실패 원인: 이전 미배정 아이템 고정 검사 1개, 드론 버전 2개, 경찰 버전 2개, 샌드위치 URL 1개, 담임 스크립트 버전 1개. 동적 미배정 탐색 및 실제 버전에 맞게 검사를 갱신. 경찰 별도 root 진입에도 SDK와 최신 loader 연결.
- 6차 검토: 분식집 빌드 스크립트가 카탈로그 버전을 v33으로 다시 덮어쓰는 것을 발견하여 v34로 통일. 기존 root 진입·스크립트·카탈로그·버전 검사와 fallback index 갱신. 메트로/마트 기존 핀 갱신, 신규 핀 미추가. 카탈로그 ratchet 69/69 유지.
- 실제 V8 모의 판정 374조건 통과(전체 67개 매핑/등록 정의 464개, 정상·실패·부족·연습·중단·중복 ID·핀 수). 구문 검사 6개 통과, 분식집은 import.meta가 Function 환경에서 실패하여 import/meta를 모의 치환 후 구문 검사 통과(총 7개). 실제 Node 전체 검사/최신 CI 및 6차 실기기 플레이 미확인.
- 변경: 위 게임 HTML 및 runtime, 공통 achievement-catalog.js, avatar-achievement-rewards.js, tests/achievement-system.test.cjs, 데이터/버전 검사, 경찰/분식집 legacy 진입, 분식집 빌드 스크립트, index_base.html, 로그. 서버·학생 데이터·원격 D1·씨앗·배포 설정 변경 없음.
- 남은 경영 게임 격리구역 17, 벽란도 상행기, OUTBREAK 등은 적합한 성공 이벤트 미확정으로 이번 제외. 다음은 이 게임들과 액션·창작·유아 게임. 실제 옷장 잠금/소유권/소급/난이도 검수 미완료. PR [#804](https://github.com/binyoun-cberi/kidscade/pull/804) 미병합·미배포.

## 2026-12-13 — 7차 전략·도전 보상 6개
- 요청: 게임 성취 보상 계속. 격리구역 17, 벽란도 상행기, OUTBREAK KOREA, 또 다른 지구, 운명의 주사위, 못 찾겠다 꾀꼬리. 73/168개, 95개 미배정. 기존 블랙홀 중복 제외. 각 게임 로그에 판정과 제한 기록.
- 6차 49e5768 Actions 6개 성공 확인. 7차 achievement-catalog.js, avatar-achievement-rewards.js, tests/achievement-system.test.cjs 및 각 게임 진입/실행 코드 수정.
- V8에서 URL/global 환경 보완 후 매핑·활성 정의 및 13게임 판정 356개 확인 통과. 6개 게임 판정 구간 추출 모의 테스트 통과. JS 10개 구문 검사(모듈 import 제거). 전체 Node/실제 플레이·최신 CI 미확인. 다음은 iframe 전달 확인과 미배정 게임 연결. [PR #804](https://github.com/binyoun-cberi/kidscade/pull/804) · feature/avatar-achievement-rewards-phase1 · 미병합·미배포. 실제 옷장 잠금/계정 지급 없음.
