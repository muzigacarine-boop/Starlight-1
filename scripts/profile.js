const FIELDS = [
  'first_name', 'surname', 'other_name', 'id_type', 'id_number',
  'date_of_birth', 'graduation_year', 'father_name', 'mother_name',
  'maternal_grandmother_name', 'maternal_grandfather_name',
  'paternal_grandmother_name', 'paternal_grandfather_name',
  'personal_contact', 'alternative_contact'
];

(async function startProfile() {
  const form = document.getElementById('profile-form');
  const message = document.getElementById('formMessage');
  const saveButton = form.querySelector('button[type="submit"]');

  const show = (text, type) => {
    message.textContent = text;
    message.className = 'form-message ' + type;
  };

  document.getElementById('logoutButton').addEventListener('click', logOut);
  document.getElementById('date_of_birth').max = new Date().toISOString().split('T')[0];

  // Must be logged in
  const { data: { session } } = await db.auth.getSession();
  if (!session) { window.location.href = 'login.html'; return; }
  const userId = session.user.id;
  document.getElementById('email').value = session.user.email || '';

  // Load the saved details into the form
  const { data: profile, error } = await db
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error || !profile) {
    show('Could not load your profile. Please refresh the page.', 'error');
    return;
  }

  FIELDS.forEach((f) => {
    const el = document.getElementById(f);
    if (el && profile[f] != null) el.value = profile[f];
  });

  const avatar = document.getElementById('avatar');
  if (avatar && profile.first_name) avatar.textContent = profile.first_name.charAt(0).toUpperCase();

  // Save changes
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    saveButton.disabled = true;
    show('Saving…', 'success');

    const values = {};
    FIELDS.forEach((f) => {
      const raw = document.getElementById(f).value.trim();
      values[f] = raw === '' ? null : raw;
    });
    if (values.graduation_year !== null) {
      values.graduation_year = parseInt(values.graduation_year, 10);
    }

    const { data, error: saveError } = await db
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
    if (!data || !data.length) {
      return show('Could not save your changes. Please log in again and retry.', 'error');
    }

    show('Your profile has been saved.', 'success');
  });
})();