# INU Portal + e-Learning SSO Demo

인천대학교 포털과 LMS를 참고한 **학습용 UI 목업** 두 개를 Keycloak SSO로 연결한 프로젝트입니다. 실제 인천대학교 공식 시스템이나 공식 브랜딩을 복제한 것이 아니며, 수업 과제용 데모입니다.

- Service A: INU Portal Demo (`http://localhost:3001`)
- Service B: INU e-Learning Demo (`http://localhost:3002`)
- Identity Provider: Keycloak (`http://localhost:8080`)
- Framework: Node.js + Express + HTML + CSS + Vanilla JavaScript
- Protocol: OpenID Connect Authorization Code Flow + PKCE (S256)
- Keycloak image: `quay.io/keycloak/keycloak:26.8.2`

## 1. 프로젝트 구조

```text
inu-sso-portal-lms/
├─ apps/
│  ├─ portal/
│  │  ├─ server.js
│  │  └─ public/            # Service A: 포털 화면
│  │     ├─ index.html
│  │     ├─ style.css
│  │     └─ app.js
│  └─ lms/
│     ├─ server.js
│     └─ public/            # Service B: LMS 화면
│        ├─ index.html
│        ├─ style.css
│        └─ app.js
├─ shared/
│  └─ oidc-auth.js          # 공통 OIDC, state, nonce, PKCE, 로그아웃
├─ keycloak/
│  └─ inu-sso-realm.json    # Realm / Client / Demo user 자동 import
├─ docker-compose.yml
├─ .env.example
└─ package.json
```

구성 방식은 참고 저장소의 두 클라이언트(`dweb-client-1`, `dweb-client-2`)와 Docker Compose를 두는 접근을 참고해, `portal`과 `lms`를 독립 실행 서비스로 분리했습니다. 인증 로직은 `shared/oidc-auth.js`로 공통화했습니다.

참고 저장소: https://github.com/Dweb-Incheon/SSO

## 2. 실행 환경

- Windows 10/11 또는 macOS/Linux
- Node.js 20 이상
- npm
- Docker Desktop 또는 Docker Engine

## 3. 설치 및 실행

### 3-1. 환경 변수 파일 만들기

프로젝트 루트에서 `.env.example`을 복사해 `.env` 파일을 만듭니다.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

수업용 로컬 데모에서는 `.env.example`에 기재된 Client Secret을 Realm JSON과 동일하게 사용합니다. 외부에 배포하거나 실제 계정을 연동할 때는 반드시 별도의 강력한 Secret과 세션 Secret으로 교체해야 합니다.

### 3-2. Keycloak 실행

```bash
docker compose up -d
```

Keycloak이 초기 구동되면 `keycloak/inu-sso-realm.json`을 읽어 `inu-sso` Realm, 두 Client, 데모 사용자를 등록합니다. 최초 초기화가 완료될 때까지 잠시 기다린 후 다음 주소를 엽니다.

- Keycloak Admin Console: http://localhost:8080
- Admin ID: `admin`
- Admin Password: `admin123!`

Realm: `inu-sso`

> 참고: Realm 자동 import는 해당 Realm이 아직 존재하지 않는 새 Keycloak 데이터 저장소에서 적용됩니다. 이미 같은 이름의 Realm이 생성되어 있다면 기존 Realm을 삭제하거나 새 저장소로 초기화해야 변경된 import 파일이 다시 적용됩니다.

### 3-3. Node.js 패키지 설치

프로젝트 루트에서:

```bash
npm install
```

### 3-4. 두 웹 서비스 실행

두 서비스를 한 번에 실행:

```bash
npm run dev
```

또는 터미널을 두 개 열고 각각 실행:

```bash
npm run start:portal
```

```bash
npm run start:lms
```

실행 주소:

| 서비스 | 주소 |
|---|---|
| Keycloak | http://localhost:8080 |
| Service A - INU Portal | http://localhost:3001 |
| Service B - INU e-Learning | http://localhost:3002 |

## 4. 테스트 계정

