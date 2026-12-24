/* Contact form
   Checks the fields, then sends the message to Web3Forms, which emails it
   to you. Without JavaScript the form still posts straight to Web3Forms. */

(function () {
  'use strict';

  const form = document.getElementById('contact-form');
  if (!form) return;

  const EMAIL = 'hello@codehaven.com.au';
  const sentPanel = document.querySelector('[data-form-sent]');
  const alertRegion = form.querySelector('[data-form-alert]');
  const submitButton = form.querySelector('button[type="submit"]');
  const submitLabel = submitButton.textContent;

  // We show our own error messages, written in plain English.
  form.noValidate = true;

  // Links like contact.html?need=check tick the matching chip.
  const need = new URLSearchParams(window.location.search).get('need');
  const needChip = need && /^[a-z]+$/.test(need) ? document.getElementById('need-' + need) : null;
  if (needChip && needChip.name === 'needs') needChip.checked = true;

  const errorText = {
    name: 'Enter your name.',
    business: 'Enter your business name.',
    email: 'Enter your email address.',
    emailFormat: 'Enter an email address like name@example.com.',
    message: 'Tell us a little about your business.',
    phone: 'Add a phone number so we can call or text you.'
  };

  const errorIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></svg>';

  const setError = (field, message) => {
    const error = document.getElementById(field.id + '-error');
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      if (error) {
        error.innerHTML = errorIcon + '<span></span>';
        error.querySelector('span').textContent = message;
        error.hidden = false;
      }
    } else {
      field.removeAttribute('aria-invalid');
      if (error) {
        error.hidden = true;
        error.textContent = '';
      }
    }
  };

  // Returns the error message for one field, or an empty string.
  const checkField = (field) => {
    const value = field.value.trim();

    switch (field.name) {
      case 'name':
      case 'business':
      case 'message':
        return value ? '' : errorText[field.name];
      case 'email':
        if (!value) return errorText.email;
        return field.validity.typeMismatch ? errorText.emailFormat : '';
      case 'phone': {
        const replyBy = form.elements.reply_by.value;
        const needsPhone = replyBy === 'Phone call' || replyBy === 'Text message';
        return needsPhone && !value ? errorText.phone : '';
      }
      default:
        return '';
    }
  };

  const checkedFields = ['name', 'business', 'email', 'phone', 'message']
    .map((name) => form.elements[name]);

  const validate = () => {
    let firstProblem = null;
    checkedFields.forEach((field) => {
      const message = checkField(field);
      setError(field, message);
      if (message && !firstProblem) firstProblem = field;
    });
    return firstProblem;
  };

  // Once a field has an error, re-check it as the person types.
  form.addEventListener('input', (event) => {
    const field = event.target;
    if (field.getAttribute('aria-invalid') === 'true') setError(field, checkField(field));
  });

  // Switching away from "Phone call" or "Text message" clears the phone error.
  form.addEventListener('change', (event) => {
    if (event.target.name === 'reply_by') {
      const phone = form.elements.phone;
      if (phone.getAttribute('aria-invalid') === 'true') setError(phone, checkField(phone));
    }
  });

  const showAlert = () => {
    alertRegion.innerHTML =
      '<div class="form-alert">' + errorIcon +
      '<p>Sorry, your message didn’t send. Please try again, or email us at ' +
      '<a href="mailto:' + EMAIL + '">' + EMAIL + '</a>.</p></div>';
  };

  const clearAlert = () => {
    alertRegion.innerHTML = '';
  };

  const setSending = (sending) => {
    submitButton.setAttribute('aria-disabled', String(sending));
    submitButton.textContent = sending ? 'Sending…' : submitLabel;
  };

  const showSent = () => {
    form.hidden = true;
    sentPanel.hidden = false;
    sentPanel.classList.add('pop');
    sentPanel.querySelector('h2').focus();
  };

  let sending = false;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    clearAlert();

    const firstProblem = validate();
    if (firstProblem) {
      firstProblem.focus();
      return;
    }

    // Bots tick the hidden box. Pretend it worked and send nothing.
    if (form.elements.botcheck.checked) {
      showSent();
      return;
    }

    const key = form.elements.access_key.value;
    if (!key || key.startsWith('[')) {
      console.warn('Contact form: add your Web3Forms access key in contact.html.');
      showAlert();
      return;
    }

    const data = new FormData(form);
    const payload = Object.fromEntries(data);
    payload.needs = data.getAll('needs').join(', ') || 'Not given';
    payload.heard_about = payload.heard_about || 'Not given';

    sending = true;
    setSending(true);

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));

      if (response.ok && result.success) {
        form.reset();
        showSent();
      } else {
        showAlert();
      }
    } catch (error) {
      showAlert();
    } finally {
      sending = false;
      setSending(false);
    }
  });

  // "Send another message"
  const resetButton = sentPanel.querySelector('[data-form-reset]');
  resetButton.addEventListener('click', () => {
    sentPanel.hidden = true;
    sentPanel.classList.remove('pop');
    form.hidden = false;
    form.elements.name.focus();
  });
})();
