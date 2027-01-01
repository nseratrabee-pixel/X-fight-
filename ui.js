/* ================================================
   XFight 3D — الواجهة، المتجر، التسجيل والملف الشخصي
   ================================================ */

const UI_SCREENS = ['menu-screen', 'shop-screen', 'create-room-screen', 'join-room-screen', 'welcome-screen', 'profile-screen'];
let selectedWelcomeFighter = 'aws_legend';

function uiHideAllScreens() {
  UI_SCREENS.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.classList.add('hidden'); el.style.display = ''; }
  });
}

function hideAllScreensNow() {
  uiHideAllScreens();
  hideResult();
  const cp = document.getElementById('continue-prompt');
  if (cp) cp.classList.add('hidden');
  const nh = document.getElementById('no-hearts-modal');
  if (nh) nh.classList.add('hidden');
}

function fighterToast(msg) {
  let toast = document.getElementById('status-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'status-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2600);
}

function refreshGoldDisplay() {
  const save = getSave();
  const gold = save.gold || 0;
  const el1 = document.getElementById('gold-display');
  const el2 = document.getElementById('shop-gold');
  if (el1) el1.textContent = gold;
  if (el2) el2.textContent = gold;
}

function showFloatingBack() {
  const btn = document.getElementById('floating-back-btn');
  if (btn) btn.classList.remove('hidden');
}

function hideFloatingBack() {
  const btn = document.getElementById('floating-back-btn');
  if (btn) btn.classList.add('hidden');
}

