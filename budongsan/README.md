# 부동산 브리핑

주제별 최신 부동산 뉴스를 모아 보는 홈 화면 설치형 웹앱입니다.
GitHub Actions가 하루 두 번(한국시간 오전 6:40, 오후 5:40) 언론사·정책브리핑 공식 RSS에서 기사를 모아 주제별로 나눠 `data/news.json`에 저장하고, 앱은 그 파일을 보여 줍니다.

주제: 오늘의 핵심 · 서울 아파트 · 청약·분양 · 대출·금리 · 정책·규제 · 세금 · 전세·월세 · 재건축·재개발 · 세종·지방

## 설치 방법

이 앱은 공부퀘스트 저장소의 `budongsan/` 폴더에 들어 있습니다. 공부퀘스트·플래너와는 따로 설치되는 앱이에요.

1. **Settings → Actions → General → Workflow permissions**에서 **Read and write permissions**를 선택하고 저장합니다.
2. **Actions** 탭 → **부동산 뉴스 업데이트** → **Run workflow**를 눌러 첫 수집을 합니다 (1분 정도).
3. 휴대폰 사파리에서 `https://아이디.github.io/study-quest/budongsan/`을 열고 **공유 → 홈 화면에 추가**를 누릅니다.

## AI 요약 켜기 (선택)

Anthropic API 키가 있으면 주제마다 "전체 흐름 한 줄 + 핵심 3가지"와 기사별 포인트가 붙습니다. API 사용료가 따로 듭니다.

- **Settings → Secrets and variables → Actions → New repository secret**
- 이름: `ANTHROPIC_API_KEY`, 값: API 키

키가 없어도 기사 모아보기는 그대로 작동합니다.

## 바꾸고 싶을 때

- 기사 출처: `budongsan/scripts/fetch-news.mjs` 맨 위의 `FEEDS`
- 주제 분류 키워드: 같은 파일의 `TOPICS`
- 수집 시각: 저장소 맨 위 `.github/workflows/budongsan-news.yml`의 `cron` (UTC 기준, 한국시간 −9시간)
