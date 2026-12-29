/* ================================================
   Aws Fight 3D — المرحلة 5: الواجهة والمتجر
   ================================================ */

// ============ إدارة الشاشات ============
const UI_SCREENS = ['menu-screen', 'shop-screen', 'create-room-screen', 'join-room-screen', 'welcome-screen', 'profile-screen'];

function uiHideAllScreens() {
  UI_SCREENS.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.classList.add('hidden'); el.style.display = ''; }
  });
}

function refreshGoldDisplay() {
  const save = getSave();
  const gold = save.gold || 0;
  const el1 = document.getElementById('gold-display');
  const el2 = document.getElementById('shop-gold');
  if (el1) el1.textContent = gold;
  if (el2) el2.textContent = gold;
}

function uiShowMenu() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';

  // زر الرجوع مخفي في القائمة
  const backBtn = document.getElementById('floating-back-btn');
  if (backBtn) backBtn.classList.add('hidden');

  // إخفاء منطقة الكاميرا
  const cda = document.getElementById('camera-drag-area');
  if (cda) cda.classList.remove('active');

  if (typeof showMainMenu === 'function') {
    showMainMenu();
  } else {
    document.getElementById('menu-screen').classList.remove('hidden');
    if (typeof setCameraOrbit === 'function') setCameraOrbit(true);
  }
  refreshGoldDisplay();
  updateHeartsHUD();
  updatePlayerInfoDisplay();

  // موسيقى القائمة
  if (typeof startMenuMusic === 'function') startMenuMusic();
}

function uiShowShop() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  document.getElementById('shop-screen').classList.remove('hidden');
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);

  if (typeof game !== 'undefined' && game.running) game.running = false;
  if (typeof clearBattle === 'function') clearBattle();
  if (typeof hideResult === 'function') hideResult();

  showFloatingBack();
  renderShop();
  updateHeartsHUD();
}

function uiShowCreateRoom() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  document.getElementById('create-room-screen').classList.remove('hidden');
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);

  if (typeof game !== 'undefined' && game.running) game.running = false;
  if (typeof clearBattle === 'function') clearBattle();
  if (typeof hideResult === 'function') hideResult();

  showFloatingBack();

  if (typeof createRoom === 'function') {
    createRoom();
  } else {
    document.getElementById('room-id-display').textContent = '----';
    document.getElementById('create-status').textContent = 'قريباً';
    document.getElementById('create-status').style.color = '#8af';
  }
}

function uiShowJoinRoom() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  document.getElementById('join-room-screen').classList.remove('hidden');
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);

  if (typeof game !== 'undefined' && game.running) game.running = false;
  if (typeof clearBattle === 'function') clearBattle();
  if (typeof hideResult === 'function') hideResult();

  showFloatingBack();

  document.getElementById('join-input').value = '';
  document.getElementById('join-status').textContent = '';
}