function uiShowMenu() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  hideFloatingBack();

  const cda = document.getElementById('camera-drag-area');
  if (cda) cda.classList.remove('active');

  document.getElementById('menu-screen').classList.remove('hidden');
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);

  const campDesc = document.querySelector('#btn-campaign .pool-card-desc');
  if (campDesc) {
    const stg = typeof getMaxStage === 'function' ? getMaxStage() : 1;
    campDesc.textContent = `المرحلة الحالية: ${stg} / 100`;
  }

  refreshGoldDisplay();
  updateHeartsHUD();
  updatePlayerInfoDisplay();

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
  hideResult();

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
  hideResult();

  showFloatingBack();

  if (typeof createRoom === 'function') {
    createRoom();
  } else {
    document.getElementById('room-id-display').textContent = '----';
    document.getElementById('create-status').textContent = 'جاري التحضير...';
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
  hideResult();

  showFloatingBack();
  document.getElementById('join-input').value = '';
  document.getElementById('join-status').textContent = '';
}
// ============ المتجر (إخفاء القديم والشراء بالذهب) ============
function renderShop() {
  const save = getSave();
  const gold = save.gold || 0;
  const owned = save.owned || ['aws_legend', 'zill_dark'];
  const currentFighter = getCurrentFighter();
  const upgradeAtk = save.upgradeAtk || 1;
  const upgradeHp = save.upgradeHp || 1;

  document.getElementById('shop-gold').textContent = gold;

  const grid = document.getElementById('shop-grid');
  grid.innerHTML = '';

  Object.keys(FIGHTERS_DATA).forEach(key => {
    const f = FIGHTERS_DATA[key];
    // إخفاء الشخصيات القديمة نهائياً
    if (f.lockedLegacy) return;

    const isOwned = owned.includes(key) || f.starterFree;
    const isEquipped = currentFighter === key;

    const card = document.createElement('div');
    card.className = 'shop-card';
    if (isEquipped) card.classList.add('owned');
    else if (!isOwned) card.classList.add('locked');

    const preview = document.createElement('div');
    preview.className = 'fighter-preview';
    preview.textContent = f.portrait;
    const hexColor = '#' + (f.accentColor || 0x00ff88).toString(16).padStart(6, '0');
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
        if (typeof playSound === 'function') playSound('click');
        fighterToast(`✓ تم تجهيز: ${f.name}`);
        renderShop();
      };
    } else {
      btn.textContent = `شراء (${f.price} 🪙)`;
      if (gold < f.price) btn.disabled = true;
      btn.onclick = () => {
        const s = getSave();
        if ((s.gold || 0) >= f.price) {
          s.gold = (s.gold || 0) - f.price;
          s.owned = (s.owned || ['aws_legend', 'zill_dark']).concat([key]);
          s.currentFighter = key;
          setSave(s);
          if (typeof playSound === 'function') playSound('coin');
          fighterToast(`✓ اشتريت ${f.name}!`);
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

  // الترقيات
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
      if (typeof playSound === 'function') playSound('coin');
      fighterToast(`✓ الهجوم الآن المستوى ${s.upgradeAtk}`);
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
      if (typeof playSound === 'function') playSound('coin');
      fighterToast(`✓ الصحة الآن المستوى ${s.upgradeHp}`);
      refreshGoldDisplay();
      renderShop();
    }
  };
}
// ============ القلوب، التسجيل الأولي والملف الشخصي ============
function getNextSequentialId() {
  let seq = parseInt(localStorage.getItem('xfight_seq_id') || '100', 10);
  seq += 1;
  localStorage.setItem('xfight_seq_id', String(seq));
  return seq;
}

function updateHeartsHUD() {
  const menuEl = document.getElementById('hearts-menu');
  const battleEl = document.getElementById('hearts-display');
  const countEl = document.getElementById('hearts-count');
  const regenEl = document.getElementById('heart-regen-timer');
  const hearts = typeof getHearts === 'function' ? getHearts() : 7;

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

  // الشخصيتان الأساسيتان فقط
  const freeStarters = Object.keys(FIGHTERS_DATA).filter(
    k => !FIGHTERS_DATA[k].lockedLegacy && FIGHTERS_DATA[k].starterFree
  );

  freeStarters.forEach(key => {
    const f = FIGHTERS_DATA[key];
    const card = document.createElement('div');
    card.className = 'fighter-choice-card' + (selectedWelcomeFighter === key ? ' selected' : '');
    card.dataset.fighterKey = key;

    const preview = document.createElement('div');
    preview.className = 'fighter-preview';
    preview.textContent = f.portrait;
    const hexColor = '#' + (f.accentColor || 0x00ff88).toString(16).padStart(6, '0');
    preview.style.borderColor = hexColor;

    const label = document.createElement('div');
    label.style.fontWeight = '800';
    label.style.fontSize = '13px';
    label.textContent = f.name;

    card.appendChild(preview);
    card.appendChild(label);
    card.onclick = () => {
      selectedWelcomeFighter = key;
      renderWelcomeFighterChoices();
    };
    grid.appendChild(card);
  });
}

function uiShowWelcome() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  hideFloatingBack();
  renderWelcomeFighterChoices();
  document.getElementById('welcome-screen').classList.remove('hidden');
}

function submitRegistration() {
  const nameEl = document.getElementById('reg-name');
  const phoneEl = document.getElementById('reg-phone');
  const name = nameEl ? nameEl.value.trim() : '';
  const phone = phoneEl ? phoneEl.value.trim() : '';

  if (!name || name.length < 2) {
    fighterToast('⚠️ أدخل اسمك (حرفين على الأقل)');
    if (nameEl) nameEl.focus();
    return;
  }

  const save = getSave();
  save.playerName = name;
  save.playerPhone = phone;
  save.owned = ['aws_legend', 'zill_dark'];
  save.currentFighter = selectedWelcomeFighter || 'aws_legend';
  save.hearts = HEARTS.MAX;
  save.heartsLastRegen = null;
  save.registered = true;
  if (!save.playerId) {
    save.playerId = String(getNextSequentialId());
  }
  setSave(save);

  if (typeof playSound === 'function') playSound('win');
  fighterToast(`✓ مرحباً ${name}!`);
  uiShowMenu();
}

function checkRegistrationOnBoot() {
  const save = getSave();
  if (!save.registered || !save.playerName) {
    uiShowWelcome();
    return true;
  }
  return false;
}

function updatePlayerInfoDisplay() {
  const save = getSave();
  const nameEl = document.getElementById('player-info-name');
  const idEl = document.getElementById('player-info-id');
  if (nameEl) nameEl.textContent = save.playerName || 'لاعب';
  if (idEl) idEl.textContent = 'ID: ' + (save.playerId || '-----');
}

