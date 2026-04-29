const PASSWORD = 'bellesante2026';
const $ = (id) => document.getElementById(id);
let photos = [];
let editingIndex = null;

function today(){ return new Date().toISOString().slice(0,10); }
$('visitDate').value = today();

$('loginBtn').onclick = () => {
  if ($('passwordInput').value === PASSWORD) {
    $('login').classList.add('hidden');
    $('app').classList.remove('hidden');
  } else {
    $('loginError').textContent = 'パスワードが違います';
  }
};
$('passwordInput').addEventListener('keydown', e => { if(e.key === 'Enter') $('loginBtn').click(); });
$('pdfPreviewBtn').onclick = () => window.print();
$('resetBtn').onclick = () => { if(confirm('入力内容をリセットしますか？')) location.reload(); };

document.querySelectorAll('[data-plan]').forEach(btn => {
  btn.onclick = () => {
    const t = $('treatmentPlan');
    t.value += (t.value ? '\n' : '') + btn.dataset.plan;
  };
});

function photoGridClass(){
  const grid = $('photoGrid');
  grid.className = 'photo-grid ' + (photos.length ? `count-${photos.length}` : 'empty');
}

function renderPhotos(){
  const grid = $('photoGrid');
  grid.innerHTML = '';
  photoGridClass();

  if (photos.length === 0) {
    for(let i=0;i<4;i++) grid.appendChild(placeholderBox());
    return;
  }

  photos.forEach((p, index) => {
    const box = document.createElement('div');
    box.className = 'photo-box';
    box.innerHTML = `<img src="${p.src}" style="--brightness:${p.brightness};--scale:${p.scale};--rotate:${p.rotate}deg" alt="口腔内写真"><div class="photo-tools no-print"><button>調整</button></div>`;
    box.querySelector('button').onclick = () => openPhotoEditor(index);
    box.onclick = (e) => { if(e.target.tagName !== 'BUTTON') openPhotoEditor(index); };
    grid.appendChild(box);
  });
}

function placeholderBox(){
  const box = document.createElement('div');
  box.className = 'photo-box';
  box.innerHTML = `<div class="photo-placeholder">📷<small>写真を追加</small></div>`;
  box.onclick = () => $('photoInput').click();
  return box;
}

$('photoInput').onchange = (e) => {
  const files = Array.from(e.target.files || []).slice(0, 4 - photos.length);
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = ev => {
      photos.push({ src: ev.target.result, brightness: 1, scale: 1, rotate: 0 });
      renderPhotos();
    };
    reader.readAsDataURL(file);
  });
  e.target.value = '';
};

function openPhotoEditor(index){
  editingIndex = index;
  updateModalImage();
  $('photoModal').classList.remove('hidden');
}
function updateModalImage(){
  const p = photos[editingIndex];
  if(!p) return;
  const img = $('modalImg');
  img.src = p.src;
  img.style.setProperty('--brightness', p.brightness);
  img.style.setProperty('--scale', p.scale);
  img.style.setProperty('--rotate', `${p.rotate}deg`);
  $('brightnessRange').value = Math.round(p.brightness * 100);
}
$('brightnessRange').oninput = (e) => {
  if(editingIndex === null) return;
  photos[editingIndex].brightness = Number(e.target.value) / 100;
  updateModalImage();
  renderPhotos();
};
$('zoomInBtn').onclick = () => { if(editingIndex !== null){ photos[editingIndex].scale = Math.min(1.8, +(photos[editingIndex].scale + 0.1).toFixed(1)); updateModalImage(); renderPhotos(); } };
$('zoomOutBtn').onclick = () => { if(editingIndex !== null){ photos[editingIndex].scale = Math.max(1, +(photos[editingIndex].scale - 0.1).toFixed(1)); updateModalImage(); renderPhotos(); } };
$('rotateBtn').onclick = () => { if(editingIndex !== null){ photos[editingIndex].rotate = (photos[editingIndex].rotate + 90) % 360; updateModalImage(); renderPhotos(); } };
$('deletePhotoBtn').onclick = () => { if(editingIndex !== null){ photos.splice(editingIndex, 1); closeModal(); renderPhotos(); } };
$('closeModalBtn').onclick = closeModal;
function closeModal(){ editingIndex = null; $('photoModal').classList.add('hidden'); }

function collectData(){
  return {
    patientName: $('patientName').value,
    visitDate: $('visitDate').value,
    dentistName: $('dentistName').value,
    oralStatus: $('oralStatus').value,
    treatmentPlan: $('treatmentPlan').value,
    memo: $('memo').value,
    photos
  };
}
function setData(d){
  $('patientName').value = d.patientName || '';
  $('visitDate').value = d.visitDate || today();
  $('dentistName').value = d.dentistName || '';
  $('oralStatus').value = d.oralStatus || '';
  $('treatmentPlan').value = d.treatmentPlan || '';
  $('memo').value = d.memo || '';
  photos = Array.isArray(d.photos) ? d.photos.slice(0,4) : [];
  renderPhotos();
}
$('saveFileBtn').onclick = () => {
  const d = collectData();
  const filename = `歯科検診表_${d.patientName || '患者'}_${d.visitDate || today()}.json`;
  const blob = new Blob([JSON.stringify(d)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
};
$('loadFileBtn').onclick = () => $('loadFileInput').click();
$('loadFileInput').onchange = (e) => {
  const file = e.target.files && e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try { setData(JSON.parse(ev.target.result)); }
    catch { alert('ファイルを読み込めませんでした'); }
  };
  reader.readAsText(file);
  e.target.value = '';
};

renderPhotos();
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
