// Praca bez internetu i przycisk instalacji.
{
  const p = document.createElement('p'); p.id = 's-off'; p.textContent = 'Zapisuję grę do użycia bez internetu…';
  document.querySelector('#d-set form').lastElementChild.before(p);
  const bad = () => { p.textContent = 'W tej przeglądarce gra wymaga internetu.'; };
  if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(bad); navigator.serviceWorker.ready.then(() => { p.textContent = 'Gra jest zapisana i działa bez internetu.'; }); } else bad();
}
{
  const b = document.getElementById('b-inst'); let ev = null;
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; b.hidden = false; });
  addEventListener('appinstalled', () => { b.hidden = true; });
  if (ios && !app) b.hidden = false; // iPhone nie ma okna instalacji, pokazujemy instrukcję
  b.onclick = async () => {
    if (ev) { ev.prompt(); await ev.userChoice; ev = null; b.hidden = true; return; }
    const d = document.createElement('dialog');
    d.innerHTML = '<h2>Instalacja na iPhonie</h2><p style="margin:12px 0">W Safari dotknij przycisku Udostępnij (kwadrat ze strzałką w górę, czasem schowany pod trzema kropkami). Przewiń listę i wybierz „Do ekranu początkowego”, potem „Dodaj”.</p><button class="hot">Gotowe</button>';
    document.body.append(d); d.querySelector('button').onclick = () => d.remove(); d.showModal();
  };
}
