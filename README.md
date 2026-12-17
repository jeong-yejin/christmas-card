# 함께 쓰는 크리스마스 카드

주인은 `/?owner=1`에서 이메일 인증을 마치면 개인 카드 한 장을 받아요. 같은 계정으로 로그인하면 원래 카드가 열려요. 루트 주소도 주인 화면으로 연결돼요.

**친구 초대 링크 복사**로 만든 `/?card=…` 주소를 공유해 주세요. 친구는 빈 칸을 골라 이름과 메시지를 작성해요. 처음 저장할 때 Supabase 익명 세션을 만들어요. 같은 브라우저에서만 자기 메시지를 수정할 수 있고, 브라우저 데이터를 지우면 수정 권한을 잃어요. 카드별로 한 계정당 한 개를 저장할 수 있어요.

## 개발 및 배포

1. `npm ci` 후 `.env.example`을 `.env.local`로 복사해요. 기존 설정이 있다면 유지하세요.
2. `VITE_SUPABASE_URL`과 `VITE_SUPABASE_ANON_KEY`에 프로젝트 주소와 publishable 키 또는 anon 키를 입력해요. 서버 비밀 키와 SMTP 비밀번호는 앱에 넣지 마세요.
3. 새 Supabase 프로젝트는 SQL Editor에서 `schema.sql`을 한 번 실행해요. 기존 단일 카드 스키마에 앱 권한까지 설정했다면 `supabase/migrations/202612170001_personal_cards.sql`만 실행해요. 기존 데이터에 같은 주인의 카드가 여러 장이면 먼저 확인하세요. 두 SQL 파일을 연달아 실행하지 마세요.
4. Authentication에서 Email, Confirm email, 신규 가입, Anonymous sign-ins를 켜요. 이메일 OTP 길이는 8자리로 맞춰요.
5. `npm run dev`로 실행해요. `npm run build`와 `npm run preview`로 빌드 결과를 확인할 수 있어요.
6. 배포 환경에도 같은 공개 환경 변수를 설정하고 `dist/`를 배포해요. Authentication의 Site URL은 실제 배포 주소로 설정하고 Redirect URLs에 로컬 및 배포 주소의 `/?owner=1` 경로를 등록해요.

## 주인 인증 메일

Supabase 기본 발송은 프로젝트 팀원 테스트용이에요. 기본 설정인 `VITE_OWNER_OTP=false`에서는 메일의 링크를 열어 로그인해요.

일반 사용자에게 숫자 코드를 보내려면 다음 순서로 설정해요.

1. Supabase Authentication의 SMTP Settings에서 발신 계정을 연결해요.
2. Emails의 Confirm sign up과 Magic link or OTP 양쪽 본문에 아래 템플릿을 적용해요.
3. `VITE_OWNER_OTP=true`로 변경하고 개발 서버를 다시 시작하거나 다시 빌드해요.
4. 신규 가입과 재로그인에서 각각 메일이 도착하는지, 코드 입력 후 같은 카드가 열리는지 확인해요.

```html
<h2>크리스마스 카드 주인 인증</h2>
<p>카드 화면에 아래 8자리 숫자를 입력해 주세요.</p>
<p style="font-size:28px;letter-spacing:4px">{{ .Token }}</p>
<p>직접 요청하지 않았다면 이 메일을 무시해 주세요.</p>
```

공개 배포 전에는 서로 다른 브라우저로 메시지 공개 범위를 확인하고 익명 가입과 메일 발송 요청 한도를 점검하세요.
