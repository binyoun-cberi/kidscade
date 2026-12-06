# 우리 동네 운전 연습 — 개선 이력

- 게임 ID: `job_driver_license` (기존 URL 유지)
- 주요 위치: `games/job_driver_license/`
- 기준: `main@0d7b215`, 이전 조작 보정 PR #780을 기반으로 하지 않음.
- 최신 상태: **부분 검증** (자동 코스 실행 및 Chromium, iOS/Android 실기기는 미확인)
- 날짜: 2026-12-06
- 확정된 사용자 요구: 예전 단일 시험 대신 짧은 운전 연습. 3D 주행 화면 안에 조작 버튼 표시.
- 다음 시작점: 실기기에서 세로·가로 연습을 하고, 학생이 후진 주차 안내만 보고 완료할 수 있는지 확인.

## 2026-12-06 — 운전 연습을 처음부터 다시 제작

- 기준: 3D 운전석, 시동/안전띠/변속 준비, 1종·2종 선택, 단일 장거리 시험. 수정 PR #780은 운영 미반영.
- 참고: [BeamNG.drive 초보자 가이드](https://www.beamng.com/game/support/portal/gameplay/beginner-guide/)의 짧은 개별 과제 및 자유 주행 구분, [City Car Driving](https://store.steampowered.com/app/493490/City_Car_Driving/)의 연습장과 도심 주행 구분, [Parking Mania](https://play.google.com/store/apps/details?id=com.mobirate.parkingmania1unity)의 한눈에 보이는 주차 목표. 공개 소개와 화면을 참고했으며 상용 게임 자체를 플레이하거나 에셋을 복제하지 않음.
- 변경: 반응형 Canvas 탑뷰. 별도 준비 없이 D에서 시작. 출발과 정차, 모퉁이, 똑바로 후진, 신호등, 후진 주차를 바로 골라 시작하고 자유 주행 가능. 접촉·신호 실수 후 같은 연습에서 이어가기. 기존 점수는 보존하며 새 연습 완료는 별도 로컬 저장. 게임 식별자 및 기존 URL 유지. 새 SVG 표지와 Canvas 그림은 직접 제작.
- 검증: 테스트와 브라우저 검증의 실제 실행 내역은 이 브랜치의 PR 참조. 실기기와 학생 플레이는 미확인.
- 작업 브랜치: `dot/driving-school-rebuild`. main 병합 및 Cloudflare 배포하지 않음.

## 2026-12-06 — 주행 화면 안 조작 버튼 및 3D 추적 시점

- 사용자 피드백: 조작 버튼은 게임 화면 안에 있어야 하고 3D를 선호함.
- 기준: PR #781의 2D 탑뷰와 지도 아래 분리된 조작 버튼 (`e959406`). 이전 시험장 코드를 되살리지 않고 연습 모듈과 저장 방식은 유지.
- 변경: 화면 안 하단에 핸들·기어·페달 배치. 차를 따라가는 3D 시점과 코스 전체를 내려다보는 3D 시점. 기존 Three.js 사용 및 자체 도형으로 차, 도로, 건물, 신호등 표시. WebGL이 꺼지면 같은 위치의 버튼으로 2D 플레이 가능.
- 검증: `node --test tests/driver-license.test.cjs` 9개 통과. Chromium 데스크톱과 휴대폰 터치 크기에서 화면 안 버튼, 시점 전환, 출발·정차 및 가속+조향 동시 입력 후진 주차 확인. iPhone/Android 실기기는 미확인.
- 작업 브랜치: `dot/driving-school-rebuild`, PR #781에 추가. main 병합 및 Cloudflare 배포하지 않음.
