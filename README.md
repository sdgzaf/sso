# INU Portal + e-Learning SSO Demo

인천대학교 포탈과 LMS를 참고하여 웹 서비스 두 개를 Keycloak SSO로 연결한 프로젝트입니다. 실제 인천대학교 공식 시스템이나 공식 브랜딩을 복제한 것이 아니며, 수업 과제용입니다.

- Service A: INU Portal Demo (`http://localhost:3001`)
- Service B: INU e-Learning Demo (`http://localhost:3002`)
- Identity Provider: Keycloak (`http://localhost:8080`)
- Framework: Node.js + Express + HTML + CSS + Vanilla JavaScript
- Protocol: OpenID Connect Authorization Code Flow + PKCE (S256)
- Keycloak image: `quay.io/keycloak/keycloak:26.8.2`

## 1. 프로젝트 구조

```text
sso/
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
│        ├─ login.html
│        ├─ style.css
│        └─ app.js
├─ shared/
│  └─ oidc-auth.js          # 공통 OIDC, state, nonce, PKCE, 로그아웃
├─ keycloak/
│  └─ inu-sso-realm.json    # Realm / Client / Demo user 자동 import
├─ docker-compose.yml
├─ .env.example
├─ .gitignore
├─ package-lock.json
├─ package.json
└─ README.md
```

## 2. 실행 환경

- Windows 10/11 또는 macOS/Linux
- Node.js 20 이상
- npm
- Docker Desktop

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

### 3-2. Keycloak 실행

```bash
docker compose up -d
```

Keycloak이 초기 구동되면 `keycloak/inu-sso-realm.json`을 읽어 `inu-sso` Realm, 두 Client, 데모 사용자를 등록합니다. 최초 초기화가 완료될 때까지 잠시 기다린 후 다음 주소를 엽니다.

- Keycloak Admin Console: http://localhost:8080
- Admin ID: `admin`
- Admin Password: `admin123!`

Realm: `inu-sso`

### 3-3. Node.js 패키지 설치

프로젝트 루트에서:

```bash
npm install
```

### 3-4. 두 웹 서비스 실행

터미널을 두 개 열고 각각 실행:

```bash
node apps/portal/server.js
```

```bash
node apps/lms/server.js
```

실행 주소:

| 서비스 | 주소 |
|---|---|
| Keycloak                   | http://localhost:8080 |
| Service A - INU Portal     | http://localhost:3001 |
| Service B - INU e-Learning | http://localhost:3002 |

## 4-1. admin 계정 / Realm 및 Client 설정

| 구분 |  값   |
|---|---|
| Username | `admin`                   |
| Password | `admin123!`              |

## 4-2. 테스트 계정 / Portal/LMS SSO 테스트

| 구분 |  값   |
|---|---|
| Username | `demo`                   |
| Password | `demo1234!`              |

Keycloak 계정은 두 서비스에서 공통으로 사용됩니다.

## 5. Google 계정으로 Keycloak 로그인(Identity Brokering)

Google 인증은 Google이 직접 포털에 세션을 만드는 것이 아니라, Keycloak이 Google을 외부 Identity Provider로 중개(Identity Brokering)한 뒤 Keycloak이 포털에 OIDC 인증 결과를 반환하는 구조입니다.
Google 로그인을 시연하려면 Keycloak에 Google Identity Provider를 한 번 등록해야 합니다. Google OAuth Client ID와 Client Secret은 개인별로 발급되므로 소스 저장소에는 포함하지 않습니다.

1. Google Cloud Console에서 프로젝트를 만들고 OAuth 동의 화면을 구성합니다. 로컬 실습에서는 테스트 사용자에 본인 Google 계정을 추가합니다.
2. `API 및 서비스 > 사용자 인증 정보 > 사용자 인증 정보 만들기 > OAuth 클라이언트 ID`에서 애플리케이션 유형을 `웹 애플리케이션`으로 선택합니다.
3. Keycloak 관리자 콘솔(`http://localhost:8080`)에서 `inu-sso` Realm을 선택하고 `Identity Providers > Add provider > Google`로 이동합니다.
4. Keycloak 화면에 표시되는 Redirect URI를 복사합니다. 이 프로젝트의 기본 주소에서는 다음과 같습니다.
5. Keycloak의 Google Identity Provider Alias를 google로 설정하고, 화면에 표시되는 Redirect URI를 복사합니다. 이 프로젝트의 기본 설정에서는 다음과 같습니다.

   `http://localhost:8080/realms/inu-sso/broker/google/endpoint`

6. Google OAuth 클라이언트의 `승인된 리디렉션 URI`에 위 주소를 등록합니다. Redirect URI는 Keycloak에서 표시된 주소와 정확히 일치해야 합니다.
7. 발급된 Google Client ID와 Client Secret을 Keycloak의 Google Identity Provider 설정에 입력하고 저장합니다.
8. Keycloak 로그인 페이지에 `Google` 로그인 버튼이 나타나는지 확인합니다. 이후 포털에서 로그인하면 `Portal → Keycloak → Google → Keycloak → Portal callback` 순서로 인증됩니다.