| 구분 | 값 |
|---|---|
| Username | `demo` |
| Password | `demo1234!` |
| Email | `demo.student@inu.ac.kr` |

Keycloak 계정은 두 서비스에서 공통으로 사용됩니다.

## 5. SSO 검증 시나리오

### 테스트 1. Service A 로그인

1. 새 브라우저 창에서 `http://localhost:3001` 접속
2. `통합 로그인` 클릭
3. Keycloak 로그인 화면에서 `Google` 버튼 선택
4. Google 계정을 선택하고 로그인 및 동의 절차를 완료
5. Google → Keycloak → Portal Callback 순서로 돌아온 뒤 포털의 사용자 이름과 로그인 상태 확인
6. MY INU 카드에서 로그인 전 숨겨져 있던 `소속: 컴퓨터공학부 (데모)` 항목이 로그인 후 표시되는지 확인

Google Identity Provider를 아직 등록하지 않았다면 로컬 대체 계정 `demo / demo1234!`로 Keycloak 로그인 흐름을 먼저 점검할 수 있습니다. Google 경로를 실제 시연하려면 아래 5-1 설정을 완료해야 합니다.

### 테스트 2. Service A에서 Service B로 SSO 이동

1. Service A에서 `e-Learning 바로가기` 클릭
2. Service B의 `/sso` 경로가 `/login`으로 이동
3. LMS에는 로그인 전용 안내 화면만 표시되는지 확인합니다.
4. `Keycloak 통합 로그인`을 누르면 브라우저에 남아 있는 Keycloak SSO 세션을 사용하여 별도의 Google 로그인 없이 Service B로 돌아오는지 확인합니다.
5. LMS 대시보드와 `통합 인증 완료` 상태가 표시되는지 확인

중요: Service A와 Service B는 서로 다른 Client ID와 서로 다른 세션 쿠키를 사용합니다. Service B는 자체 OIDC Authorization Code 요청을 시작하지만, 동일 브라우저의 Keycloak SSO 세션을 재사용하므로 사용자가 자격 증명을 다시 입력하지 않습니다.

### 테스트 3. 로그아웃 후 세션 종료

1. Service A에서 로그아웃 클릭
2. Keycloak 로그아웃 처리 후 A로 돌아오는지 확인
3. Keycloak Back-Channel Logout이 양쪽 서비스에 전달되어 각 서비스의 로컬 세션이 삭제되는지 확인
4. B에 다시 접근해 로그인 화면이 표시되는지 확인

Back-Channel Logout URL은 Realm JSON의 각 Client에 설정되어 있습니다. 서버는 받은 Logout Token의 서명과 `iss`, `aud`, 이벤트 클레임을 검증한 후 해당 Keycloak `sid`와 연결된 로컬 세션을 제거합니다.

### 테스트 4. 새로운 브라우저 세션

1. 기존 브라우저에서 로그아웃
2. 시크릿/프라이빗 브라우저 창을 새로 열기
3. `http://localhost:3002` 접속 후 로그인 버튼 클릭
4. 기존 브라우저의 세션을 공유하지 않으므로 Keycloak 자격 증명을 새로 요구하는지 확인


## 5-1. Google 계정으로 Keycloak 로그인(Identity Brokering)

과제 발표에서 Google 로그인을 시연하려면 Keycloak에 Google Identity Provider를 한 번 등록해야 합니다. Google OAuth Client ID/Secret은 개인별로 발급되므로 소스 저장소에 포함하지 않습니다.

1. Google Cloud Console에서 프로젝트를 만들고 OAuth 동의 화면을 구성합니다. 로컬 실습에서는 테스트 사용자에 본인 Google 계정을 추가합니다.
2. `API 및 서비스 > 사용자 인증 정보 > 사용자 인증 정보 만들기 > OAuth 클라이언트 ID`에서 애플리케이션 유형을 `웹 애플리케이션`으로 선택합니다.
3. Keycloak 관리자 콘솔(`http://localhost:8080`)에서 `inu-sso` Realm을 선택하고 `Identity Providers > Add provider > Google`로 이동합니다.
4. Keycloak 화면에 표시되는 Redirect URI를 복사합니다. 이 프로젝트의 기본 주소에서는 다음과 같습니다.

   `http://localhost:8080/realms/inu-sso/broker/google/endpoint`

