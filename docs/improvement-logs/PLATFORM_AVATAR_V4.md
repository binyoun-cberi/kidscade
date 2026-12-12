# 새싹 옷장 V4
2026-12-12 · 공통 기능 · 기존 V4 로그 없음 · 부분 검증
- 기준 main 7ac180435c3e76c5a3601808c779f92dc1688d70 / feature/pixel-v4-fitting-room-7ac18 / [PR #794](https://github.com/binyoun-cberi/kidscade/pull/794)
- 승인한 A/B 코디를 독립 원형으로 구현. 기존 게임, 계정과 구매 정보 변경 없음.
- 1차 avatar-v4.html, assets/avatar-v4/seed-pair.png 구성. 로컬 HTTP 접근 실패 후 Edge 헤드리스에서 PNG 내장본 검사. 인접 머리 잔상과 프리셋 줄바꿈 발견.
- 2차 캔버스 경계와 버튼 스타일 및 윙크 수정. 임시 node qa.cjs 실행. 16조합 렌더 결과 구별, 3동작 중간 상태 구별, 랜덤·이전·기기 저장 확인. node clean.cjs 1120×740 화면 확인.
- 외부 이미지 배포 경로, 실제 태블릿 및 CI 미검증. 병합·배포 안 함.
- 다음은 하체 전용 걷기 프레임, 모션 중 목·발 정렬 및 실기기 확인. 현재 인사와 점프는 레이어 기반 미리보기.
- 병합 준비 중 #793과 INDEX 충돌 확인. 두 기록을 보존하고 최신 main 검사 설정 유지.


### 2026-12-12 · [PR #795](https://github.com/binyoun-cberi/kidscade/pull/795) · 검사 범위 및 재현성
- 기준 a0ef68aae36fa14d1bf6ab2e687f3be81eb62af9 · ci/isolated-v4-gate-a0ef68 · 부분 검증 · 미병합·미배포
- #794 병합 및 Cloudflare 배포 성공. 실서비스에서 니트와 눈웃음, 저장·새로고침, 랜덤·이전 및 동작 버튼 확인.
- 독립 제작실 전용 tests/avatar-v4.test.cjs 추가. Edge 원화 내장본으로 node --test tests/avatar-v4.test.cjs 2/2. 16조합, 세 동작, 구매 없이 저장·복원, 좌표·넘침 확인. 화면 디자인 및 운영 코드는 그대로 유지.
- 다음은 전용 걷기 프레임과 실기기 검수. 전체 워크플로 결과는 ci-scope.md 참조.

### 2026-12-13 · 학생 개인 3D Chibi 퇴역
- 기준 main a63a94f98404ed8a63dce572a26581df76ee3ee6 / fix/retire-student-chibi-a63a9 · 부분 검증 · 미병합·미배포.
- 학생/비로그인에게 3D 탭·프로필을 숨기고 직접 account/preview 진입 및 모드 메시지를 차단. 교사 개인 Chibi와 전역 관리자 제작실 보존; 중복 픽셀 내부 3D 바로가기 제거. 기존 학생 Chibi는 서버 동기화 시 기존 값만 보존하고 새 값은 받지 않음. 게임 모델/GLB 및 2D 저장/구매 변경 없음.
- 구문 검사 래퍼에서 import.meta 및 shebang 처리 오류를 보정 후 V8 Function 구문 6개 및 역할·보존·UI 정적/모의 13조건 통과. Node 회귀 및 Chrome 학생 차단/교사 의상 검사를 추가했으나 실제 브라우저/CI 미실행. #797은 별도 V4 스택으로 이 변경을 병합 후 반영해야 함.
- 다음: PR CI 확인, 실제 학생/교사 전환, 기존 저장 데이터 및 게임 확인. [PR #798](https://github.com/binyoun-cberi/kidscade/pull/798) · main 직접 병합/배포 없음.