function uiShowProfile() {
  uiHideAllScreens();
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  document.getElementById('profile-screen').classList.remove('hidden');
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);
  showFloatingBack();

  const save = getSave();
  document.getElementById('prof-name').value = save.playerName || '';
  document.getElementById('prof-phone').value = save.playerPhone || '';
  document.getElementById('prof-age').value = save.playerAge || '';
  document.getElementById('prof-id-display').textContent = save.playerId || '101';
}

function saveProfile() {
  const name = document.getElementById('prof-name').value.trim();
  const phone = document.getElementById('prof-phone').value.trim();
  const age = document.getElementById('prof-age').value.trim();

  if (!name || name.length < 2) {
    fighterToast('⚠️ الاسم قصير جداً');
    return;
  }

  const save = getSave();
  save.playerName = name;
  save.playerPhone = phone;
  save.playerAge = age;
  if (!save.playerId) save.playerId = String(getNextSequentialId());
  setSave(save);

  if (typeof playSound === 'function') playSound('coin');
  fighterToast('✓ تم حفظ البيانات');
  updatePlayerInfoDisplay();
  uiShowMenu();
}
// ============ شاشات النتيجة، الإعلانات ونسخ الكود ============
function showResultBanner(won, reward) {
  const banner = document.getElementById('result-banner');
  const title = document.getElementById('result-title');
  const sub = document.getElementById('result-sub');
  const adDouble = document.getElementById('btn-ad-double');
  const adCont = document.getElementById('btn-ad-continue');
  const nextBtn = document.getElementById('btn-result-next');

  if (!banner) return;
  banner.classList.remove('hidden');
  if (title) {
    title.textContent = won ? 'فوز!' : 'هزيمة!';
    title.style.color = won ? '#00ffaa' : '#ff4455';
  }
  if (sub) {
    sub.textContent = won ? `المكافأة: +${reward} 🪙` : 'حاول مرة أخرى!';
  }
  if (adDouble) adDouble.style.display = won ? 'inline-block' : 'none';
  if (adCont) adCont.style.display = !won ? 'inline-block' : 'none';
  if (nextBtn) {
    nextBtn.textContent = won ? '➡ المرحلة التالية' : '🔄 إعادة المحاولة';
    nextBtn.style.display = (typeof game !== 'undefined' && game.mode === 'online') ? 'none' : 'inline-block';
  }
}

function hideResult() {
  const banner = document.getElementById('result-banner');
  if (banner) banner.classList.add('hidden');
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
}

function showRewardedAd(callback) {
  fighterToast('🎬 جاري تشغيل الإعلان...');
  setTimeout(() => {
    if (callback) callback(true);
  }, 1200);
}

function bindFloatingBack() {
  const btn = document.getElementById('floating-back-btn');
  if (btn) {
    btn.onclick = () => {
      if (typeof playSound === 'function') playSound('click');
      uiShowMenu();
    };
  }
}

function bindAdHeartButtons() {
  const menuBtn = document.getElementById('btn-watch-ad-heart');
  const battleBtn = document.getElementById('btn-ad-heart-battle');
  const modalBtn = document.getElementById('btn-watch-ad-heart-modal');

  const handler = () => {
    if (getHearts() >= HEARTS.MAX) {
      fighterToast('القلوب ممتلئة');
      return;
    }
    showRewardedAd((success) => {
      if (success) {
        addHeart(1);
        updateHeartsHUD();
        const modal = document.getElementById('no-hearts-modal');
        if (modal) modal.classList.add('hidden');
        fighterToast('✓ ربحت قلباً!');
        if (typeof playSound === 'function') playSound('coin');
      }
    });
  };

  if (menuBtn) menuBtn.onclick = handler;
  if (battleBtn) battleBtn.onclick = handler;
  if (modalBtn) modalBtn.onclick = handler;
}