// ============ المتجر ============
function renderShop() {
  const save = getSave();
  const gold = save.gold || 0;
  const owned = save.owned || ['aws'];
  const currentFighter = save.currentFighter || 'aws';
  const upgradeAtk = save.upgradeAtk || 1;
  const upgradeHp = save.upgradeHp || 1;

  document.getElementById('shop-gold').textContent = gold;

  const grid = document.getElementById('shop-grid');
  grid.innerHTML = '';

      const bossUnlocked = save.bossUnlocked || false;

  Object.keys(FIGHTERS_DATA).forEach(key => {
    const f = FIGHTERS_DATA[key];
    if (f.special && !bossUnlocked) return;   // مخفي حتى فتحه
    const isOwned = owned.includes(key);
    const isEquipped = currentFighter === key;

    const card = document.createElement('div');
    card.className = 'shop-card';
    if (isEquipped) card.classList.add('owned');
    else if (!isOwned) card.classList.add('locked');

    const preview = document.createElement('div');
    preview.className = 'fighter-preview';
    preview.textContent = f.portrait;
    const hexColor = '#' + f.accentColor.toString(16).padStart(6, '0');
    preview.style.borderColor = hexColor;
    preview.style.boxShadow = `0 0 16px ${hexColor}`;

    const name = document.createElement('div');
    name.style.fontWeight = '800';
    name.style.fontSize = '14px';
    name.textContent = f.name;

    const price = document.createElement('div');
    price.style.fontSize = '12px';
    price.style.color = '#fc4';
    price.textContent = isOwned
      ? (isEquipped ? '✓ مجهّز' : 'مملوك')
      : `🪙 ${f.price}`;

    const btn = document.createElement('button');
    btn.className = 'shop-btn';

    if (isEquipped) {
      btn.textContent = 'مجهّز';
      btn.disabled = true;
    } else if (isOwned) {
      btn.textContent = 'تجهيز';
      btn.onclick = () => {
        const s = getSave();
        s.currentFighter = key;
        setSave(s);
        playSound('click');
        if (typeof fighterToast === 'function') {
          fighterToast(`✓ تم تجهيز: ${f.name}`);
        }
        renderShop();
      };
    } else {
      btn.textContent = `شراء (${f.price} 🪙)`;
      if (gold < f.price) btn.disabled = true;
      btn.onclick = () => {
        const s = getSave();
        if ((s.gold || 0) >= f.price) {
          s.gold = (s.gold || 0) - f.price;
          s.owned = (s.owned || ['aws']).concat([key]);
          s.currentFighter = key;
          setSave(s);
          playSound('coin');
          if (typeof fighterToast === 'function') {
            fighterToast(`✓ اشتريت ${f.name}!`);
          }
          refreshGoldDisplay();
          renderShop();
        }
      };
    }

    card.appendChild(preview);
    card.appendChild(name);
    card.appendChild(price);
    card.appendChild(btn);
    grid.appendChild(card);
  });

  // ============ الترقيات ============
  document.getElementById('atk-level').textContent = `المستوى ${upgradeAtk}`;
  document.getElementById('hp-level').textContent = `المستوى ${upgradeHp}`;

  const atkCost = upgradeAtk * GAME_CONST.UPGRADE_COST;
  const hpCost = upgradeHp * GAME_CONST.UPGRADE_COST;
  const atkMaxed = upgradeAtk >= GAME_CONST.UPGRADE_MAX;
  const hpMaxed = upgradeHp >= GAME_CONST.UPGRADE_MAX;

  const atkBtn = document.getElementById('btn-upgrade-atk');
  atkBtn.textContent = atkMaxed ? 'الحد الأقصى' : `ترقية (${atkCost} 🪙)`;
  atkBtn.disabled = gold < atkCost || atkMaxed;
  atkBtn.onclick = () => {
    const s = getSave();
    const curAtk = s.upgradeAtk || 1;
    const cost = curAtk * GAME_CONST.UPGRADE_COST;
    if ((s.gold || 0) >= cost && curAtk < GAME_CONST.UPGRADE_MAX) {
      s.gold = (s.gold || 0) - cost;
      s.upgradeAtk = curAtk + 1;
      setSave(s);
      playSound('coin');
      if (typeof fighterToast === 'function') {
        fighterToast(`✓ الهجوم الآن المستوى ${s.upgradeAtk}`);
      }
      refreshGoldDisplay();
      renderShop();
    }
  };

  const hpBtn = document.getElementById('btn-upgrade-hp');
  hpBtn.textContent = hpMaxed ? 'الحد الأقصى' : `ترقية (${hpCost} 🪙)`;
  hpBtn.disabled = gold < hpCost || hpMaxed;
  hpBtn.onclick = () => {
    const s = getSave();
    const curHp = s.upgradeHp || 1;
    const cost = curHp * GAME_CONST.UPGRADE_COST;
    if ((s.gold || 0) >= cost && curHp < GAME_CONST.UPGRADE_MAX) {
      s.gold = (s.gold || 0) - cost;
      s.upgradeHp = curHp + 1;
      setSave(s);
      playSound('coin');
      if (typeof fighterToast === 'function') {
        fighterToast(`✓ الصحة الآن المستوى ${s.upgradeHp}`);
      }
      refreshGoldDisplay();
      renderShop();
    }
  };
}

// ============ نسخ الكود ============
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch(e) {}
  document.body.removeChild(ta);
}