Google 인증은 Google이 직접 포털에 로그인 세션을 생성하는 방식이 아닙니다. Keycloak이 Google을 외부 Identity Provider로 중개(Identity Brokering)하고, Google에서 인증된 사용자 정보를 전달받은 뒤 Keycloak이 포털에 OIDC 인증 결과를 반환하는 구조입니다.
참고: Google Client ID와 Client Secret은 Keycloak 관리자 콘솔에 직접 등록하며, .env 또는 GitHub 저장소에 공개하지 않습니다. Google 계정으로 로그인하려면 Google OAuth 설정을 별도로 완료해야 합니다.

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

`state`는 CSPRNG로 생성한 일회성 CSRF 방지 토큰입니다. 브라우저 세션과 인증 요청을 연결하여 공격자가 임의로 만든 인증 응답이나 다른 세션의 응답이 콜백에 주입되는 것을 막습니다. 값 비교에는 `crypto.timingSafeEqual()`을 사용합니다.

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

## 7. 웹 서비스 주요 기능

본 프로젝트는 인천대학교 포털과 e-Learning을 참고하여 두 개의 웹 서비스를 구현하였습니다. 각 서비스는 서로 다른 기능과 화면 구성을 가지며, Keycloak을 통해 통합 인증을 수행합니다.

### 7-1. Service A: INU Portal

서비스 A는 대학 포털을 참고하여 학생에게 필요한 학사 정보와 대학 소식을 제공하는 대시보드 형태로 구현하였습니다.

주요 기능은 다음과 같습니다.

- **통합 로그인:** Keycloak을 통한 사용자 인증 및 로그아웃
- **MY INU:** 로그인한 사용자의 이름과 계정 정보를 표시
- **소속 정보 표시:** 로그인 성공 후 `컴퓨터공학부 (데모)` 정보 표시
- **학사 및 학생지원 메뉴:** 수강신청, 성적조회, 등록금 고지서, 장학 및 학생지원 메뉴 제공
- **대학 소식:** 학사 일정 및 대학 공지사항 표시
- **e-Learning 이동:** 포털에서 LMS로 이동할 수 있는 링크 제공

로그인 전에는 MY INU 영역에 개인 정보와 소속 정보가 표시되지 않으며, Keycloak 인증이 완료된 후 사용자 정보를 불러와 표시합니다.

### 7-2. Service B: INU e-Learning

서비스 B는 대학 학습관리시스템(LMS)을 참고하여 강의와 학습 일정을 확인할 수 있는 대시보드 형태로 구현하였습니다.

주요 기능은 다음과 같습니다.

- **로그인 제한:** 로그인하지 않은 사용자는 로그인 안내 화면만 볼 수 있도록 구성
- **나의 강좌:** 정보보호개론, 암호학, 웹 프로그래밍, 데이터 리터러시 등 강좌 표시
- **학습 진도율:** 강좌별 진도율 및 평균 진도율 표시
- **학습 현황:** 수강 중인 강좌 수, 학습 시간, 완료할 과제 수 표시
- **강의 공지사항:** 강좌별 공지사항 표시
- **학습 일정:** 과제 마감일 및 퀴즈 일정 표시
- **포털 이동:** LMS에서 포털로 돌아갈 수 있는 링크 제공

로그인 전에는 로그인 안내 페이지(`login.html`)만 제공하며, 로그인이 완료된 경우에만 LMS 대시보드와 관련 CSS 및 JavaScript 파일에 접근할 수 있습니다.

### 7-3. 데모 데이터 안내

포털의 공지사항과 학생 소속 정보, LMS의 강좌 및 학습 진도율, 과제 일정 등은 화면 시연을 위한 예시 데이터입니다.

실제 인천대학교 학사 시스템이나 LMS 와 연동된 것은 아니며, 본 프로젝트는 Keycloak을 이용한 SSO 인증 기능을 구현하고 검증하는 데 목적이 있습니다.

## 8. SSO 및 서비스별 세션 관리

### 8-1. SSO 로그인 동작

본 프로젝트에서는 두 웹 서비스가 동일한 Keycloak Realm(`inu-sso`)을 사용하도록 구성하였습니다.

1. 사용자가 서비스 A(Portal)에서 로그인 버튼을 클릭합니다.
2. Portal은 Keycloak으로 OIDC 인증 요청을 전송합니다.
3. Keycloak 로그인 화면에서 사용자 인증을 진행합니다. Google Identity Provider를 등록한 경우 Google 계정으로도 인증할 수 있습니다.
4. 인증이 완료되면 Keycloak이 Authorization Code를 Portal의 Callback 주소로 전달합니다.
5. Portal은 state, nonce, PKCE 등의 검증을 수행한 후 자체 로그인 세션을 생성합니다.
6. 사용자가 서비스 B(e-Learning)에 접근하면 LMS도 Keycloak에 인증을 요청합니다.
7. 브라우저에 기존 Keycloak SSO 세션이 존재하므로 비밀번호를 다시 입력하지 않고 인증이 완료됩니다.