5. Google OAuth 클라이언트의 `승인된 리디렉션 URI`에 위 주소를 정확히 등록합니다. localhost는 Google의 로컬 개발 예외 규칙에 해당합니다.
6. 발급된 Google Client ID와 Client Secret을 Keycloak의 Google Identity Provider 설정에 입력하고 저장합니다. Alias는 `google`, Default Scopes는 `openid profile email`로 둡니다.
7. Keycloak 로그인 페이지에 `Google` 로그인 버튼이 나타나는지 확인합니다. 이후 포털에서 로그인하면 `Portal → Keycloak → Google → Keycloak → Portal callback` 순서로 인증됩니다.

Google 인증은 Google이 직접 포털에 세션을 만드는 것이 아니라, Keycloak이 Google을 외부 Identity Provider로 중개(Identity Brokering)한 뒤 Keycloak이 포털에 OIDC 인증 결과를 반환하는 구조입니다. Google Client Secret은 `.env`, GitHub, PPT 캡처 등에 노출하지 마세요.

### LMS 로그인 전 화면 보호

LMS의 `/`는 세션에 인증된 사용자가 있으면 대시보드(`index.html`)를 제공하고, 그렇지 않으면 로그인 전용(`login.html`) 화면만 제공합니다. 비로그인 상태에서는 대시보드 CSS/JavaScript 파일도 제공하지 않습니다. 따라서 강좌 카드, 진도율, 과제 일정 같은 대시보드 콘텐츠는 인증 완료 후에만 렌더링됩니다.

## 6. 암호학 및 보안 요소

### 6-1. CSRF 방지용 state

로그인 요청을 시작할 때 Node.js `crypto.randomBytes(32)`로 예측 불가능한 256-bit 난수 `state`를 만듭니다. 이 값은 서버 세션에 저장되고 Authorization Request에도 포함됩니다. Keycloak에서 돌아온 Callback의 `state`와 세션에 저장된 값을 비교하고, 일치하지 않으면 인증을 거부합니다.

```js
const state = crypto.randomBytes(32).toString('base64url');
req.session.oidcTransaction = { state, /* ... */ };

// Callback에서
if (!constantTimeEqual(transaction.state, returnedState)) {
  return res.status(400).send('state 검증 실패');
}
```

`state`는 암호화된 데이터가 아니라 **CSPRNG로 생성한 일회성 CSRF 방지 토큰**입니다. 브라우저 세션과 인증 요청을 연결하여 공격자가 임의로 만든 인증 응답이나 다른 세션의 응답이 콜백에 주입되는 것을 막습니다. 값 비교에는 `crypto.timingSafeEqual()`을 사용합니다.

### 6-2. PKCE S256

PKCE는 Authorization Code가 가로채이더라도 정당한 클라이언트가 아니면 Token으로 교환하지 못하도록 합니다. 이 프로젝트는 `code_verifier`를 임의 생성하고 SHA-256 해시를 URL-safe Base64로 인코딩한 `code_challenge`를 보냅니다.

```js
const codeVerifier = crypto.randomBytes(32).toString('base64url');
const codeChallenge = crypto
  .createHash('sha256')
  .update(codeVerifier, 'ascii')
  .digest('base64url');
```

Authorization Request에는 `code_challenge`와 `code_challenge_method=S256`만 보내고, 원본 `code_verifier`는 서버 세션에만 보관합니다. Token 요청에서 원본 verifier를 제출하면 Keycloak이 Challenge와 일치하는지 확인합니다.

### 6-3. OIDC nonce와 ID Token 검증

요청마다 nonce를 생성하고, OIDC 라이브러리가 반환된 ID Token의 서명, 발급자(iss), 대상(aud), 만료(exp), nonce 등을 검증하도록 합니다.

### 6-4. state 검증 실패 테스트(선택)

