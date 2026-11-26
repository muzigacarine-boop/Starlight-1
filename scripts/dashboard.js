(async function startDashboard() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) { window.location.href = 'login.html'; return; }

  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };

  const { data: profile } = await db
    .from('profiles')
    .select('first_name')
    .eq('id', session.user.id)
    .maybeSingle();

  set('welcomeName', (profile && profile.first_name) || session.user.email || 'there');

  // Real check-in data
  const { data: checkins } = await db
    .from('checkins')
    .select('month')
    .eq('user_id', session.user.id);

  const months = new Set((checkins || []).map((c) => c.month));
  const thisMonth = new Date().toISOString().slice(0, 7) + '-01';
  const prevMonth = (key) => {
    const [y, m] = key.split('-').map(Number);
    return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7) + '-01';
  };

  const doneThisMonth = months.has(thisMonth);

  // Streak: consecutive months, counting back from this month (or last month)
  let streak = 0;
  let cursor = doneThisMonth ? thisMonth : prevMonth(thisMonth);
  while (months.has(cursor)) { streak++; cursor = prevMonth(cursor); }

  const total = Math.min(months.size, 12);

  // Banner
  const button = document.getElementById('checkinButton');
  if (doneThisMonth) {
    set('checkinStatus', 'COMPLETE');
    set('checkinTitle', "You're all set for this month");
    set('checkinDescription', 'Thank you for checking in. See you next month!');
    if (button) button.innerHTML = 'Checked in ✓';
  } else {
    set('checkinStatus', 'DUE THIS MONTH');
    set('checkinTitle', 'Your monthly check-in is waiting');
    set('checkinDescription', 'Take a minute to share your progress and stay connected to new opportunities.');
    if (button) button.innerHTML = 'Complete check-in <span aria-hidden="true">→</span>';
  }

  // Stats and progress
  set('streakCount', streak);
  set('milestoneCount', total + '/12');
  set('milestoneDescription', 'Monthly check-ins completed');
  set('progressLabel', total + ' of 12 months');

  const fill = document.getElementById('progressFill');
  if (fill) fill.style.width = (total / 12) * 100 + '%';
  const bar = document.getElementById('journeyProgress');
  if (bar) bar.setAttribute('aria-valuenow', total);

  // Milestone message
  const title = document.querySelector('#milestoneMessage strong');
  const text = document.querySelector('#milestoneMessage p');
  const next = total < 6 ? 6 : 12;
  const left = next - total;
  if (title && text) {
    if (total === 0) {
      title.textContent = 'Your journey starts here.';
      text.textContent = 'Complete your monthly check-ins to build your progress.';
    } else if (total >= 12) {
      title.textContent = 'Milestone reached!';
      text.textContent = 'You completed 12 monthly check-ins. Thank you for staying connected.';
    } else {
      title.textContent = left + ' more check-in' + (left > 1 ? 's' : '') + ' until your ' + next + '-month milestone.';
      text.textContent = 'Keep going. Every month counts.';
    }
  }
})();