# 학생 Google 로그인 · 7차

[PR #815](https://github.com/binyoun-cberi/kidscade/pull/815) · [학급 초대 #814](https://github.com/binyoun-cberi/kidscade/pull/814) 기반 초안. 공통 계정 기능으로 기존 google-students 로그 없음.

## 구현과 검증

1. 기존 학생 PIN 검증 직후에만 연결한다. 신규 가입은 초대 정원 확인, 학생 추가, 가입 영수증, Google 연결을 D1 batch로 묶었다. Google sub의 SHA-256만 식별자로 보관한다. 공개 키는 Google 고정 URL에서 가져오며 캐시는 최대 10분이다. 키 교체 시 캐시가 끝날 때까지 로그인이 일시 실패할 수 있다. ID 토큰과 이름, 이메일, 사진을 DB에 저장하지 않는다. 학생 세션만 발급한다. 인증 요청 시도는 서명 만료까지 재사용을 차단하고 이후 유효 인증 시 정리한다.
2. Node 24, 로컬 SQLite와 테스트 RSA 키로 서명·발급자·대상·만료·nonce·출처·PIN 실패, 기존 학생 데이터 보존, 다른 브라우저 세션의 /me, 동시 가입 시 정원 1회 사용을 확인했다. 처음 44건 통과. Worker 노출 조건과 연결 유효시간 검사를 추가했다. node --test tests/{class-invites,accounts,class-teacher-accounts,teacher-management,chibi-account}.test.mjs tests/account-ui-observer.test.cjs 최종 45건 통과.
3. #810·812·813 변경과 로컬 조합 시 worker/main.mjs 첫 줄 import 충돌 발견. import 위치 이동 후 다시 적용해 충돌이 없었다. 위 테스트에 cloud-saves, student-revision, profile-history, student-recovery, game-launcher를 더해 총 88건 통과. npm run health:strict, deployment-audit.cjs --strict, storage-audit.cjs --strict, architecture-ratchet.cjs 및 npm run build 통과. dist/app/platform/google-student.js 포함 확인. Chromium 실행 파일이 없어 실제 UI 검증은 못 했다.

## 활성화 전

- [Google 설정 안내](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid). Google Cloud Console → Google Auth Platform → Branding과 Audience를 검토하고 Clients → Create client → Web application을 선택한다. Authorized JavaScript origins에 학생이 접속할 실제 HTTPS 사이트의 location.origin을 입력한다. 경로, 쿼리, 마지막 슬래시 제외. 저장소에서 운영 호스트를 확정하지 못했다. JS 콜백 방식으로 redirect URI 또는 클라이언트 비밀키를 사용하지 않는다.
- 별도 승인 후 테스트 환경에서 0019와 0020 적용 여부를 확인하고 기존 계정 설정에 GOOGLE_CLIENT_ID(웹 클라이언트 ID), KIDSCADE_GOOGLE_ORIGIN(동일한 origin)을 설정한다. 신규 가입은 KIDSCADE_CLASS_INVITES=1 필요. 설정 제거 시 Google 경로와 버튼이 비활성화된다. 기존 세션과 연결은 유지된다.
- 실제 GIS 팝업, 학교 Workspace 제한, 감독 계정, 공용 태블릿과 PC 전환, 실패 시 PIN·QR 대체를 검증해야 한다. 기존 세션은 최대 400일이며 키즈케이드 로그아웃 후에도 기기의 Google 로그인 상태가 남을 수 있다. 공용 기기 세션 정책, 계정 연결 해제와 분실 복구, 학생 동의 절차 및 삭제 정책을 운영 전 검토한다. PIN 재설정만으로 Google 연결은 해제되지 않는다.
- 운영 DB, 실제 학생 데이터, Google 콘솔과 배포 설정을 변경하지 않았다. 원격 CI 전체 검증, 병합, 배포 미실시.