이를 통해 하나의 계정으로 두 웹 서비스에 접근할 수 있습니다.

### 8-2. 서비스별 로컬 세션

두 웹 서비스는 동일한 Keycloak을 사용하지만, 각 서비스의 로그인 상태를 관리하는 로컬 세션은 별도로 생성됩니다.

| 구분 | 서비스 A (Portal) | 서비스 B (LMS) |
|---|---|---|
| 세션 관리 | Express Session | Express Session |
| 쿠키 이름 | `inu.portal.sid` | `inu.lms.sid` |
| 인증 서버 | Keycloak | Keycloak |
| 로컬 세션 | 독립적으로 관리 | 독립적으로 관리 |

Keycloak은 두 서비스에 공통 인증을 제공하고, 각 Express 서버는 인증이 완료된 사용자에 대해 자체 세션을 생성합니다.

따라서 Keycloak의 SSO 세션과 각 웹 서비스의 로컬 세션은 서로 구분됩니다.

### 8-3. 로그아웃 시 동작

Portal에서 로그아웃하더라도 LMS의 로컬 세션은 별도로 유지됩니다.

로그아웃 동작은 다음과 같습니다.

1. 사용자가 Portal에서 로그아웃 버튼을 클릭합니다.
2. Portal의 로컬 세션이 종료됩니다.
3. Keycloak의 SSO 세션도 종료됩니다.
4. LMS는 Portal과 다른 로컬 세션을 사용하므로 기존 LMS 로그인 상태가 유지됩니다.
5. 기존 브라우저에서 LMS를 새로고침해도 로그인 상태가 유지되는 것을 확인할 수 있습니다.

### 8-4. 새로운 브라우저 세션에서의 접근

새로운 브라우저 세션에서는 기존 브라우저의 서비스 쿠키와 Keycloak 인증 쿠키를 공유하지 않습니다.

따라서 새로운 시크릿 창에서 LMS에 접근하면 로그인 안내 화면이 표시되며, 다시 인증을 진행해야 합니다.

이를 통해 기존 브라우저 세션과 새로운 브라우저 세션에서 인증 상태가 다르게 관리되는 것을 확인할 수 있습니다.

## 9. SSO 동작 테스트 순서

본 프로젝트의 SSO 동작을 확인하기 위한 테스트 절차입니다.

### 9-1. Portal 로그인 테스트

1. 브라우저에서 `http://localhost:3001`에 접속합니다.
2. 통합 로그인 버튼을 클릭합니다.
3. Keycloak 로그인 화면으로 이동하는지 확인합니다.
4. Google Identity Provider를 등록한 경우 Google 계정으로 로그인합니다. 등록하지 않은 경우 데모 계정(`demo`)으로 로그인합니다.
5. 인증 완료 후 Portal로 돌아오는지 확인합니다.
6. MY INU 영역에 사용자 정보와 소속 정보가 표시되는지 확인합니다.

**기대 결과:** Keycloak 인증에 성공하고 Portal의 개인화된 화면이 표시됩니다.

### 9-2. LMS SSO 접근 테스트

1. Portal 로그인 상태에서 e-Learning 이동 버튼을 클릭합니다.
2. LMS 주소(`http://localhost:3002`)로 이동하는지 확인합니다.
3. 추가로 아이디와 비밀번호를 입력하지 않고 LMS 대시보드에 접근되는지 확인합니다.
4. LMS에 사용자 정보와 강좌 목록이 표시되는지 확인합니다.

**기대 결과:** Portal에서 로그인한 브라우저는 기존 Keycloak SSO 세션을 재사용하므로 추가 로그인 없이 LMS에 접근할 수 있습니다.

### 9-3. Portal 로그아웃 후 LMS 접근 테스트

1. Portal과 LMS에 모두 로그인된 상태를 만듭니다.
2. Portal로 이동하여 로그아웃 버튼을 클릭합니다.
3. 로그아웃이 완료된 후 기존에 열려 있던 LMS 화면으로 돌아갑니다.
4. LMS 화면을 새로고침합니다.

**기대 결과:** Portal의 로컬 세션과 Keycloak SSO 세션은 종료되지만, LMS의 독립적인 로컬 세션은 유지됩니다. 따라서 LMS 화면을 새로고침해도 로그인 상태가 유지됩니다.

### 9-4. 새로운 브라우저 세션 테스트

1. 기존 브라우저와 별도의 새로운 시크릿 창을 엽니다.
2. LMS 주소(`http://localhost:3002`)에 직접 접속합니다.
3. 로그인 안내 화면이 표시되는지 확인합니다.
4. 통합 로그인 버튼을 클릭하고 Keycloak 인증을 진행합니다.

**기대 결과:** 새로운 브라우저 세션에는 기존 LMS 로컬 세션과 Keycloak SSO 세션이 없으므로 다시 인증을 진행해야 합니다.

※ 일반 브라우저를 단순히 종료했다가 다시 실행하는 것만으로는 쿠키가 삭제되지 않을 수 있습니다. 새로운 세션 테스트는 시크릿 창을 이용하는 것을 권장합니다.