// ============ ربط جميع أزرار الواجهة ============
function bindUIButtons() {

  // ---- شاشة الترحيب ----
  bindStage7UI();

  // ---- الملف الشخصي ----
  const profBtn = document.getElementById('btn-profile');
  if (profBtn) profBtn.onclick = () => { playSound('click'); uiShowProfile(); };
  const profBack = document.getElementById('profile-back');
  if (profBack) profBack.onclick = () => { playSound('click'); uiShowMenu(); };
  const profSave = document.getElementById('btn-save-profile');
  if (profSave) profSave.onclick = () => { playSound('click'); saveProfile(); };

  // ---- ربط العناصر الجديدة ----
  bindFloatingBack();
  bindAdHeartButtons();
  bindMusicToggle();

  // ---- المتجر ----
  const shopBtn = document.getElementById('btn-shop');
  if (shopBtn) shopBtn.onclick = () => { playSound('click'); uiShowShop(); };

  const shopBack = document.getElementById('shop-back');
  if (shopBack) shopBack.onclick = () => { playSound('click'); uiShowMenu(); };

  // ---- إنشاء غرفة ----
  const createBtn = document.getElementById('btn-create-room');
  if (createBtn) createBtn.onclick = () => { playSound('click'); uiShowCreateRoom(); };

  const createBack = document.getElementById('create-back');
  if (createBack) createBack.onclick = () => { playSound('click'); uiShowMenu(); };

  // ---- انضمام لغرفة ----
  const joinBtn = document.getElementById('btn-join-room');
  if (joinBtn) joinBtn.onclick = () => { playSound('click'); uiShowJoinRoom(); };

  const joinBack = document.getElementById('join-back');
  if (joinBack) joinBack.onclick = () => { playSound('click'); uiShowMenu(); };

  // ---- زر الاتصال (placeholder للمرحلة 6) ----
  const joinSubmit = document.getElementById('btn-join-submit');
  if (joinSubmit && typeof joinRoom !== 'function') {
    joinSubmit.onclick = () => {
      playSound('click');
      document.getElementById('join-status').textContent = 'قريباً — المرحلة 6';
      document.getElementById('join-status').style.color = '#8af';
    };
  }

  // ---- نسخ كود الغرفة ----
  const copyBtn = document.getElementById('btn-copy-code');
  if (copyBtn) {
    copyBtn.onclick = () => {
      const code = document.getElementById('room-id-display').textContent;
      if (code && code !== '----' && /^\d{4}$/.test(code)) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(() => {
            if (typeof fighterToast === 'function') {
              fighterToast(`✓ تم نسخ الكود: ${code}`);
            }
            playSound('coin');
          }).catch(() => {
            fallbackCopy(code);
            if (typeof fighterToast === 'function') {
              fighterToast(`✓ تم نسخ الكود: ${code}`);
            }
            playSound('coin');
          });
        } else {
          fallbackCopy(code);
          if (typeof fighterToast === 'function') {
            fighterToast(`✓ تم نسخ الكود: ${code}`);
          }
          playSound('coin');
        }
      } else {
        if (typeof fighterToast === 'function') {
          fighterToast('لا يوجد كود غرفة بعد');
        }
      }
    };
  }

  // ---- مسح الحفظ ----
  const clearBtn = document.getElementById('btn-clear-save');
  if (clearBtn) clearBtn.onclick = () => {
    if (confirm('هل تريد مسح كل التقدم؟ (الذهب، المقاتلون، الترقيات)')) {
      localStorage.removeItem(GAME_CONST.STORAGE_KEY);
      refreshGoldDisplay();
      renderShop();
      if (typeof fighterToast === 'function') {
        fighterToast('تم مسح كل التقدم');
      }
      playSound('click');
    }
  };

  // ---- المايك (placeholder حتى المرحلة 6) ----
  const micBtn = document.getElementById('mic-btn');
  if (micBtn) {
    let micMuted = false;
    micBtn.onclick = () => {
      micMuted = !micMuted;
      micBtn.classList.toggle('muted', micMuted);
      micBtn.textContent = micMuted ? '🔇' : '🎤';
      if (typeof fighterToast === 'function') {
        fighterToast(micMuted ? 'تم كتم المايك' : 'المايك نشط');
      }
      playSound('click');
      // المرحلة 6 ستقرأ هذه القيمة من window.micMutedState
      window.micMutedState = micMuted;
    };
  }

  // ---- السماعة ----
  const speakerBtn = document.getElementById('speaker-btn');
  if (speakerBtn) {
    let speakerMuted = false;
    speakerBtn.onclick = () => {
      speakerMuted = !speakerMuted;
      speakerBtn.classList.toggle('muted', speakerMuted);
      speakerBtn.textContent = speakerMuted ? '🔇' : '🔊';
      if (typeof fighterToast === 'function') {
        fighterToast(speakerMuted ? 'تم كتم السماعة' : 'السماعة نشطة');
      }
      playSound('click');
      window.speakerMutedState = speakerMuted;
    };
  }

  // ---- حقل إدخال كود الغرفة: أرقام فقط ----
  const joinInput = document.getElementById('join-input');
  if (joinInput) {
    joinInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
    });
  }
}
// ================================================
// المرحلة 7أ: التسجيل + القلوب + اسم اللاعب
// ================================================

