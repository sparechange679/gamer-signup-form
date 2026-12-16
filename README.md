# Frontend Mentor - Gamer sign-up form solution

This is a solution to
the [Gamer sign-up form challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/gamer-sign-up-form).
Frontend Mentor challenges help you improve your coding skills by building realistic projects.

## Table of contents

- [Overview](#overview)
    - [The challenge](#the-challenge)
    - [Screenshot](#screenshot)
    - [Links](#links)
- [My process](#my-process)
    - [Built with](#built-with)
    - [What I learned](#what-i-learned)
    - [Continued development](#continued-development)
    - [Useful resources](#useful-resources)
    - [AI Collaboration](#ai-collaboration)
- [Author](#author)
- [Acknowledgments](#acknowledgments)

## Overview

### The challenge

Users should be able to:

- Fill in the form with a callsign, email, password, and password confirmation, and accept the terms
- Receive form validation messages if:
    - Any field is missed
    - The callsign is shorter than 3 characters, longer than 20, or uses anything other than letters, numbers, `_` or
      `-` (the callsign is trimmed first, so a callsign of only spaces counts as empty)
    - The email address is not formatted correctly
    - The password is shorter than 8 characters
    - The passwords don't match
    - The terms checkbox isn't ticked
- Show and hide each password with the eye button
- See a password strength meter update as they type (Weak, Fair, Good, or Strong - strength is advice only; the one
  password rule is 8 or more characters)
- See a loading state on the button while the form submits, then a success message
- Complete the form only using their keyboard
- Have inputs, hints, error messages, and the success message announced on their screen reader
- View the optimal layout for the interface depending on their device's screen size
- See hover and focus states for all interactive elements on the page

A field is checked when it loses focus with something in it, and once checked it re-checks on every keystroke.
Submitting an invalid form checks every field, moves focus to the first invalid one, and announces how many fields need
attention. The optional Operator ID readout beside the form is also built: it counts how many of the five fields are
ready, shows the callsign once it is valid, lists a fault code (Missing, Too short, Too long, Bad character, Malformed,
Mismatch, Required) for fields in error, and switches to "Provisioned" with every row "Locked" after a successful
submit. On tablet and mobile it collapses to a one-line strip.

### Screenshot

![](screenshot.png)

A completed form on desktop (1440px wide), showing green check icons, a Strong password meter, 5/5 ready in the Operator
ID readout, and every row status as OK.

### Links

- Solution URL: [Source Code](https://github.com/sparechange679/gamer-signup-form.git)
- Live Site URL: [Gamer Signup Form](https://sparechange679.github.io/gamer-signup-form/)
- Open `index.html` in a browser, or serve the folder with any static file server (for
  example, `python3 -m http.server 8000 .`)

## My process

### Built with

- Semantic HTML5 markup
- CSS custom properties (colors, fonts, and accents from `style-guide.md`)
- Flexbox and CSS Grid
- Vanilla JavaScript for the validation state machine, password strength meter, Operator ID readout, and submit/success
  flow - no framework
- Local `@font-face` fonts: Orbitron (800) and JetBrains Mono (400, 700)
- The supplied SVG assets (logo, eye/eye-off, ticks, alert, hex check, backdrop pattern)
- Responsive layouts matching the 375px mobile and 1440px desktop designs, with an intermediate single-column layout for
  tablet widths

### What I learned

The big lesson was modeling validation as a state per field rather than validating on every keystroke from the start.
Only "checked" fields display messages, and a field becomes checked when it loses focus with something in it:

```js
field.input.addEventListener('blur', () => {
    // Checked when it loses focus with something in it.
    if (field.input.value.length > 0 && !field.touched) {
        field.touched = true;
    }
    refreshField(name);
    if (name === 'password') refreshStrength();
    refreshReadout();
});
```

Once checked, a field re-validates on every `input` event, so errors clear and the check icon appears as soon as the
value is fixed. Typing in the password also re-checks the confirmation field, but only if that field has already been
checked. On submit, every field is marked checked, focus moves to the first invalid field, and a visually hidden live
region announces e.g. "3 fields need attention".

Moving `aria-describedby` between the hint and the error element kept screen reader announcements accurate - each field
describes itself by its hint normally, and by its error message while one is showing:

```js
if (showError) {
    field.input.setAttribute('aria-invalid', 'true');
    field.input.setAttribute('aria-describedby', field.errorEl.id);
} else {
    field.input.removeAttribute('aria-invalid');
    // ... describedby falls back to the hint, if the field has one
}
```

The strength meter is a capped scoring function exposed with the `meter` ARIA role, updated from the first character
typed:

```js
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
```

That produces the brief's examples: `neoncore` is Weak, `neoncore99` is Fair, `Neoncore99` is Good, and `Tr4nsm1t!Nexus`
is Strong.

For the visual details, the lime corner brackets on the panel are just pseudo-elements with two borders, and the
double-line focus ring in the designs is a lime border plus a lime `outline` with a small offset:

```css
.text-input:focus {
    border-color: var(--lime-500);
    outline: 1px solid var(--lime-500);
    outline-offset: 2px;
}
```

### Continued development

Areas I want to keep working on:

- Testing the full flow with a real screen reader (e.g. NVDA/VoiceOver) and adding a manual accessibility pass -
  automated tests can verify `aria-describedby` wiring and focus targets, but not how announcements actually sound
- The remaining optional ideas from the brief: warning when Caps Lock is on in a password field, and animating the hex
  check on the success screen so it draws itself in
- Building a matching log-in form that reuses the field, button, and error styles
- Refining the intermediate tablet layout, which sits between the supplied mobile and desktop designs

### Useful resources

- [MDN:
  `aria-describedby`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-describedby) -
  Used to point each input at its hint or its error message, and at the terms error from the checkbox.
- [MDN: `meter` role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/meter_role) - The strength
  meter exposes `aria-valuenow` (0–4) and `aria-valuetext` ("Weak" … "Strong") so the meter is meaningful without seeing
  it.
- [MDN: `:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible) - For the lime focus outlines
  on buttons, links, and eye toggles, and for keeping mouse clicks from picking up keyboard-only styles in the wrong
  places.
- [MDN: `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) - Used
  to switch off the invalid-submit panel shake and the blinking underscore in the loading button for users who prefer
  reduced motion.

### AI Collaboration

- What tools did I use? OpenCode, running the Muse Ember model, as an AI coding assistant throughout the build.
- How did I use it? To draft and implement the HTML structure, the CSS (custom properties, corner brackets, responsive
  Operator ID strip, focus/hover states), and the JavaScript validation state machine, strength scoring, and
  submit/success flow - then iterate against the design JPGs using local screenshots. I also had it write automated
  browser tests (Playwright driving Chromium) covering the brief's strength examples, blur/submit validation timing,
  live re-checking, focus management, the "fields need attention" announcement, and the loading-to-success transition on
  desktop and mobile.
- What worked well? Structuring the touched/checked validation behavior and the dynamic `aria-describedby` wiring, and
  quickly comparing screenshots of every state against the designs.
- What didn't? Spacing and sizes estimated from static JPGs still needed screenshot-by-screenshot correction, and
  automated tests can't judge how screen reader announcements sound - that part needs a manual assistive-technology
  pass, which is listed under Continued development.

## Author

- Frontend Mentor - [@sparechange679](https://www.frontendmentor.io/profile/sparechange679)

## Acknowledgments

Thanks to Frontend Mentor for the challenge, the designs, the starter assets, and the style guide this build is based
on.
