(() => {
  'use strict';
  let items = {}, opener = null, loaded = false;
  const dialog = document.createElement('dialog');
  dialog.id = 'ccfm-media-dialog';
  dialog.setAttribute('aria-labelledby', 'ccfm-media-title');
  const heading = document.createElement('div');
  heading.className = 'dialog-heading';
  const title = document.createElement('h2');
  title.id = 'ccfm-media-title';
  const close = document.createElement('button');
  close.type = 'button'; close.textContent = '닫기 ×';
  close.setAttribute('aria-label', '소재 닫기');
  heading.append(title, close);
  const content = document.createElement('div');
  content.className = 'ccfm-media-content';
  const status = document.createElement('p');
  status.className = 'caption'; status.setAttribute('role', 'status');
  dialog.append(heading, content, status);
  document.body.append(dialog);

  function open(item, button, index=0) {
    opener = button;
    title.textContent = item.name;
    status.textContent = item.match_basis === 'meta_ad_source' ? 'Meta 광고에 등록된 소재 · 광고 ID와 연결 확인'
      : item.match_basis === 'placement_delivery' ? '대행사 전달본 · 광고 썸네일과 영상 길이 대조'
      : item.match_basis === 'verified_meta_video' ? '대행사 전달본 · Meta 광고 영상과 대조 완료'
      : '대행사 전달본 · 광고명과 보관 파일명이 일치하는 소재입니다.';
    const media = document.createElement(item.kind === 'video' ? 'video' : 'img');
    if (item.kind === 'video') {
      media.controls = true; media.playsInline = true; media.preload = 'metadata';
      media.setAttribute('aria-label', item.name);
      media.addEventListener('error', () => { status.textContent = '영상을 불러오지 못했습니다. 닫고 다시 열어주세요.'; });
    } else {
      media.alt = item.name;
      media.addEventListener('error', () => { status.textContent = '이미지를 불러오지 못했습니다.'; });
    }
    const files=[item.src, ...(item.alternates||[])];
    if(files.length>1){
      status.replaceChildren();
      files.forEach((_,i)=>{
        const select=document.createElement('button');
        select.type='button';
        select.textContent=String(i+1);
        select.setAttribute('aria-label',(item.kind==='video'?'영상 ':'카드 ')+(i+1)+' 보기');
        select.setAttribute('aria-pressed',String(i===index));
        select.onclick=()=>open(item,button,i);
        status.append(select);
      });
    }
    content.querySelector('video')?.pause();
    media.src = files[index];
    content.replaceChildren(media);
    if(!dialog.open)dialog.showModal();
    if (item.kind === 'video') media.play().catch(() => { status.textContent = '재생 버튼을 눌러 영상을 확인하세요.'; });
  }
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    const video = content.querySelector('video');
    if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
    content.replaceChildren();
    if (opener?.isConnected) opener.focus();
  });

  function decorate() {
    for (const row of document.querySelectorAll('#ads tr[data-ad-id]')) {
      const cell = row.querySelector(".cc-source") || row.cells[0], item = items[row.dataset.adId];
      if (!cell) continue;
      const mediaKey = item ? [item.src,item.name,item.match_basis,...(item.alternates||[])].join('|') : '';
      if (cell.dataset.mediaDecorated === mediaKey) continue;
      if (cell.dataset.mediaDecorated) {
        cell.textContent = cell.dataset.originalLabel;
        delete cell.dataset.mediaDecorated;
      }
      if (!item) {
        if (loaded && !cell.querySelector('.ccfm-media-missing')) {
          const missing = document.createElement('small');
          missing.className = 'ccfm-media-missing'; missing.textContent = ' · 원본 연결 확인 중';
          cell.append(missing);
        }
        continue;
      }
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'ccfm-media-trigger';
      cell.querySelector('.ccfm-media-missing')?.remove();
      cell.dataset.originalLabel = cell.textContent;
      button.textContent = cell.dataset.originalLabel;
      button.setAttribute('aria-haspopup', 'dialog');
      const hint = document.createElement('small');
      hint.textContent = item.kind === 'video' ? '▶ 영상 보기' : '이미지 보기 ↗';
      button.append(hint);
      button.addEventListener('click', () => open(item, button));
      cell.replaceChildren(button);
      cell.dataset.mediaDecorated = mediaKey;
    }
  }
  function refreshMedia() {
    return fetch('ccfm_media.json?t=' + Date.now(), {cache: 'no-store'})
    .then(response => { if (!response.ok) throw Error(); return response.json(); })
    .then(data => {
      items = Object.fromEntries(Object.entries(data.items || {}).filter(([, item]) =>
        ['video', 'image'].includes(item.kind) && [item.src,...(item.alternates||[])].every(src=>
          /^ccfm_media\/[a-f0-9]{16}\.(mp4|webp)$/.test(src) ||
          /^https:\/\/raw\.githubusercontent\.com\/jehyeonyang-oss\/chaakan-creator-guide\/[a-f0-9]{40}\/glowderm-cbo\/ccfm_media\/[a-f0-9]{16}\.(mp4|webp)$/.test(src)
        )));
      loaded = true;
      decorate();
    }).catch(() => { /* Performance remains available when media loading fails. */ });
  }
  window.CCFMMedia = {decorate, refresh:refreshMedia};
})();
