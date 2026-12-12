# 새싹 옷장 V4
2026-12-12 · 공통 기능 · 기존 V4 로그 없음 · 부분 검증
- 기준 main 7ac180435c3e76c5a3601808c779f92dc1688d70 / feature/pixel-v4-fitting-room-7ac18 / [PR #794](https://github.com/binyoun-cberi/kidscade/pull/794)
- 승인한 A/B 코디를 독립 원형으로 구현. 기존 게임, 계정과 구매 정보 변경 없음.
- 1차 avatar-v4.html, assets/avatar-v4/seed-pair.png 구성. 로컬 HTTP 접근 실패 후 Edge 헤드리스에서 PNG 내장본 검사. 인접 머리 잔상과 프리셋 줄바꿈 발견.
- 2차 캔버스 경계와 버튼 스타일 및 윙크 수정. 임시 node qa.cjs 실행. 16조합 렌더 결과 구별, 3동작 중간 상태 구별, 랜덤·이전·기기 저장 확인. node clean.cjs 1120×740 화면 확인.
- 외부 이미지 배포 경로, 실제 태블릿 및 CI 미검증. 병합·배포 안 함.
- 다음은 하체 전용 걷기 프레임, 모션 중 목·발 정렬 및 실기기 확인. 현재 인사와 점프는 레이어 기반 미리보기.
- 병합 준비 중 #793과 INDEX 충돌 확인. 두 기록을 보존하고 최신 main 검사 설정 유지.
