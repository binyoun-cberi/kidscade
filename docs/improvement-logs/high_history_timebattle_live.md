# 역사 타임배틀 LIVE — 개선 이력

- 게임 ID: `high_history_timebattle_live`
- 주요 코드 위치: `games/high_history_timebattle/history_timebattle.html`
- 최신 상태: **부분 검증**
- 마지막 갱신일: 2026-12-16
- 다음 시작점: PR CI 및 실제 브라우저 음악 재생 확인.

## 작업 기록

### 2026-12-16 — 선택형 배경음악 (부분 검증)

- 요청: 역사 게임에 연주 음원을 적용.
- 기준: main 1036e89f291d4033b1cc6b77fa68eb11016cc1ab. 기존 효과음 유지, 기존 게임별 개선 로그 없음(404 확인).
- 수용 기준: 명시적 선택과 재생, 반복·음량·음소거, 숨김 일시정지, 파일 교체/종료 정리. 원곡 이용 권리 미확인으로 공개 저장소에 음원 파일 미수록.
- 회차 1: `games/high_history_timebattle/history_timebattle.html` 및 공통 `history-local-bgm.js` 변경. 브랜치 파일 재조회 후 마운트 1개·대상 일치 확인. V8에서 실제 JS를 모의 DOM/Audio로 실행해 7개 검사 통과: 자동재생 없음, 반복·음량, 공통 음소거, 숨김 일시정지, 잘못된 파일 거부와 해제, 확장자 대체, 종료 정리.
- 실제 게임 플레이·모바일 음원 재생·전체 CI·빌드 미실행. 학생 기록, DB, 배포 설정 미변경.
- 작업 브랜치: `chat/history-local-bgm-20261216`. [PR #863](https://github.com/revernus-dev/kidscade/pull/863) 작성 시점 미병합·미배포.
- 다음 시작점: PR CI, 실제 브라우저에서 MP3 선택 후 반복·음소거·게임 전환 확인. 기본 내장 음원은 재배포 권한 확인 후 별도 추가.
