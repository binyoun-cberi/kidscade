# 지도 데이터

## 증평읍 읍내

- `jeungpyeong.json`은 2026-12-06에 Overpass로 가져온 © OpenStreetMap contributors 데이터의 읍내 발췌본이다.
- 범위는 북위 36.7725–36.7985도, 동경 127.564–127.600도다.
- 도로 연결 ID, 건물 윤곽, 하천, 녹지, 교량, 철도 및 공공 지명만 게임에 사용한다. 플레이 인구와 작전 목표는 게임 설정이다.
- [OpenStreetMap 저작권 및 출처](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- 지도 파일은 다른 지도를 조회하는 서비스가 중단되어도 게임과 같은 서버에서 내려받을 수 있다. 사이트에 접속한 상태에서 외부 지도 서버 없이 증평 지도를 열 수 있다.

## 동네 검색

- `places-ko.json`은 [GeoNames 한국 자료](https://download.geonames.org/export/dump/KR.zip)의 2026-12-06 다운로드본을 사용한다. © GeoNames, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- 정주 지명에서 한국어 이름, 좌표, 별칭을 추려 검색용 JSON으로 변환했다. 검색어는 브라우저 내부에서 처리하며, 선택한 곳의 공개 좌표로 OpenStreetMap 도로와 건물을 요청한다.