function getPlayerName() {
  const save = getSave();
  return save.playerName || '';
}

function getHearts() {
  const save = getSave();
  let hearts = save.hearts != null ? save.hearts : HEARTS.MAX;
  const lastRegen = save.heartsLastRegen || Date.now();
  const elapsed = Date.now() - lastRegen;
  const regenCount = Math.floor(elapsed / HEARTS.REGEN_MS);
  if (regenCount > 0 && hearts < HEARTS.MAX) {
    hearts = Math.min(HEARTS.MAX, hearts + regenCount);
    save.hearts = hearts;
    save.heartsLastRegen = Date.now();
    setSave(save);
  }
  return hearts;
}

function consumeHeart() {
  const save = getSave();
  let hearts = save.hearts != null ? save.hearts : HEARTS.MAX;
  if (hearts <= 0) return false;
  hearts--;
  save.hearts = hearts;
  if (!save.heartsLastRegen) save.heartsLastRegen = Date.now();
  setSave(save);
  return true;
}

function addHeart() {
  const save = getSave();
  let hearts = save.hearts != null ? save.hearts : HEARTS.MAX;
  if (hearts >= HEARTS.MAX) return false;
  hearts++;
  save.hearts = hearts;
  setSave(save);
  return true;
}

function updateHeartsHUD() {
  const menuEl = document.getElementById('hearts-menu');
  const battleEl = document.getElementById('hearts-display');
  const countEl = document.getElementById('hearts-count');
  const regenEl = document.getElementById('heart-regen-timer');
  const hearts = getHearts();

  if (menuEl) menuEl.textContent = '❤️ ×' + hearts;
  if (countEl) countEl.textContent = hearts + ' / ' + HEARTS.MAX;

    if (battleEl) {
    if (typeof game !== 'undefined' && game.mode === 'campaign') {
      battleEl.style.display = 'flex';
      const emojis = document.getElementById('hearts-emojis');
      if (emojis) {
        let str = '';
        for (let i = 0; i < HEARTS.MAX; i++) {
          str += i < hearts ? '❤️' : '🖤';
        }
        emojis.textContent = str;
      }
    } else {
      battleEl.style.display = 'none';
    }
  }

  if (regenEl) {
    if (hearts >= HEARTS.MAX) {
      regenEl.textContent = 'ممتلئة';
    } else {
      const save = getSave();
      const lastRegen = save.heartsLastRegen || Date.now();
      const elapsed = Date.now() - lastRegen;
      const remaining = HEARTS.REGEN_MS - (elapsed % HEARTS.REGEN_MS);
      const totalSec = Math.ceil(remaining / 1000);
      const min = Math.floor(totalSec / 60);
      const sec = totalSec % 60;
      regenEl.textContent = `القلب التالي: ${min}:${sec.toString().padStart(2, '0')}`;
    }
  }
}

