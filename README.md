# DearSince / Derma-Match

피부 설문 → 최소 루틴 → 사용 후 재체크 → 8축 변화 기록을 연결하는 React 앱입니다.

Node 22 이상에서 실행합니다.

```bash
npm install
npm start
```

인증·DB·계정별 기록 동기화의 운영 연결은
[계정 저장 설정 안내](docs/account-storage-setup.md)를 확인하세요.
설정이 없는 환경은 기존 브라우저 기기 저장 모드로 동작합니다.

검증 명령:

```bash
CI=true npm test -- --watchAll=false --runInBand
npm run test:db
npx eslint src --max-warnings=0
npm run build
```

## 운영 배포

GitHub에서 수집·검수 변경을 병합하고, 준비된 변경을 6시간 단위(한국시간 04:15, 10:15, 16:15, 22:15 카탈로그 게시 기준)로 묶어 Vercel에 배포합니다. 운영 배포는 검증 완료 후에만 진행하며, 같은 6시간 구간 중복 배포 및 직전 배포 요청 후 6시간 미만의 추가 요청은 건너뜁니다. 새로 배포할 검증된 변경이 없으면 건너뜁니다.
`vercel.json`은 Git 푸시로 시작되는 자동 운영 및 미리보기 배포를 끕니다.

1. `main`에서 배포할 커밋을 고르고 [회귀 검사와 빌드](https://github.com/woo36511-cpu/derma-match/actions/workflows/validate.yml)가 통과했는지 확인합니다.
2. [Vercel Deployments](https://vercel.com/woominhyeok-s-projects/derma-match/deployments)의 **Create Deployment**에서 `main`의 해당 커밋 SHA를 선택해 **Production**으로 배포합니다. 이미 그 커밋이 운영 중이면 배포를 건너뜁니다.
3. Vercel에서 배포가 `READY` 상태인지, [운영 도메인](https://dearsince.vercel.app/)이 선택한 커밋을 제공하는지 확인합니다.

오래된 작업 브랜치에 새 커밋을 추가하기 전에는 이 설정을 먼저 반영합니다.
미리보기가 필요한 경우 Vercel에서 해당 커밋을 **Preview**로 선택해 배포합니다.
