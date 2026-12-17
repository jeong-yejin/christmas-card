# 함께 쓰는 크리스마스 카드

주인은 `/?owner=1`에서 Google로 로그인하면 개인 카드 한 장을 받아요. 같은 계정으로 로그인하면 원래 카드가 열려요. 루트 주소도 주인 화면으로 연결돼요.

**친구 초대 링크 복사**로 만든 `/?card=…` 주소를 공유해 주세요. 친구는 빈 칸을 골라 이름과 메시지를 작성해요. 처음 저장할 때 Supabase 익명 세션을 만들어요. 같은 브라우저에서만 자기 메시지를 수정할 수 있고, 브라우저 데이터를 지우면 수정 권한을 잃어요. 카드별로 한 계정당 한 개를 저장할 수 있어요.

## 개발 및 배포

1. `npm ci` 후 `.env.example`을 `.env.local`로 복사해요. 기존 설정이 있다면 유지하세요.
2. `VITE_SUPABASE_URL`과 `VITE_SUPABASE_ANON_KEY`에 프로젝트 주소와 publishable 키 또는 anon 키를 입력해요. 서버 비밀 키와 Google OAuth 클라이언트 보안 비밀번호는 앱에 넣지 마세요.
3. 새 Supabase 프로젝트는 SQL Editor에서 `schema.sql`을 한 번 실행해요. 기존 단일 카드 스키마에 앱 권한까지 설정했다면 `supabase/migrations/202612170001_personal_cards.sql`만 실행해요. 기존 데이터에 같은 주인의 카드가 여러 장이면 먼저 확인하세요. 두 SQL 파일을 연달아 실행하지 마세요.
4. Authentication에서 Google, 신규 가입, Anonymous sign-ins를 켜요. 아래 설명대로 Google 제공자를 설정해요.
5. `npm run dev`로 실행해요. `npm run build`와 `npm run preview`로 빌드 결과를 확인할 수 있어요.
6. 배포 환경에도 같은 공개 환경 변수를 설정하고 `dist/`를 배포해요. Authentication의 Site URL은 실제 배포 주소로 설정하고 Redirect URLs에 로컬 및 배포 주소의 `/?owner=1` 경로를 등록해요.

## Google 로그인

1. Google Auth Platform에서 외부 사용자용 웹 클라이언트를 만들어요. 승인된 JavaScript 원본에 운영 사이트와 로컬 개발 주소를 등록해요.
2. 승인된 리디렉션 URI에 Supabase의 Google 제공자 설정에 표시된 `https://<project-ref>.supabase.co/auth/v1/callback`을 등록해요.
3. 클라이언트 ID와 보안 비밀번호를 Supabase Authentication의 Google 설정에 저장해요. 저장소와 Vite 환경 변수에는 넣지 마세요.
4. 로그인 버튼은 Google 계정 선택을 요청해요. Supabase가 PKCE 인증을 마치면 `/?owner=1`으로 돌아와 현재 계정의 카드만 열어요. Google에서 요청하는 권한은 이메일과 기본 프로필이에요.
5. 두 Google 계정으로 각각 로그인해 서로 다른 공유 링크가 만들어지는지 확인해요. 친구용 링크에서는 별도 익명 세션을 사용해요.

[Supabase Google 로그인 설정](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Google 사용자 공개 범위](https://support.google.com/cloud/answer/15549945)

## QA 실행

- 처음에는 `npm ci`와 `npx playwright install chromium webkit`을 실행해요.
- `npm test`로 메모리 내 PostgreSQL에서 `schema.sql`의 권한과 제약을 검사하고 Chromium과 WebKit에서 카드 흐름과 접근성을 검사해요. 브라우저 테스트는 전용 포트 5293에서 테스트용 인증과 API 응답을 사용해요. 실제 Google 계정 인증과 운영 데이터 변경은 포함하지 않아요.
- `npm run qa:design`으로 `~/Documents/qa_automation-1`을 실행해요. 다른 위치라면 `QA_ENGINE`으로 지정해요. 자동 수정은 임시 복사본에서만 실행하며 밝은 테마와 어두운 테마의 Excel 보고서를 `qa-reports/`에 저장해요. Figma 항목은 코드 기반 오프라인 스냅샷으로 실제 디자인 파일과의 일치 여부는 확인하지 않아요.
- `npm run build`로 타입 검사와 배포 빌드를 확인해요.
