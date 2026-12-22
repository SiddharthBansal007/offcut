const form = document.querySelector('[data-waitlist]');
if (form) {
  const out = form.querySelector('[data-form-status]');
  const button = form.querySelector('button');
  const rules = {
    email: (v) => (/^\S+@\S+\.\S+$/.test(v) ? '' : 'Enter an email address like name@company.com.'),
    website: (v) => (!v || /^(https?:\/\/)?[^\s.]+\.\S{2,}$/.test(v) ? '' : 'Enter a website like company.com.'),
  };
  const check = (key) => {
    const input = form.elements[key];
    const msg = rules[key](input.value.trim());
    form.querySelector(`#${key}-error`).textContent = msg;
    if (msg) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    return !msg;
  };
  Object.keys(rules).forEach((k) => form.elements[k].addEventListener('change', () => check(k)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    out.textContent = '';
    const bad = Object.keys(rules).filter((k) => !check(k));
    if (bad.length) return form.elements[bad[0]].focus();
    if (!form.dataset.endpoint) {
      out.textContent = 'The waitlist is not open yet, so your email was not saved. Please check back soon.';
      return;
    }
    button.disabled = true;
    button.textContent = 'Sending';
    try {
      const res = await fetch(form.dataset.endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      out.textContent = 'You are on the list. We will email you when Offcut is ready to try.';
    } catch {
      out.textContent = 'That did not go through. Check your connection and try again.';
    }
    button.disabled = false;
    button.textContent = 'Join the waitlist';
  });
}
