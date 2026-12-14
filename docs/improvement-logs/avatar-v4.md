# Avatar V4

## 2026-12-14 · [PR #807](https://github.com/binyoun-cberi/kidscade/pull/807)

이 경로에 이전 로그 없음. 대상은 app/features/avatar/avatar-v4-runtime.js.

공용 아바타 V4 옷장 검수 후속 작업. 하의 보상 14종의 밑단·주머니·패턴과 초기 상의·신발 장식, 헤어 길이와 옆머리, 장갑·얼굴·등 장식을 조정했다. 기본 헤어의 일부 장식 착용 시 새싹을 가렸다. 리본은 원화에 포함돼 유지했다. 기존 아이템 ID, 획득 판정, 저장 방식과 계정 데이터는 변경하지 않았다.

- 1차 표본에서 평평한 정수리와 떠 있는 귀를 발견해 곡선 마스크와 착용 위치를 수정했다. 36개 조합 표본을 다시 확인했다.
- node --check app/features/avatar/avatar-v4-runtime.js에 해당하는 로컬 복사본 검사 통과. node --test tests/chibi-account.test.mjs tests/earned-wardrobe.test.mjs 9건 통과.
- 임시 Node Canvas 검사에서 일괄 실행이 중단돼 12회마다 캔버스를 초기화했다. 184개 선택값 인코딩 왕복, 5개 동작 표본 920회와 헤어 × 장식 384회 렌더링 완료. 일부 조합만 육안 검수했다.
- 다음 단계는 실제 태블릿에서 작은 크기의 식별성과 리본 중첩 검수. 일부 색상 변형은 기본 형태를 공유한다. 실제 브라우저 플레이와 CI 미확인. 유료 서비스·키·배포 변경 없음.
