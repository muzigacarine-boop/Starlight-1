(function () {
  const PAGES = [
    { file: 'index.html', label: 'Dashboard' },
    { file: 'checkin.html', label: 'Check in' },
    { file: 'opportunities.html', label: 'Opportunities' }
  ];

  const current = window.location.pathname.split('/').pop() || 'index.html';
  if (current === 'login.html' || current === 'signup.html') return;

  const position = PAGES.findIndex((p) => p.file === current);
  const hasLogout = !!(document.getElementById('profileMenu') || document.getElementById('logoutButton'));
  const hasProfileMenu = !!document.getElementById('profileMenu');

  function goBack() {
    try {
      const ref = document.referrer;
      const sameSite = ref && new URL(ref).origin === window.location.origin && !/login|signup/.test(ref);
      if (sameSite) { window.history.back(); return; }
    } catch (e) { /* fall through */ }
    window.location.href = 'index.html';
  }

  const links = PAGES.map((p) =>
    `<a href="${p.file}"${p.file === current ? ' aria-current="page"' : ''}>${p.label}</a>`
  ).join('');

  const next = position >= 0 && position < PAGES.length - 1 ? PAGES[position + 1] : null;

  const bar = document.createElement('nav');
  bar.className = 'page-nav';
  bar.setAttribute('aria-label', 'Page navigation');
  bar.innerHTML = `
    ${current !== 'index.html' ? '<button type="button" id="navBack">← Back</button>' : ''}
    ${links}
    <a id="navStaff" href="admin.html" hidden>Staff</a>
    <span class="nav-spacer"></span>
    ${next ? `<a class="nav-next" href="${next.file}">Next: ${next.label} →</a>` : ''}
    <span class="page-nav-user" id="navUser" hidden></span>
    ${!hasProfileMenu ? '<a href="index.html?profile=1">Profile</a>' : ''}
    ${!hasLogout ? '<button type="button" id="navLogout">Log out</button>' : ''}
  `;

  const header = document.querySelector('.topbar');
  if (header) header.after(bar); else document.body.prepend(bar);

  const back = document.getElementById('navBack');
  if (back) back.addEventListener('click', goBack);
  const logout = document.getElementById('navLogout');
  if (logout) logout.addEventListener('click', () => logOut());

  // Show the person's name, and the Staff link for staff accounts
  (async function () {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return;

    const { data: profile } = await db
      .from('profiles')
      .select('first_name, role')
      .eq('id', session.user.id)
      .maybeSingle();

    const userLabel = document.getElementById('navUser');
    if (profile && profile.first_name && userLabel) {
      userLabel.textContent = profile.first_name;
      userLabel.hidden = false;
    }
    if (profile && profile.role === 'staff' && current !== 'admin.html') {
      document.getElementById('navStaff').hidden = false;
    }
  })();
})();