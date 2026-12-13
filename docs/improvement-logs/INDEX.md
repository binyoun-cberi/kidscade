# 개선 이력 목록

게임별 기록은 `<game-id>.md` 파일로 관리합니다. 게임 ID는 `data/games.json`에서 확인합니다.

**초기 상태 (2026-11-07):** 지속 개선 이력 구조만 설치했습니다. 이전 대화의 코드 수정이나 테스트를 검증 없이 이곳에 소급해 기록하지 않습니다.

새 게임별 로그를 작성할 때 아래 표에 추가합니다.
| 게임 ID | 게임명 | 이력 파일 | 다음 시작점 |
| --- | --- | --- | --- |
| `high_quarantine_17` | 격리구역 17 | [개선 이력](./high_quarantine_17.md) | 7차 보상 실플레이 |
| `high_byeokrando_voyage` | 벽란도 상행기 | [개선 이력](./high_byeokrando_voyage.md) | 7차 보상 실플레이 |
| `high_outbreak_korea` | OUTBREAK KOREA | [개선 이력](./high_outbreak_korea.md) | 7차 보상 실플레이 |
| `high_story_builder` | 이야기 만들기 | [개선 이력](./high_story_builder.md) | 문맥별 오검출 점검 |
| `swipe_spelling` | 마춤뻡 뀌주 | [개선 이력](./swipe_spelling.md) | 실기기 스와이프 및 복수 정답 검수 |
| `matter_playground` | 물질 놀이터 | [개선 이력](./matter_playground.md) | 기어·피스톤 및 실제 WASM 회귀 검사 추가 · CI 확인 |
| `hell_departure` | 지옥출발 | [개선 이력](./hell_departure.md) | 운영 카탈로그 및 실제 조작 확인 |
| `picture_slide` | 그림 조각 탐험 | [개선 이력](./picture_slide.md) | PR CI와 교실 태블릿 터치 검증 |
| `tod_mot_chatgetda_kkwaekkori` | 못 찾겠다 꾀꼬리 | [개선 이력](./tod_mot_chatgetda_kkwaekkori.md) | PR #757 병합 완료 · 소도시 버스 플랫폼 대기·실기기 FPS·시각 검수 · 7차 보상 실플레이 |
| `high_seed_fc_manager` | 풋살 히스토리그 | [개선 이력](./high_seed_fc_manager.md) | PR #766 팀별 전력·12시즌 검증 및 실기기 갤럭시탭 조작·FPS 점검 |
| `high_ota_typographic_horror` | 오타 — 이름을 잃어버린 밤 | [개선 이력](./high_ota_typographic_horror.md) | PR CI와 실제 Chrome 플레이, 창문 렌더링 검증 |
| `squid_survival` | 꼴뚜기 게임 | [squid_survival.md](./squid_survival.md) | PR CI 확인, 6관문 모바일 플레이 검증 |
| `high_corn_maze` | 옥수수밭 탈출 | [high_corn_maze.md](./high_corn_maze.md) | 품질 생성기 PR 검증 · 실제 학생 플레이 및 저사양 모바일 FPS 측정 |

| `high_bridge_builder` | 다리야 버텨줘! | [high_bridge_builder.md](./high_bridge_builder.md) | Chromium 실제 플레이 8개 대표 레벨 통과·점 찍기 버그 수정; 갤럭시탭/iPad 실기기 검증 |

| `probability_dice_survival` | 운명의 주사위 | [probability_dice_survival.md](./probability_dice_survival.md) | CI 브라우저 검사 및 Chromium 프로필 정리 재검증 · 7차 보상 실플레이 |
| `another_earth` | 또 다른 지구 | [개선 이력](./another_earth.md) | 독립·병합 영토 강조와 지도 옆 이름 입력 · 수업 첫인상과 실기기 확인 · 7차 보상 실플레이 |

| `zombie_rescue` | 우리 동네 좀비 대소동 | [개선 이력](./zombie_rescue.md) | 주민 채팅·긴급 위치 이동·3D PR CI 및 실제 브라우저/태블릿 검수 |
| `korea_puzzle` | K-퍼즐 지도 맞추기 | [개선 이력](./korea_puzzle.md) | 세계 전체 작은 나라 이름·태블릿 터치 확인 |

| `yi_sun_sin` | 이순신 | [개선 이력](./yi_sun_sin.md) | 무한 해전 브라우저·태블릿 플레이 및 밸런스 검수 |

- [플랫폼 안정화 — 추천 홈 초기화](./PLATFORM_HOME_STABILITY.md) — 제한 시간과 중복 마운트; 브라우저 검증 대기

작성법: [README](./README.md) · [템플릿](./TEMPLATE.md)

## 게임 공통 기능

- [플랫폼 안정화 — 배포 순서](./PLATFORM_DEPLOY_STABILITY.md) — 오래된 배포 차단; 실제 CI 확인 대기

- [20분 이내 복귀 시 ▶ 계속하기, 구글 한국어 음성 우선·환영 화면 및 60초 퍼센트 바](./PLATFORM_RETURN_NUDGE.md) — 로비/iframe 공통, 진행률 0~100% 및 브라우저 감사 추가 · 갤럭시탭 실기기 검증 대기

- [플랫폼 안정화 — 자동 업데이트](./PLATFORM_STABILITY.md) — 예약 경쟁/중복 초기화 검증; PR CI 및 배포 순서·추천 홈 복구 검증 대기

- [새싹 옷장 V4](./PLATFORM_AVATAR_V4.md) — [#803](https://github.com/binyoun-cberi/kidscade/pull/803) 후기 의상과 헤어 개선 · 게임 축소 화면 검증 예정

- [V4 게임 성취 보상](./PLATFORM_AVATAR_REWARDS.md) — 7차 73개 후보 · 전략·도전 6개 추가 · 계정 권한/옷장 잠금 미적용

## 공통 검사

[PR 검사 선택 및 수동 실행](./ci-scope.md) · [#793](https://github.com/binyoun-cberi/kidscade/pull/793)

- [V4 검사 범위와 재현성 #795](./ci-scope.md) · [Word Siege](./language_word_siege.md) · [꾀꼬리](./tod_mot_chatgetda_kkwaekkori.md) · [V4](./PLATFORM_AVATAR_V4.md)
- [씨앗 배구](./high_seed_volleyball.md) · #800 V4.5 실기기 타점 검수

### [학생 V4 통합 #802](./PLATFORM_AVATAR_V4.md)

[기상캐스터 시뮬레이터](./high_weathercaster_simulator.md) · [숫자 타워](./low_math_number_tower.md) · [씨앗 베이스볼](./high_seed_baseball.md) · [보글보글 분식집](./job_bogle_bunsik.md) · [무한 연산: 무한루](./infinite_gugudan.md) · [과일 농장 주스 메이커](./low_juice_maker.md) · [한자 수호전: 8급](./hanja_survivors_8.md) · [K-트래블 마블](./korea_marble.md) · [프랙션 스미스](./high_fraction_smith.md) · [큐브 아키텍트](./cube3d.md) · [수식의 첨탑](./school_tower.md) · [우리나라 전통놀이 마당](./toddler_traditional_play_yard.md) · [꼴뚜기 게임](./squid_memory_bridge.md) · [생활월드 2D](./world-v2.md) · [생활월드 3D](./world-v3.md)
