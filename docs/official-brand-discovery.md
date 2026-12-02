# 브랜드 공식몰과 올리브영 상품 확인

**Brand catalog discovery watch**는 매일 24시간, 매시간 정각(한국 시간)에 브랜드 공식몰의
공개 상품 목록을 다시 확인한다. robots 정책에서 확인을 허용하지 않는 경로는 읽지 않는다.
이전 성공 스냅샷을 이어받으며, 일부 공식몰이 실패해도 해당 브랜드의 이전 목록은 보존한다.
상품 목록은 건마다 브랜드 공식 주소와 확인 출처를 남긴다.

올리브영은 별도다. 설정이 없으면 공개 검색으로 확인한 소량의 샘플만 교차 확인한다.
올리브영 또는 공급처가 사용을 허용한 JSON 피드가 있다면 GitHub Actions 비밀
`OLIVEYOUNG_APPROVED_FEED_URL`에 HTTPS 주소를 등록한다. 형식은
`data/oliveyoung-discovery-seed.json`과 동일하다. 설정 후 예약 실행이 피드 원본을 받아
브랜드 검수와 연결한다. 응답 실패 시 샘플을 전체 목록으로 가장하지 않는다.

두 보고서 모두 GitHub Actions의 `official-brand-discovery` 아티팩트에 저장한다.
기획·증정 구성은 단품의 성분이나 구매 링크를 상속하지 않는다. 수집 결과는 검토 대상이며
운영 추천·판매 상태 또는 전성분을 자동 확정하지 않는다.

## 발견한 제품의 검수 대기 목록

`dearsince/product-discovery-queue` 브랜치의 기본 후보 파일
`data/product-discovery-backlog.json`과 확장 후보 파일
`data/product-discovery-extra-sources.json`은 전성분 확인 전에도 제품의 존재와 출처를
기록하는 조사 대기 목록이다. 두 파일의 `candidates` 형식을 읽으며, 같은 제품명이라도
용량·제형·옵션이 다르면 `candidateId`를 기준으로 구분해 보존한다.
쿠팡·화해는 신규 후보 수집에서 제외하지만, 과거에 기록된 후보는 계속 읽을 수 있다.

**Catalog evidence batch**의 `recheck` 작업은 해당 브랜치를 한 번 확인한 commit SHA로
고정하고 두 JSON 파일만 읽는다. 브랜치나 파일이 없으면 누락된 선택 입력으로 기록하며,
네트워크·권한 오류나 손상된 JSON은 실행 실패로 표시한다. 읽어 온 후보는
`data/product-discovery-review-ledger.json`의 검수 상태와 대조해
`product-discovery-review-queue.json`으로 만들고, 기존 공식 검수 결과와 함께
`catalog-recheck` 아티팩트에 보관한다. 실행 요약에는 후보 상태별 수와 입력 파일 상태를 남긴다.

이 출력의 목적은 `review_triage_not_recommendation`이며 검수 대기와 추천 승인은 별개다.
후보를 공식 전성분 검증기에 직접 전달하지 않는다. 이후 제품·용량·버전과 전성분,
추천 근거를 확인한 결과만 기존 공식 검수·추천 승인 절차로 넘긴다.
