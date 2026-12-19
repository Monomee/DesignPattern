const ADAPTERS = {
  VendorAAdsAdapter: { sdk: 'VendorA.Rewarded', show: 'VendorA.Rewarded.Show("main_reward", callback)', end: (ok) => (ok ? 'status == Completed' : 'status khác Completed'), result: (ok) => ok },
  VendorBAdsAdapter: { sdk: 'VendorB.Ads', show: 'VendorB.Ads.ShowRewardedAd("rw_android_01")', end: (ok) => `event OnRewardedAd${ok ? 'Completed' : 'Closed'}`, result: (ok) => ok },
  EditorFakeAds: { sdk: 'không có SDK', show: 'Debug.Log("[FakeAds] ...")', end: () => 'giả vờ xem xong', result: () => true },
};
demo({
  hint: 'Đổi nhà cung cấp: code của RewardButton không đổi một chữ.',
  init: () => ({ ads: 'VendorAAdsAdapter', coins: 0 }),
  controls: (s) => ['Adapter', ...Object.keys(ADAPTERS).map((k) => [k, k, s.ads === k]), 'Người chơi bấm nút thưởng', ['full', 'Xem hết quảng cáo'], ['close', 'Đóng sớm']],
  on(s, ev) {
    if (ADAPTERS[ev]) { s.ads = ev; return s.say(`AdsBootstrap.Create() trả về ${ev}`); }
    const a = ADAPTERS[s.ads], ok = a.result(ev === 'full');
    if (ok) s.coins += 100;
    s.say(`Adapter gọi ${a.show}`);
    s.say(`${a.end(ev === 'full')}, adapter dịch thành onFinished(${ok})`);
  },
  view: (s, ui) => ui.flow(ui.box('RewardButton', `Ví: ${s.coins} coin`), ui.box('IRewardedAds', 'interface của game'), ui.box(s.ads, 'phiên dịch', 'on'), ui.box(ADAPTERS[s.ads].sdk, 'giữ nguyên', s.ads === 'EditorFakeAds' ? 'off' : '')) +
    ui.code('_ads.Show("double_coins", rewarded =>\n{\n    if (rewarded) Wallet.Add(100);\n});'),
});
