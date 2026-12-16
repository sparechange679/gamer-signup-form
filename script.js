'use strict';

/*
 * NEONCORE sign-up form
 *
 * Validation timing (per the challenge brief):
 * - A field is "checked" when it loses focus with something in it.
 * - Once checked, it re-checks on every keystroke; the error clears as
 *   soon as the value is fixed and the check icon appears immediately.
 * - Before a field has been checked, no message shows while typing;
 *   empty-field messages for unchecked fields only appear on submit.
 * - The terms error only appears on submit and clears on change.
 */

const form = document.getElementById('signup-form');
const panel = document.getElementById('panel');
const formView = document.getElementById('form-view');
const successView = document.getElementById('success-view');
const formStatus = document.getElementById('form-status');
const submitButton = document.getElementById('submit-btn');
const submitLabel = document.getElementById('submit-label');
const operatorId = document.getElementById('operator-id');
const readyCounts = document.querySelectorAll('.ready-count');
const successTitle = document.getElementById('success-title');
const successCallsign = document.getElementById('success-callsign');

const CALLSIGN_PATTERN = /^[A-Za-z0-9_-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fields = {
  callsign: makeField('callsign'),
  email: makeField('email'),
  password: makeField('password'),
  confirm: makeField('confirm'),
  terms: makeField('terms'),
};

const textFieldNames = ['callsign', 'email', 'password', 'confirm'];
const fieldOrder = ['callsign', 'email', 'password', 'confirm', 'terms'];

const faults = {
  callsign: { empty: 'Missing', short: 'Too short', long: 'Too long', chars: 'Bad character' },
  email: { empty: 'Missing', invalid: 'Malformed' },
  password: { empty: 'Missing', short: 'Too short' },
  confirm: { empty: 'Missing', mismatch: 'Mismatch' },
  terms: { required: 'Required' },
};

function makeField(name) {
  const wrapper = document.querySelector(`[data-field="${name}"]`);
  const input = wrapper.querySelector(name === 'terms' ? '.checkbox' : '.text-input');
  const hint = wrapper.querySelector('.hint');
  const errorEl = document.getElementById(`${name}-error`);
  const errorText = errorEl ? errorEl.querySelector('[data-error-text]') : null;
  const check = wrapper.querySelector('[data-check]');

  return {
    name,
    wrapper,
    input,
    hint,
    errorEl,
    errorText,
    check,
    touched: false, // has been checked (blurred with content, or submitted)
    valid: false, // validity of the current value
    fault: null, // short fault code for the Operator ID readout
  };
}

/* ---------------- Validation ---------------- */

function validateValue(name) {
  const value = fields[name].input.value;

  switch (name) {
    case 'callsign': {
      const trimmed = value.trim();
      if (trimmed.length === 0) {
        return invalid('Enter a callsign', faults.callsign.empty);
      }
      if (trimmed.length < 3) {
        return invalid('Use at least 3 characters', faults.callsign.short);
      }
      if (trimmed.length > 20) {
        return invalid('Use 20 characters or fewer', faults.callsign.long);
      }
      if (!CALLSIGN_PATTERN.test(trimmed)) {
        return invalid('Use letters, numbers, _ or - only', faults.callsign.chars);
      }
      return valid();
    }
    case 'email': {
      const trimmed = value.trim();
      if (trimmed.length === 0) {
        return invalid('Enter your email', faults.email.empty);
      }
      if (!EMAIL_PATTERN.test(trimmed)) {
        return invalid('Enter a valid email, like you@example.com', faults.email.invalid);
      }
      return valid();
    }
    case 'password': {
      if (value.length === 0) {
        return invalid('Enter a password', faults.password.empty);
      }
      if (value.length < 8) {
        return invalid('Use at least 8 characters', faults.password.short);
      }
      return valid();
    }
    case 'confirm': {
      if (value.length === 0) {
        return invalid('Confirm your password', faults.confirm.empty);
      }
      if (value !== fields.password.input.value) {
        return invalid("Passwords don't match", faults.confirm.mismatch);
      }
      return valid();
    }
    case 'terms': {
      if (!fields.terms.input.checked) {
        return invalid('Accept the terms to continue', faults.terms.required);
      }
      return valid();
    }
    default:
      return valid();
  }
}

function invalid(message, fault) {
  return { valid: false, message, fault };
}

function valid() {
  return { valid: true, message: '', fault: null };
}

/*
 * Re-validate a field and paint its state.
 * `showMessage` is false for untouched fields (validity is still tracked
 * silently for the confirm-password dependency, but nothing is displayed).
 */
function refreshField(name) {
  const field = fields[name];
  const result = validateValue(name);
  field.valid = result.valid;
  field.fault = result.fault;

  const showError = field.touched && !result.valid;
  const showCheck = field.touched && result.valid && name !== 'terms';

  field.wrapper.classList.toggle('is-invalid', showError);
  if (field.check) field.check.hidden = !showCheck;

  if (field.errorEl) {
    field.errorEl.hidden = !showError;
    if (showError) field.errorText.textContent = result.message;
  }
  if (field.hint) {
    field.hint.hidden = showError;
  }

  if (name === 'terms') {
    if (showError) {
      field.input.setAttribute('aria-invalid', 'true');
      field.input.setAttribute('aria-describedby', 'terms-error');
    } else {
      field.input.removeAttribute('aria-invalid');
      field.input.removeAttribute('aria-describedby');
    }
  } else if (showError) {
    field.input.setAttribute('aria-invalid', 'true');
    field.input.setAttribute('aria-describedby', field.errorEl.id);
  } else {
    field.input.removeAttribute('aria-invalid');
    if (field.hint) {
      field.input.setAttribute('aria-describedby', field.hint.id);
    } else {
      field.input.removeAttribute('aria-describedby');
    }
  }

  return result;
}

/* ---------------- Password strength ---------------- */

const meter = document.getElementById('password-meter');
const strengthLabel = document.getElementById('strength-label');
const STRENGTH_NAMES = ['', 'Weak', 'Fair', 'Good', 'Strong'];

function passwordStrength(value) {
  if (value.length === 0) return 0;
  if (value.length < 8) return 1;

  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  return Math.min(score, 4);
}

function refreshStrength() {
  const value = fields.password.input.value;
  const level = passwordStrength(value);

  meter.dataset.strength = String(level);
  fields.password.wrapper.dataset.strength = String(level);
  meter.setAttribute('aria-valuenow', String(level));
  if (level === 0) {
    meter.removeAttribute('aria-valuetext');
    strengthLabel.textContent = '';
  } else {
    meter.setAttribute('aria-valuetext', STRENGTH_NAMES[level]);
    strengthLabel.textContent = STRENGTH_NAMES[level];
  }
}

/* ---------------- Operator ID readout ---------------- */

const rowStatusEls = {};
document.querySelectorAll('.operator-row').forEach((row) => {
  rowStatusEls[row.dataset.row] = row.querySelector('[data-status]');
});

function isReady(name) {
  if (name === 'terms') return fields.terms.input.checked;
  return fields[name].touched && fields[name].valid;
}

function refreshReadout() {
  let readyCount = 0;

  fieldOrder.forEach((name) => {
    const field = fields[name];
    const statusEl = rowStatusEls[name];
    statusEl.className = 'row-status';

    if (name === 'terms') {
      if (field.input.checked) {
        statusEl.textContent = 'OK';
        statusEl.classList.add('is-ok');
        readyCount += 1;
      } else {
        statusEl.textContent = 'Required';
        if (field.touched && !field.valid) statusEl.classList.add('is-error');
      }
      return;
    }

    if (isReady(name)) {
      statusEl.textContent = 'OK';
      statusEl.classList.add('is-ok');
      readyCount += 1;
    } else if (field.touched && !field.valid) {
      statusEl.textContent = field.fault || 'Missing';
      statusEl.classList.add('is-error');
    } else {
      statusEl.textContent = 'Pending';
    }
  });

  const readyText = `${readyCount}/5 ready`;
  readyCounts.forEach((el) => {
    el.textContent = readyText;
    el.classList.toggle('is-complete', readyCount === 5);
  });

  const callsignField = fields.callsign;
  if (isReady('callsign')) {
    operatorId.textContent = callsignField.input.value.trim();
    operatorId.classList.remove('is-unassigned');
  } else {
    operatorId.textContent = 'Unassigned';
    operatorId.classList.add('is-unassigned');
  }
}

/* ---------------- Show / hide passwords ---------------- */

document.querySelectorAll('[data-eye-for]').forEach((button) => {
  const input = document.getElementById(button.dataset.eyeFor);
  const icon = button.querySelector('img');

  button.addEventListener('click', () => {
    const reveal = input.type === 'password';
    setPasswordVisibility(input, button, icon, reveal);
  });
});

function setPasswordVisibility(input, button, icon, reveal) {
  input.type = reveal ? 'text' : 'password';
  const label = reveal ? 'Hide password' : 'Show password';
  const confirmSuffix = input.id === 'confirm' ? ' confirm' : '';
  button.setAttribute(
    'aria-label',
    reveal
      ? `Hide${confirmSuffix} password`
      : `Show${confirmSuffix} password`
  );
  button.setAttribute('aria-pressed', String(reveal));
  if (icon) {
    icon.src = reveal
      ? './assets/images/icon-eye-off.svg'
      : './assets/images/icon-eye.svg';
  }
}

function hideAllPasswords() {
  document.querySelectorAll('[data-eye-for]').forEach((button) => {
    const input = document.getElementById(button.dataset.eyeFor);
    setPasswordVisibility(input, button, button.querySelector('img'), false);
  });
}

/* ---------------- Field events ---------------- */

textFieldNames.forEach((name) => {
  const field = fields[name];

  field.input.addEventListener('blur', () => {
    // Checked when it loses focus with something in it.
    if (field.input.value.length > 0 && !field.touched) {
      field.touched = true;
    }
    refreshField(name);
    if (name === 'password') refreshStrength();
    refreshReadout();
  });

  field.input.addEventListener('input', () => {
    refreshField(name);
    if (name === 'password') {
      refreshStrength();
      // Typing in the password re-checks an already-checked confirm field.
      if (fields.confirm.touched) refreshField('confirm');
    }
    refreshReadout();
  });
});

fields.terms.input.addEventListener('change', () => {
  refreshField('terms');
  refreshReadout();
});

/* ---------------- Submit ---------------- */

form.addEventListener('submit', (event) => {
  event.preventDefault();

  // Check every field and surface all messages.
  fieldOrder.forEach((name) => {
    fields[name].touched = true;
    refreshField(name);
  });
  refreshStrength();
  refreshReadout();

  const invalidFields = fieldOrder.filter((name) => !fields[name].valid);

  if (invalidFields.length > 0) {
    const count = invalidFields.length;
    formStatus.textContent = '';
    window.setTimeout(() => {
      formStatus.textContent =
        count === 1 ? '1 field needs attention' : `${count} fields need attention`;
    }, 50);

    panel.classList.remove('is-shaking');
    // Restart the shake animation if it was already applied.
    void panel.offsetWidth;
    panel.classList.add('is-shaking');

    fields[invalidFields[0]].input.focus();
    return;
  }

  startSubmission();
});

panel.addEventListener('animationend', () => {
  panel.classList.remove('is-shaking');
});

function startSubmission() {
  hideAllPasswords();

  const controls = form.querySelectorAll('input, button, a');
  controls.forEach((el) => {
    if (el === submitButton) return;
    el.disabled = true;
  });

  submitButton.disabled = true;
  submitButton.classList.add('is-loading');
  submitLabel.innerHTML = 'Transmitting<span class="btn-cursor">_</span>';
  submitButton.setAttribute('aria-busy', 'true');

  window.setTimeout(showSuccess, 1500);
}

function showSuccess() {
  // Keep the panel the same height as the form view it's replacing.
  panel.style.minHeight = `${panel.offsetHeight}px`;

  const callsign = fields.callsign.input.value.trim();
  successCallsign.textContent = callsign;

  formView.hidden = true;
  successView.hidden = false;

  operatorId.textContent = callsign;
  operatorId.classList.remove('is-unassigned');
  readyCounts.forEach((el) => {
    el.textContent = 'Provisioned';
    el.classList.remove('is-complete');
    el.classList.add('is-provisioned');
  });
  Object.values(rowStatusEls).forEach((statusEl) => {
    statusEl.textContent = 'Locked';
    statusEl.className = 'row-status is-locked';
  });

  successTitle.focus();
}

/* ---------------- Initial state ---------------- */

fieldOrder.forEach((name) => refreshField(name));
refreshStrength();
refreshReadout();
