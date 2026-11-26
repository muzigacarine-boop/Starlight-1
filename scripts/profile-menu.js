const PROFILE_FIELDS = [
  'first_name', 'surname', 'other_name', 'id_type', 'id_number',
  'date_of_birth', 'graduation_year', 'father_name', 'mother_name',
  'maternal_grandmother_name', 'maternal_grandfather_name',
  'paternal_grandmother_name', 'paternal_grandfather_name',
  'personal_contact', 'alternative_contact'
];

// If any of these is empty, the profile counts as incomplete
const REQUIRED_FIELDS = [
  'id_type', 'id_number', 'date_of_birth', 'graduation_year',
  'father_name', 'mother_name', 'personal_contact'
];

(async function startProfileMenu() {
  const menu = document.getElementById('profileMenu');
  const button = document.getElementById('profileButton');
  const dropdown = document.getElementById('profileDropdown');
  const editButton = document.getElementById('editProfileButton');
  const staffLink = document.getElementById('staffLink');
  const dialog = document.getElementById('profileDialog');
  const form = document.getElementById('profile-form');
  const message = document.getElementById('formMessage');
  const saveButton = form.querySelector('button[type="submit"]');

  const show = (text, type) => {
    message.textContent = text;
    message.className = 'form-message ' + (type || '');
  };

  // ----- Dropdown open / close -----
  function closeMenu() {
    dropdown.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }

  button.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = dropdown.hidden;
    dropdown.hidden = !willOpen;
    button.setAttribute('aria-expanded', String(willOpen));
  });

  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  document.getElementById('logoutMenuButton').addEventListener('click', logOut);

  // ----- Must be logged in -----
  const { data: { session } } = await db.auth.getSession();
  if (!session) { window.location.href = 'login.html'; return; }
  const userId = session.user.id;
  const email = session.user.email || '';

  document.getElementById('menuEmail').textContent = email;
  document.getElementById('date_of_birth').max = new Date().toISOString().split('T')[0];

  // ----- Load the profile -----
  const { data, error } = await db
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  let profile = error ? null : data;

  function refreshHeader() {
    if (!profile) return;
    const first = profile.first_name || email || 'Account';
    const full = [profile.first_name, profile.surname].filter(Boolean).join(' ') || email;
    const incomplete = REQUIRED_FIELDS.some((f) => !profile[f]);

    button.querySelector('.profile-name').textContent = first;
    button.querySelector('.avatar').textContent = first.charAt(0).toUpperCase();
    document.getElementById('menuName').textContent = full;
    button.classList.toggle('needs-attention', incomplete);
    editButton.textContent = incomplete ? 'Complete your profile' : 'Edit profile';
    staffLink.hidden = profile.role !== 'staff';
  }

  refreshHeader();

  // ----- Open and close the pop-up -----
  editButton.addEventListener('click', () => {
    closeMenu();
    if (!profile) {
      alert('Could not load your profile. Please refresh the page.');
      return;
    }
    PROFILE_FIELDS.forEach((f) => {
      const el = document.getElementById(f);
      if (el) el.value = profile[f] != null ? profile[f] : '';
    });
    document.getElementById('email').value = email;
    show('');
    dialog.showModal();
  });

  document.getElementById('closeProfile').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  // ----- Save -----
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveButton.disabled = true;
    show('Saving…', 'success');

    const values = {};
    PROFILE_FIELDS.forEach((f) => {
      const raw = document.getElementById(f).value.trim();
      values[f] = raw === '' ? null : raw;
    });
    if (values.graduation_year !== null) {
      values.graduation_year = parseInt(values.graduation_year, 10);
    }

    const { data: saved, error: saveError } = await db
      .from('profiles')
      .update(values)
      .eq('id', userId)
      .select('id');

    saveButton.disabled = false;

    if (saveError) {
      if (saveError.code === '23505') {
        return show('That ID number is already registered to another account.', 'error');
      }
      return show('Could not save: ' + saveError.message, 'error');
    }
    if (!saved || !saved.length) {
      return show('Could not save your changes. Please log in again and retry.', 'error');
    }

    profile = { ...profile, ...values };
    refreshHeader();

    const welcome = document.getElementById('welcomeName');
    if (welcome && profile.first_name) welcome.textContent = profile.first_name;

    show('Your profile has been saved.', 'success');
    setTimeout(() => { if (dialog.open) dialog.close(); }, 1200);
  });

  // Open the pop-up automatically when arriving from another page's "Profile" link
  if (new URLSearchParams(window.location.search).get('profile') === '1') {
    window.history.replaceState(null, '', window.location.pathname);
    editButton.click();
  }
})();