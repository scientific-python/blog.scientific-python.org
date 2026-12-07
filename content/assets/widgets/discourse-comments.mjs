function currentTheme() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

// embed.js cannot reach into the shadow root of a widget, so this does its job
function render({ model, el }) {
  const discourseUrl = model.get('discourseUrl');
  const siteUrl = model.get('siteUrl');

  // Discourse only allows the public site to embed it
  if (location.origin !== siteUrl) {
    const note = document.createElement('p');
    note.textContent = `Comments are shown on ${siteUrl.replace(/^https?:\/\//, '')} only.`;
    el.replaceChildren(note);
    return;
  }

  const embedUrl = model.get('embedUrl') ?? siteUrl + location.pathname.replace(/\/$/, '');

  const iframe = document.createElement('iframe');
  iframe.src = `${discourseUrl}/embed/comments?embed_url=${encodeURIComponent(embedUrl)}`;
  iframe.title = 'Comments';
  iframe.width = '100%';
  iframe.scrolling = 'no';
  iframe.style.border = '0';
  iframe.referrerPolicy = 'no-referrer-when-downgrade';
  el.replaceChildren(iframe);

  const sendTheme = () => {
    iframe.contentWindow?.postMessage({ theme: currentTheme() }, discourseUrl);
  };

  const onMessage = (event) => {
    if (event.origin !== discourseUrl || !event.data) return;
    if (event.data === 'iframe loaded') {
      sendTheme();
    } else if (event.data.type === 'discourse-resize' && event.data.height) {
      iframe.style.height = `${event.data.height}px`;
    } else if (event.data.type === 'discourse-scroll' && event.data.top) {
      window.scrollTo(0, iframe.getBoundingClientRect().top + window.scrollY + event.data.top);
    }
  };
  window.addEventListener('message', onMessage);

  const observer = new MutationObserver(sendTheme);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  return () => {
    window.removeEventListener('message', onMessage);
    observer.disconnect();
  };
}

export default { render };
