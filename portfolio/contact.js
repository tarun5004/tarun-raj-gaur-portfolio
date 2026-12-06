const email = 'hello@tarunrajgaur.dev';
const whatsapp = 'https://wa.me/919389043228';

const widget = document.createElement('div');
widget.innerHTML = `
  <button class="contact-launcher" type="button" aria-label="Open contact options" aria-haspopup="dialog" aria-controls="contact-dialog">
    <span class="contact-bot" aria-hidden="true"><span class="bot-antenna"></span><span class="bot-screen"></span></span>
  </button>
  <dialog class="contact-dialog" id="contact-dialog" aria-labelledby="contact-dialog-title">
    <div class="contact-panel">
      <header class="contact-panel-header">
        <div><h2 id="contact-dialog-title">Contact Tarun<span>.</span></h2><p>Tell me what you’re working on.</p></div>
        <button class="contact-close" type="button" aria-label="Close contact options" autofocus>×</button>
      </header>
      <div class="contact-options">
        <a class="contact-channel" href="${whatsapp}" target="_blank" rel="noopener noreferrer">WhatsApp <span aria-hidden="true">→</span></a>
        <a class="contact-channel" href="mailto:${email}">Email <span aria-hidden="true">→</span></a>
      </div>
      <form class="contact-form">
        <label for="contact-name">Name</label>
        <input id="contact-name" name="name" autocomplete="name" maxlength="80" required>
        <label for="contact-email">Email</label>
        <input id="contact-email" name="email" type="email" autocomplete="email" maxlength="150" required>
        <label for="contact-message">Message</label>
        <textarea id="contact-message" name="message" rows="3" maxlength="1200" required></textarea>
        <p>Opens a draft in your email app so you can review and send it.</p>
        <div class="contact-form-actions">
          <button class="button primary" type="submit">Open email draft</button>
          <button class="contact-copy" type="button">Copy message</button>
        </div>
        <p class="contact-status" role="status"></p>
      </form>
    </div>
  </dialog>
`;

document.body.append(widget);
const launcher = widget.querySelector('.contact-launcher');
const dialog = widget.querySelector('dialog');
const close = widget.querySelector('.contact-close');
const form = widget.querySelector('form');
const status = widget.querySelector('.contact-status');

function openContact() {
  if (!dialog.open) dialog.showModal();
}

function getDraft() {
  const data = new FormData(form);
  const name = data.get('name').trim();
  return {
    subject: `Portfolio enquiry from ${name}`,
    body: `${data.get('message').trim()}\n\nFrom ${name}\nReply to ${data.get('email').trim()}`,
  };
}

launcher.addEventListener('click', openContact);
document.querySelectorAll('[data-contact-open]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    openContact();
  });
});
close.addEventListener('click', () => dialog.close());

form.addEventListener('input', () => { status.textContent = ''; });
form.addEventListener('submit', event => {
  event.preventDefault();
  const { subject, body } = getDraft();
  status.textContent = 'Your email draft is ready. You can also copy the message if your mail app does not open.';
  window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
widget.querySelector('.contact-copy').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  try {
    await navigator.clipboard.writeText(getDraft().body);
    status.textContent = 'Message copied.';
  } catch {
    status.textContent = 'Copy is unavailable here. You can select your message or open an email draft.';
  }
});
