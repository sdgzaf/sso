const $ = (selector) => document.querySelector(selector);
const toast = (message) => {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  window.setTimeout(() => node.classList.remove('show'), 2600);
};

async function loadIdentity() {
  try {
    const response = await fetch('/api/me', { credentials: 'same-origin' });
    if (!response.ok) throw new Error('not-authenticated');
    const data = await response.json();
    const user = data.user;
    $('#loginButton').classList.add('hidden');
    $('#heroLogin').classList.add('hidden');
    $('#logoutButton').classList.remove('hidden');
    $('#welcomeTitle').textContent = `${user.name || user.username}님, 환영합니다!`;
    $('#welcomeText').textContent = 'Keycloak 통합 인증이 완료되었습니다. e-Learning에서도 추가 로그인 없이 이용할 수 있습니다.';
    $('#welcomeStatus').textContent = '● 로그인 완료';
    $('#welcomeStatus').style.background = '#e9f7f1';
    $('#welcomeStatus').style.color = '#278a70';
    $('#profileName').textContent = user.name || user.username;
    $('#profileRole').textContent = (user.roles || []).includes('student') ? 'INU 학생 계정 · 인증됨' : '통합 계정 · 인증됨';
    $('#avatar').textContent = (user.name || user.username || 'I').slice(0, 1);
    $('#studentNo').textContent = user.username || 'DEMO-2026';
    $('#department').textContent = '컴퓨터공학부 (데모)';
    $('#departmentRow').classList.remove('hidden');
  } catch {
    $('#profileAction').addEventListener('click', () => toast('먼저 통합 로그인을 진행해 주세요.'));
  }
}

$('#loginButton').addEventListener('click', () => { window.location.href = '/login'; });
$('#heroLogin').addEventListener('click', () => { window.location.href = '/login'; });
$('#logoutButton').addEventListener('click', () => { window.location.href = '/logout'; });
loadIdentity();
