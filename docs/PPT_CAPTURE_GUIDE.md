# PPT 실행 화면 캡처 가이드

수정된 PPT는 21장입니다. 슬라이드 13~19는 각각 하나의 브라우저 화면을 크게 삽입하도록 별도 페이지로 구성했습니다. 각 페이지의 점선 프레임 안에 실행 화면을 한 장씩 삽입하세요.

## 캡처 페이지별 준비 화면

13. 포털 로그인 전: MY INU 카드에서 `소속` 항목이 보이지 않는 상태.
14. Keycloak 로그인 화면: Google Identity Provider 버튼이 표시된 화면.
15. Google 계정 로그인/동의: Google 계정 선택 또는 로그인 승인 화면. 이메일 주소 등 개인정보는 가리고 삽입하세요.
16. 포털 로그인 후: 사용자명과 `소속: 컴퓨터공학부 (데모)`가 표시된 상태.
17. LMS SSO 접속 후: 포털 로그인 후 LMS에 추가 비밀번호 입력 없이 대시보드가 표시된 상태.
18. 로그아웃 후 LMS 접근: LMS 대시보드 대신 로그인 전용 화면이 나타난 상태.
19. 새 시크릿 창: 새로운 브라우저 세션에서 LMS 접근 시 로그인 안내가 표시된 상태.

## Google Identity Provider 준비

PPT의 Google 로그인 흐름을 실제 시연하려면 Keycloak Realm `inu-sso`의 `Identity Providers`에 Google을 등록해야 합니다. Google OAuth Web Client의 Authorized Redirect URI는 Keycloak 화면에 제시된 Redirect URI를 그대로 사용합니다. 기본 로컬 주소는 `http://localhost:8080/realms/inu-sso/broker/google/endpoint`입니다. Google Client Secret은 공개하지 마세요. 상세 순서는 README의 `Google 계정으로 Keycloak 로그인` 절을 참고하세요.

## 발표 시 설명할 핵심

- 포털의 소속 정보는 OIDC 로그인 성공 후 표시됩니다.
- LMS는 로그인 전 로그인 안내 화면만 공개하고, 대시보드와 관련 정적 리소스는 인증 후 제공합니다.
- Keycloak은 Google Identity Provider와 포털/LMS 클라이언트 사이에서 인증을 중개합니다.
- state는 CSPRNG로 생성한 CSRF 방지용 난수 토큰이며, PKCE S256는 `BASE64URL(SHA-256(code_verifier))`로 challenge를 생성합니다.