1. 로그아웃 상태에서 A의 로그인 버튼을 누릅니다.
2. Keycloak 인증을 마친 뒤 callback으로 이동하는 인증 응답에서 `state` 값이 바뀌었거나 세션과 다른 값으로 전달되는 상황을 테스트합니다.
3. 애플리케이션은 Token 교환 전에 `state 검증 실패`를 반환해야 합니다.

실제 제출에서는 공격 행위를 수행할 필요 없이, 코드에서 불일치 시 400으로 거부하는 부분을 캡처해 설명해도 됩니다.

### 6-5. 세션 보호

- `HttpOnly` 세션 쿠키
- `SameSite=Lax`
- 서비스별로 다른 쿠키 이름과 세션 Secret
- 로그인 성공 직후 세션 ID 재발급(Session Fixation 완화)
- Back-Channel Logout Token 서명 검증

## 7. 프로젝트에서 보여줄 핵심 코드

| 파일 | 설명 |
|---|---|
| `shared/oidc-auth.js` | state/nonce 생성, PKCE S256, OIDC callback 및 로그아웃 검증 |
| `apps/portal/server.js` | 포털 Express 서버 및 `inu-portal` Client 연결 |
| `apps/lms/server.js` | LMS Express 서버 및 `inu-lms` Client 연결 |
| `keycloak/inu-sso-realm.json` | Realm, 2개 Client, 사용자, Back-Channel Logout 설정 |
| `apps/portal/public/*` | 포털 UI와 브라우저 동작 |
| `apps/lms/public/login.html` | 로그인 전 사용자에게 보여주는 로그인 전용 화면 |
| `apps/lms/public/*` | 인증 완료 후에만 제공되는 LMS 대시보드 UI |

## 8. 테스트 결과 기록표

실제 실행 후 결과를 체크하고 PPT의 캡처와 함께 사용하세요.

| 테스트 | 기대 결과 | 실행 결과 |
|---|---|---|
| A 첫 로그인 | Keycloak 로그인 후 A 접근 | 직접 기록 |
| A → B 이동 | B가 추가 비밀번호 입력 없이 접근 | 직접 기록 |
| A 로그아웃 | Keycloak 로그아웃 및 A/B 로컬 세션 종료 | 직접 기록 |
| 새 시크릿 창 | 인증 정보가 없어 로그인 필요 | 직접 기록 |

## 9. 알려진 실습 범위 및 배포 전 주의사항

- 이 프로젝트는 로컬 과제 시연을 위한 구성입니다.
- Express 기본 MemoryStore를 사용하므로 서버 재시작 시 세션이 사라집니다. 운영 환경에서는 Redis 등 지속성 세션 저장소를 사용하세요.
- `start-dev`, 로컬 HTTP, 데모 계정/Secret은 개발 전용입니다. 운영 환경은 HTTPS, 안전한 Secret 관리, 영속 DB, 보안 쿠키, 적절한 세션 저장소를 사용해야 합니다.
- Keycloak과 두 Node 앱을 실행하는 브라우저에서는 세 서비스 URL을 모두 `localhost`로 통일해야 합니다. `127.0.0.1`과 `localhost`를 섞으면 쿠키/발급자 주소가 달라져 인증이 실패할 수 있습니다.
- 실제 브라우저 End-to-End 테스트를 실행한 후 결과 캡처를 제출 자료에 추가하세요.

## 10. 참고 자료

- Reference project: https://github.com/Dweb-Incheon/SSO
- Keycloak Downloads: https://www.keycloak.org/downloads
- Keycloak Docker getting started: https://www.keycloak.org/getting-started/getting-started-docker
- Keycloak Google Identity Provider setup: https://www.keycloak.org/docs/26.6.4/server_admin/#_google
- Google OAuth 2.0 web server applications: https://developers.google.com/identity/protocols/oauth2/web-server
- RFC 9700 - Best Current Practice for OAuth 2.0 Security: https://www.rfc-editor.org/rfc/rfc9700.html
- RFC 7636 - Proof Key for Code Exchange (PKCE): https://www.rfc-editor.org/rfc/rfc7636.html
