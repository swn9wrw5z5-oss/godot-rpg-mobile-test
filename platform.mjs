import {createGenerator, exportCharacter} from './v6/src/core.mjs?build=v0.1.1-3e8263a6961d4bc4';

// 只適配瀏覽器；抽取、配點與成本均由封存核心負責。
export function generateDocument(bundle, seed, index, speciesId) {
  if (!Number.isSafeInteger(index) || index < 0) throw new Error('角色索引須為非負整數');
  return exportCharacter(createGenerator(bundle, seed).generateAt(index, {speciesId: speciesId || null}));
}

export async function installPlatform(host = window) {
  const response = await fetch(new URL('./v6/config/bundle.json?build=v0.1.1-3e8263a6961d4bc4', import.meta.url));
  if (!response.ok) throw new Error(`V6 設定載入失敗：${response.status}`);
  const bundle = await response.json();
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);
  host.RPGMobile = {
    generate(seed, index, speciesId, rarityId = '', searchLimit = 1) {
      try {
        let document;
        if(!Number.isSafeInteger(searchLimit)||searchLimit<1)throw new Error('指定品質搜尋上限無效');
        for(let attempt=0;attempt<(rarityId ? searchLimit : 1);attempt++){
          document=generateDocument(bundle,seed,index+attempt,speciesId);
          if(!rarityId||document.character.birthRarity.id===rarityId)return JSON.stringify({ok:true,index:index+attempt,text:JSON.stringify(document)});
        }
        throw new Error('指定品質搜尋達測試上限；請更換 Seed 或索引');
      }
      catch (error) { return JSON.stringify({ok: false, error: String(error.message)}); }
    },
    pickJson(callback) {
      const input = document.createElement('input');
      input.type = 'file'; input.accept = '.json,application/json'; input.style.display = 'none';
      document.body.append(input);
      input.addEventListener('change', async () => {
        try {
          const file = input.files[0];
          if (!file) return;
          if (file.size > 8 * 1024 * 1024) throw new Error('JSON 超過本測試版 8 MiB 匯入上限');
          // 存檔 Codec 的整數標記保持原字串，不以 JS 解析再輸出。
          callback(await file.text(), '');
        } catch (error) { callback('', String(error.message)); }
        finally { input.remove(); document.getElementById('canvas')?.focus(); }
      }, {once: true});
      input.addEventListener('cancel', () => input.remove(), {once: true});
      input.click();
    },
    safeInsets() {
      const css = getComputedStyle(probe);
      return JSON.stringify([css.paddingLeft, css.paddingTop, css.paddingRight, css.paddingBottom].map(parseFloat));
    },
    viewportSize() {
      const rect = document.getElementById('canvas').getBoundingClientRect();
      return JSON.stringify([rect.width, rect.height]);
    }
  };
  return host.RPGMobile;
}