function bindMusicToggle() {
  const btn = document.getElementById('music-toggle-btn');
  if (!btn) return;
  btn.onclick = () => {
    if (typeof toggleMusic === 'function') {
      const enabled = toggleMusic();
      btn.textContent = enabled ? '🔊' : '🔇';
      btn.classList.toggle('muted', !enabled);
      fighterToast(enabled ? 'الموسيقى نشطة' : 'الموسيقى مكتومة');
    }
  };
}
// ============ ربط جميع أزرار الواجهة ============
function bindUIButtons() {
  // ---- زر ابدأ المراحل ----
  const campBtn = document.getElementById('btn-campaign');
  if (campBtn) {
    campBtn.onclick = () => {
      if (typeof playSound === 'function') playSound('click');
      const hearts = typeof getHearts === 'function' ? getHearts() : 7;
      if (hearts <= 0) {
        const modal = document.getElementById('no-hearts-modal');
        if (modal) modal.classList.remove('hidden');
        return;
      }
      const stg = typeof getMaxStage === 'function' ? getMaxStage() : 1;
      if (typeof startCampaignBattle === 'function') {
        startCampaignBattle(stg);
      }
    };
  }

  // ---- زر التسجيل وشراء قلب ----
  const regBtn = document.getElementById('btn-register');
  if (regBtn) regBtn.onclick = () => { if (typeof playSound === 'function') playSound('click'); submitRegistration(); };

  const buyHeartBtn = document.getElementById('btn-buy-heart');
  if (buyHeartBtn) {
    buyHeartBtn.onclick = () => {
      const save = getSave();
      const hearts = getHearts();
      if (hearts >= HEARTS.MAX) return fighterToast('القلوب ممتلئة');
      if ((save.gold || 0) < HEARTS.COST_GOLD) return fighterToast('⚠️ ذهب غير كافٍ');
      save.gold = (save.gold || 0) - HEARTS.COST_GOLD;
      setSave(save);
      addHeart(1);
      if (typeof playSound === 'function') playSound('coin');
      fighterToast('✓ تم شراء قلب');
      refreshGoldDisplay();
      renderShop();
      updateHeartsHUD();
    };
  }

  // ---- الملف الشخصي ----
  const profBtn = document.getElementById('btn-profile');
  if (profBtn) profBtn.onclick = () => { if (typeof playSound === 'function') playSound('click'); uiShowProfile(); };
  const profBack = document.getElementById('profile-back');
  if (profBack) profBack.onclick = () => { if (typeof playSound === 'function') playSound('click'); uiShowMenu(); };
  const profSave = document.getElementById('btn-save-profile');
  if (profSave) profSave.onclick = () => { if (typeof playSound === 'function') playSound('click'); saveProfile(); };

  bindFloatingBack();
  bindAdHeartButtons();
  bindMusicToggle();

  // ---- المتجر ----
  const shopBtn = document.getElementById('btn-shop');
  if (shopBtn) shopBtn.onclick = () => { if (typeof playSound === 'function') playSound('click'); uiShowShop(); };
  const shopBack = document.getElementById('shop-back');
  if (shopBack) shopBack.onclick = () => { if (typeof playSound === 'function') playSound('click'); uiShowMenu(); };

  // ---- الأونلاين ----
  const createBtn = document.getElementById('btn-create-room');
  if (createBtn) createBtn.onclick = () => { if (typeof playSound === 'function') playSound('click'); uiShowCreateRoom(); };
  const createBack = document.getElementById('create-back');
  if (createBack) createBack.onclick = () => { if (typeof playSound === 'function') playSound('click'); uiShowMenu(); };

  const joinBtn = document.getElementById('btn-join-room');
  if (joinBtn) joinBtn.onclick = () => { if (typeof playSound === 'function') playSound('click'); uiShowJoinRoom(); };
  const joinBack = document.getElementById('join-back');
  if (joinBack) joinBack.onclick = () => { if (typeof playSound === 'function') playSound('click'); uiShowMenu(); };

  // ---- أزرار شاشة النتيجة والمتابعة ----
  const contRes = document.getElementById('btn-continue-to-result');
  if (contRes) {
    contRes.onclick = () => {
      const cp = document.getElementById('continue-prompt');
      if (cp) cp.classList.add('hidden');
      const f0 = game.fighters && game.fighters[0];
      const f1 = game.fighters && game.fighters[1];
      const won = f0 && f1 ? f0.hp > f1.hp : true;
      showResultBanner(won, game.lastReward || 100);
    };
  }

  const resNext = document.getElementById('btn-result-next');
  if (resNext) {
    resNext.onclick = () => {
      hideResult();
      const stg = getMaxStage();
      if (typeof startCampaignBattle === 'function') startCampaignBattle(stg);
    };
  }

  const resMenu = document.getElementById('btn-result-menu');
  if (resMenu) {
    resMenu.onclick = () => {
      if (typeof clearBattle === 'function') clearBattle();
      uiShowMenu();
    };
  }

  const adDouble = document.getElementById('btn-ad-double');
  if (adDouble) {
    adDouble.onclick = () => {
      showRewardedAd((ok) => {
        if (ok && game.lastReward) {
          addGold(game.lastReward);
          refreshGoldDisplay();
          adDouble.style.display = 'none';
          fighterToast(`🎉 تم مضاعفة المكافأة (+${game.lastReward} 🪙)`);
        }
      });
    };
  }

  const closeHearts = document.getElementById('btn-close-hearts-modal');
  if (closeHearts) {
    closeHearts.onclick = () => {
      const m = document.getElementById('no-hearts-modal');
      if (m) m.classList.add('hidden');
    };
  }

  // ---- نسخ كود الغرفة ----
  const copyBtn = document.getElementById('btn-copy-code');
  if (copyBtn) {
    copyBtn.onclick = () => {
      const code = document.getElementById('room-id-display').textContent;
      if (code && code !== '----' && /^\d{4}$/.test(code)) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(() => fighterToast(`✓ تم نسخ الكود: ${code}`)).catch(() => {
            fallbackCopy(code);
            fighterToast(`✓ تم نسخ الكود: ${code}`);
          });
        } else {
          fallbackCopy(code);
          fighterToast(`✓ تم نسخ الكود: ${code}`);
        }
        if (typeof playSound === 'function') playSound('coin');
      } else {
        fighterToast('لا يوجد كود غرفة بعد');
      }
    };
  }

  // ---- مسح الحفظ ----
  const clearBtn = document.getElementById('btn-clear-save');
  if (clearBtn) clearBtn.onclick = () => {
    if (confirm('هل تريد مسح كل التقدم؟ (الذهب، المقاتلون، الترقيات)')) {
      localStorage.removeItem(GAME_CONST.STORAGE_KEY);
      location.reload();
    }
  };

  // ---- المايك والسماعة ----
  const micBtn = document.getElementById('mic-btn');
  if (micBtn) {
    let micMuted = false;
    micBtn.onclick = () => {
      micMuted = !micMuted;
      micBtn.classList.toggle('muted', micMuted);
      micBtn.textContent = micMuted ? '🔇' : '🎤';
      fighterToast(micMuted ? 'تم كتم المايك' : 'المايك نشط');
      window.micMutedState = micMuted;
    };
  }

  const speakerBtn = document.getElementById('speaker-btn');
  if (speakerBtn) {
    let speakerMuted = false;
    speakerBtn.onclick = () => {
      speakerMuted = !speakerMuted;
      speakerBtn.classList.toggle('muted', speakerMuted);
      speakerBtn.textContent = speakerMuted ? '🔇' : '🔊';
      fighterToast(speakerMuted ? 'تم كتم السماعة' : 'السماعة نشطة');
      window.speakerMutedState = speakerMuted;
    };
  }

  const joinInput = document.getElementById('join-input');
  if (joinInput) {
    joinInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4);
    });
  }
}

setInterval(() => {
  if (typeof getHearts === 'function') {
    getHearts();
    updateHeartsHUD();
  }
}, 30000);

// ============ التهيئة ============
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    bindUIButtons();
    refreshGoldDisplay();
    if (!checkRegistrationOnBoot()) {
      updateHeartsHUD();
      updatePlayerInfoDisplay();
      uiShowMenu();
    }
    if (typeof startMenuMusic === 'function') startMenuMusic();
  }, 150);
});
