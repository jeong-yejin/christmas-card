# 함께 쓰는 크리스마스 카드

React와 TypeScript로 만든 어드벤트 캘린더예요. Vite로 빌드하고 Supabase에 로그인 정보와 메시지를 저장해요.

## 로컬 실행

```sh
npm ci
cp .env.example .env.local
npm run dev
```

기존 `.env.local`이 있다면 복사 단계는 건너뛰세요. 설정 없이도 문을 열고 닫을 수 있어요. 로그인과 메시지 저장에는 아래 설정이 필요해요. 환경 변수를 바꾼 뒤에는 개발 서버를 다시 시작해 주세요.

## 배포 순서

1. **Supabase 프로젝트 만들기**: supabase.com에서 새 프로젝트를 만들어요. 서울(ap-northeast-2) 지역을 고르면 빨라요.
2. **스키마 실행**: SQL Editor에 `schema.sql`을 붙여 넣고 실행해요. 마지막 `insert` 줄은 아직 주석으로 두세요.
3. **이메일 코드 로그인 켜기**
   - Authentication > Providers > Email이 켜져 있는지 확인해요.
   - Authentication > Email Templates > Magic Link 본문에 `{{ .Token }}`을 넣어요. 예: `인증 코드: {{ .Token }}` 이게 없으면 코드 대신 링크만 가요.
   - 기본 메일 발송은 시간당 몇 통으로 제한돼요. 친구가 많으면 Authentication > SMTP Settings에 Resend나 SendGrid 같은 메일 서비스를 연결해 주세요.
4. **환경 변수 설정**을 위해 `.env.local`과 호스팅 서비스의 빌드 환경에 `VITE_SUPABASE_URL`과 `VITE_SUPABASE_ANON_KEY`를 입력해요. 각각 프로젝트 URL과 anon 공개 키를 사용해요. 브라우저에 노출되므로 service_role 키는 절대 넣지 마세요. `VITE_CARD_ID`는 아래에서 만들 카드 ID와 같아야 해요. 기본값은 `christmas-2026`이에요.
5. **빌드 및 배포**는 `npm run build`로 생성한 `dist/` 폴더를 정적 호스팅에 올리면 돼요. `npm run preview`로 배포 전에 확인할 수 있어요.
6. **사이트 주소 등록**: Authentication > URL Configuration의 Site URL에 배포한 주소를 넣어요.
7. **카드 주인 등록**: 배포한 페이지에서 내 이메일로 한 번 로그인한 뒤 Authentication > Users에서 내 UID를 복사해요. `schema.sql` 맨 아래 `insert` 줄에 넣어 실행하면 그 계정이 카드 주인이 돼요.
8. **링크 미리보기**: `index.html`의 `og:image`, `og:url`에 있는 `YOUR-DOMAIN`을 실제 주소로 바꾸고 1200×630 크기의 `og.png`를 `public/og.png`로 저장한 뒤 다시 빌드해요. 카카오톡은 미리보기를 캐시하니 바꾼 뒤에는 카카오 공유 디버거에서 캐시를 지워 주세요.

## 배포 전에 확인할 것

- **카카오톡 안에서 열기**: 카톡 인앱 브라우저에서 메일 앱으로 넘어가면 로그인이 풀리는 일이 많아서 링크 대신 코드 입력 방식을 썼어요. 코드는 메일 앱에서 확인하고 카톡 화면으로 돌아와 입력하면 돼요.
- **두 계정으로 시험하기**: 주인 계정과 친구 계정으로 각각 로그인해서 친구 화면에 다른 사람의 메시지 내용이 보이지 않는지 확인해 주세요. 주인 메뉴의 "친구 화면으로 보기"는 화면만 가리는 기능이라 실제 권한 확인은 다른 계정으로 해야 해요.
- **개인정보**: 로그인에 이메일을 받아요. 친구들에게 이메일은 로그인에만 쓴다고 알려 주고, 크리스마스가 지나면 Supabase에서 프로젝트를 지우거나 Authentication > Users를 정리해 주세요.
- **스팸**: 한 계정당 메시지는 하나만 저장돼요. 이메일만 있으면 계정을 만들 수 있으니 주소가 널리 퍼질 것 같으면 Authentication > Attack Protection에서 CAPTCHA를 켜 주세요. 부적절한 메시지는 주인이 지울 수 있어요.
- **열린 문 상태**: 어떤 문을 열었는지는 기기마다 브라우저에 저장돼요. 메시지는 계정에 저장돼서 어느 기기에서든 보여요.
