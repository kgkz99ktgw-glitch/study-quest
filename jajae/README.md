# 조달자재 단가 조회

공사업체가 조달청 자재 단가를 품명·규격·지역으로 찾고, 수량을 넣어 견적 합계를 내는 홈 화면 설치형 웹앱입니다.

- **단가 조회**: 품명·규격 검색, 분류·지역 필터, 직전 단가 대비 변동과 이력
- **관심 / 견적함**: 자주 쓰는 품목 모으기, 수량별 금액과 합계, CSV 내보내기
- **자료**: 업체 단가표(CSV) 넣기. 관심·견적·업체 단가는 그 기기에만 저장됩니다.

## 조달청 단가 연결 (처음 한 번)

1. [공공데이터포털](https://www.data.go.kr)에서 아래 두 서비스를 찾아 **활용신청**합니다.
   - 조달청_나라장터 가격정보현황서비스 (시설공통자재: 토목·건축·기계설비·전기통신)
   - 조달청_나라장터쇼핑몰 품목정보 서비스
2. 이 저장소 **Settings → Secrets and variables → Actions → New repository secret**에 이름 `DATA_GO_KR_KEY`, 값은 발급받은 인증키로 저장합니다. 인증키를 코드나 앱 화면에 적지 마세요.
3. **Settings → Actions → General → Workflow permissions**에서 **Read and write permissions**를 고릅니다.
4. **Actions → 조달자재 단가 업데이트 → Run workflow**로 첫 수집을 합니다. 이후 매일 오전 5시 20분쯤(한국시간) 갱신됩니다.
5. 휴대폰에서 `https://아이디.github.io/study-quest/jajae/`를 열고 홈 화면에 추가합니다.

> API 주소와 항목 이름은 공식 명세나 실제 응답으로 아직 확인하지 못했습니다. 첫 수집이 실패하면 Actions 로그의 ‘실패’ 줄을 보고 `scripts/fetch-prices.mjs` 위쪽의 `SOURCES`, `MALL`, `F`와 `collect`의 조회 조건을 맞추세요.

> 로그에 `fetch failed`나 시간 초과만 나오면 GitHub 서버에서 조달청 API로 연결되지 않는 것입니다(개발 환경에서도 연결이 끊겼습니다). 그때는 국내 PC에 Node.js 22를 설치하고 `jajae` 폴더에서 환경 변수 `DATA_GO_KR_KEY`를 설정한 뒤 `node scripts/fetch-prices.mjs`를 실행하고, 바뀐 `data/prices.json`을 올리면 됩니다.

## 바꾸고 싶을 때

- 쇼핑몰에서 모을 품목: `config.json`의 `mallKeywords` (세부품명)
- 첫 수집 기간 / 보관 기간(개월): `firstMonths` / `keepMonths`
- 테스트: `node --test scripts/fetch-prices.test.mjs`

수집한 단가는 저장소의 `data/prices.json`에 들어가므로 저장소가 공개라면 누구나 볼 수 있습니다. 업체 단가표는 여기에 올라가지 않습니다.