function renderWelcomeFighterChoices() {
  const grid = document.getElementById('fighter-choice-grid');
  if (!grid) return;
  grid.innerHTML = '';

  // فقط المقاتلون العاديون (بدون الزعماء)
  const freeStarters = Object.keys(FIGHTERS_DATA).filter(k => !FIGHTERS_DATA[k].special);
  freeStarters.forEach(key => {
    const f = FIGHTERS_DATA[key];
    const card = document.createElement('div');
    card.className = 'fighter-choice-card';
    card.dataset.fighterKey = key;

    const preview = document.createElement('div');
    preview.className = 'fighter-preview';
    preview.textContent = f.portrait;
    const hexColor = '#' + f.accentColor.toString(16).padStart(6, '0');
    preview.style.borderColor = hexColor;
    preview.style.boxShadow = `0 0 16px ${hexColor}`;

    const name = document.createElement('div');
    name.style.fontWeight = '800';
    name.textContent = f.name;

    card.appendChild(preview);
    card.appendChild(name);
    card.onclick = () => {
      grid.querySelectorAll('.fighter-choice-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      playSound('click');
    };
    grid.appendChild(card);
  });

  // اختيار افتراضي
  const first = grid.querySelector('.fighter-choice-card');
  if (first) first.classList.add('selected');
}

function uiShowWelcome() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  document.getElementById('welcome-screen').classList.remove('hidden');
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);
  renderWelcomeFighterChoices();
}
// ============ ID تسلسلي (1, 2, 3...) ============
function getNextSequentialId() {
  const key = 'xflight_id_counter';
  let n = parseInt(localStorage.getItem(key) || '0', 10);
  if (isNaN(n) || n < 0) n = 0;
  n++;
  localStorage.setItem(key, String(n));
  return n;
}
function submitRegistration() {
  const nameEl = document.getElementById('reg-name');
  const phoneEl = document.getElementById('reg-phone');
  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();
  const selected = document.querySelector('.fighter-choice-card.selected');
  const fighterKey = selected ? selected.dataset.fighterKey : 'aws';

  if (!name) {
    if (typeof fighterToast === 'function') fighterToast('⚠ أدخل اسمك');
    nameEl.focus();
    return;
  }
  if (name.length < 2) {
    if (typeof fighterToast === 'function') fighterToast('⚠ الاسم قصير جداً');
    return;
  }
  if (!phone) {
    if (typeof fighterToast === 'function') fighterToast('⚠ أدخل رقم هاتفك');
    phoneEl.focus();
    return;
  }

    const save = getSave();
  save.playerName = name;
  save.playerPhone = phone;
  save.owned = [fighterKey];
  save.currentFighter = fighterKey;
  save.hearts = HEARTS.MAX;
  save.heartsLastRegen = Date.now();
  save.registered = true;
  // 🆔 ID تسلسلي (1, 2, 3...)
  if (!save.playerId) {
    save.playerId = String(getNextSequentialId());
  }
  setSave(save);

  playSound('win');
  if (typeof fighterToast === 'function') {
    fighterToast(`✓ مرحباً ${name}!`);
  }

  refreshGoldDisplay();
  updateHeartsHUD();
  uiShowMenu();
}

function bindStage7UI() {
  // زر التسجيل
  const regBtn = document.getElementById('btn-register');
  if (regBtn) regBtn.onclick = () => { playSound('click'); submitRegistration(); };

  // زر شراء قلب
  const buyHeartBtn = document.getElementById('btn-buy-heart');
  if (buyHeartBtn) {
    buyHeartBtn.onclick = () => {
      const save = getSave();
      const hearts = getHearts();
      if (hearts >= HEARTS.MAX) {
        if (typeof fighterToast === 'function') fighterToast('القلوب ممتلئة');
        return;
      }
      if ((save.gold || 0) < HEARTS.COST_GOLD) {
        if (typeof fighterToast === 'function') fighterToast('⚠ ذهب غير كافٍ');
        return;
      }
      save.gold = (save.gold || 0) - HEARTS.COST_GOLD;
      save.hearts = hearts + 1;
      save.heartsLastRegen = Date.now();
      setSave(save);
      playSound('coin');
      if (typeof fighterToast === 'function') fighterToast('✓ تم شراء قلب');
      refreshGoldDisplay();
      renderShop();
      updateHeartsHUD();
    };
  }
}

// عند بدء التطبيق: تحقق إذا كان اللاعب مسجلاً
function checkRegistrationOnBoot() {
  const save = getSave();
  if (!save.registered || !save.playerName) {
    uiShowWelcome();
    return true;  // يعني ظهرت شاشة الترحيب
  }
  return false;
}

