(() => {
  const s = document.currentScript;
  const expires = Date.parse(s && s.dataset.expires);
  const KEY = 'chaakan_staff';
  const p = new URLSearchParams(location.search).get('staff');
  let staff = false;
  try {
    if (p === 'chaakan') localStorage.setItem(KEY, '1');
    else if (p === '0') localStorage.removeItem(KEY);
    staff = localStorage.getItem(KEY) === '1';
  } catch (e) {}
  if (p === 'chaakan') staff = true;
  if (staff || isNaN(expires)) return;
  function expire() {
    if (Date.now() < expires) return;
    document.documentElement.style.visibility = 'hidden';
    function showNotice() {
      document.title = '공유 기간이 끝난 가이드';
      document.querySelectorAll('video').forEach(video => video.pause());
      document.body.innerHTML = '<main style="max-width:560px;margin:20vh auto;padding:32px;font-family:sans-serif;line-height:1.8"><h1 style="font-size:28px">공유 기간이 끝난 가이드입니다.</h1><p>가이드가 필요하시면 담당자에게 문의해 주세요.</p></main>';
      document.documentElement.style.visibility = 'visible';
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showNotice, {once:true});
    else showNotice();
  }
  expire();
  setInterval(expire, 30000);
})();
