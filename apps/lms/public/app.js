const $ = (selector) => document.querySelector(selector);
const toast = (message) => {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  window.setTimeout(() => node.classList.remove('show'), 2500);
};

const today = new Date();
$('#todayDate').textContent = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(today);

async function loadIdentity() {
  try {
    const response = await fetch('/api/me', { credentials: 'same-origin' });
    if (!response.ok) throw new Error('not-authenticated');
    const { user } = await response.json();
    const name = user.name || user.username || '학생';
    $('#greetingName').textContent = name;
    $('#greetingSub').textContent = 'Keycloak 통합 인증이 완료되었습니다. 즐거운 학습 되세요!';
    $('#userAvatar').textContent = name.slice(0, 1);
    $('#loginButton').classList.add('hidden');
    $('#heroLogin').classList.add('hidden');
    $('#logoutButton').classList.remove('hidden');
    $('#authState').innerHTML = '<div class="auth-state-icon">✓</div><div><b>INU 통합 인증 완료 · 학습 서비스를 이용할 수 있습니다.</b><p>포털과 LMS가 동일한 Keycloak SSO 세션을 사용하고 있습니다.</p></div><span class="signed-in-chip">SIGNED IN</span>';
  } catch {
    // The public dashboard remains visible; protected data is served only by authenticated APIs.
  }
}

$('#loginButton').addEventListener('click', () => { window.location.href = '/login'; });
$('#heroLogin').addEventListener('click', () => { window.location.href = '/login'; });
$('#logoutButton').addEventListener('click', () => { window.location.href = '/logout'; });
loadIdentity();
