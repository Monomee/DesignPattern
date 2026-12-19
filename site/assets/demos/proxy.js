const TTL = 60; // ttlSeconds ở mục 5
demo({
  hint: 'Hỏi bảng xếp hạng nhiều lần, rồi gửi điểm mới và hỏi lại.',
  init: () => ({ now: 0, cachedAt: -Infinity, direct: 0, proxied: 0, wait: ['-', '-'] }),
  controls: () => [['get', 'GetTopAsync(10)'], ['five', '5 màn hình hỏi cùng lúc'], ['submit', 'SubmitAsync(score)'], ['later', 'Đợi 60 giây']],
  on(s, ev) {
    if (ev === 'later') { s.now += TTL; return s.say('60 giây trôi qua, cache hết hạn'); }
    if (ev === 'submit') { s.direct++; s.proxied++; s.cachedAt = -Infinity; s.wait = ['300ms', '300ms']; return s.say('Gửi điểm: proxy chuyển tiếp rồi xóa cache'); }
    const n = ev === 'five' ? 5 : 1, fresh = s.now - s.cachedAt < TTL;
    s.direct += n;
    s.wait = ['800ms', fresh ? '0ms' : '800ms'];
    if (fresh) return s.say(`Cache còn mới: ${n} lần hỏi không tốn request nào`);
    s.proxied++; s.cachedAt = s.now;
    s.say(n === 5 ? 'Chưa có cache: 5 lần hỏi dùng chung 1 request đang chạy' : 'Chưa có cache: proxy gọi server 1 lần');
  },
  view: (s, ui) => ui.cols('Client gọi thẳng', ui.flow(ui.box('Client'), ui.box('HttpLeaderboard', 'gọi server')) + ui.row(ui.stat('request tới server', s.direct, s.direct > s.proxied ? 'bad' : ''), ui.stat('thời gian chờ', s.wait[0])),
    'Qua proxy', ui.flow(ui.box('Client'), ui.box('CachedLeaderboard', s.now - s.cachedAt < TTL ? 'cache còn mới' : 'chưa có cache', 'on'), ui.box('HttpLeaderboard', 'gọi server')) + ui.row(ui.stat('request tới server', s.proxied, 'good'), ui.stat('thời gian chờ', s.wait[1]))),
});