// تحديث دوري للقلوب (تجديد تلقائي)
setInterval(() => {
  if (typeof getHearts === 'function') {
    getHearts();  // يُحدّث الحفظ إذا لزم
    updateHeartsHUD();
  }
}, 30000);
// ============ تحديث معلومات اللاعب ============
function updatePlayerInfoDisplay() {
  const save = getSave();
  const nameEl = document.getElementById('player-info-name');
  const idEl = document.getElementById('player-info-id');
  if (nameEl) nameEl.textContent = save.playerName || 'لاعب';
  if (idEl) idEl.textContent = 'ID: ' + (save.playerId || '-----');
}
// ============ فتح شاشة الملف الشخصي ============
function uiShowProfile() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  document.getElementById('profile-screen').classList.remove('hidden');
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);
  if (typeof showFloatingBack === 'function') showFloatingBack();

  const save = getSave();
  document.getElementById('prof-name').value = save.playerName || '';
  document.getElementById('prof-phone').value = save.playerPhone || '';
  document.getElementById('prof-age').value = save.playerAge || '';
  document.getElementById('prof-id-display').textContent = save.playerId || '---';
}

// ============ حفظ الملف الشخصي ============
function saveProfile() {
  const name = document.getElementById('prof-name').value.trim();
  const phone = document.getElementById('prof-phone').value.trim();
  const age = document.getElementById('prof-age').value.trim();

  if (!name || name.length < 2) {
    if (typeof fighterToast === 'function') fighterToast('⚠ الاسم قصير جداً');
    return;
  }
  if (phone && !/^[0-9+\-\s]{5,15}$/.test(phone)) {
    if (typeof fighterToast === 'function') fighterToast('⚠ رقم هاتف غير صحيح');
    return;
  }
  if (age && (isNaN(+age) || +age < 1 || +age > 120)) {
    if (typeof fighterToast === 'function') fighterToast('⚠ عمر غير صحيح');
    return;
  }

  const save = getSave();
  save.playerName = name;
  if (phone) save.playerPhone = phone;
  if (age) save.playerAge = age;
  setSave(save);

  if (typeof fighterToast === 'function') fighterToast('✓ تم الحفظ');
  playSound('coin');
  updatePlayerInfoDisplay();
  uiShowMenu();
}
function showFloatingBack() {
  const btn = document.getElementById('floating-back-btn');
  if (btn) btn.classList.remove('hidden');
}

function hideFloatingBack() {
  const btn = document.getElementById('floating-back-btn');
  if (btn) btn.classList.add('hidden');
}

// ============ ربط زر الرجوع العائم ============
function bindFloatingBack() {
  const btn = document.getElementById('floating-back-btn');
  if (btn) {
    btn.onclick = () => {
      playSound('click');
      uiShowMenu();
    };
  }
}

// ============ ربط زر الإعلان (القائمة + المعركة) ============
function bindAdHeartButtons() {
  const menuBtn = document.getElementById('btn-watch-ad-heart');
  const battleBtn = document.getElementById('btn-ad-heart-battle');

  const handler = () => {
    if (getHearts() >= HEARTS.MAX) {
      if (typeof fighterToast === 'function') fighterToast('القلوب ممتلئة');
      return;
    }
    showRewardedAd((success) => {
      if (success) {
        addHeart();
        updateHeartsHUD();
        if (typeof fighterToast === 'function') fighterToast('✓ ربحت قلباً!');
        playSound('coin');
      }
    });
  };

  if (menuBtn) menuBtn.onclick = handler;
  if (battleBtn) battleBtn.onclick = handler;
}

// ============ ربط زر الموسيقى ============
function bindMusicToggle() {
  const btn = document.getElementById('music-toggle-btn');
  if (!btn) return;
  btn.onclick = () => {
    const enabled = toggleMusic();
    btn.textContent = enabled ? '🔊' : '🔇';
    btn.classList.toggle('muted', !enabled);
    if (typeof fighterToast === 'function') {
      fighterToast(enabled ? 'الموسيقى نشطة' : 'الموسيقى مكتومة');
    }
  };
}
// ============ التهيئة ============
document.addEventListener('DOMContentLoaded', () => {
  // ننتظر قليلاً حتى تُثبّت باقي السكربتات أزرارها (game.js، fighter.js)
  setTimeout(() => {
    bindUIButtons();
    refreshGoldDisplay();
        console.log('✓ المرحلة 5 جاهزة — المتجر والشاشات مفعّلة');
    console.log('✓ المرحلة 7أ جاهزة — XFight + التسجيل + القلوب');

    // تحقق من التسجيل
    if (!checkRegistrationOnBoot()) {
      updateHeartsHUD();
      updatePlayerInfoDisplay();
    }

    // 🎵 موسيقى القائمة
    if (typeof startMenuMusic === 'function') startMenuMusic();
  }, 300);
});