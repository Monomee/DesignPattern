// Demo bài State: cùng một input chạy qua FSM và qua bản cờ bool của bài học.
(function () {
  'use strict';
  var DASH = 1.5, STUN = 2; // giây, làm chậm để kịp bấm

  // ---------- logic thuần (site/check.mjs kiểm tra phần này) ----------
  function createSim() {
    var sim = {
      state: 'Grounded', log: [],
      flags: { _isGrounded: true, _isCrouching: false, _isDashing: false, _isWallSliding: false, _isStunned: false, _hasDoubleJumped: false }
    };
    var f = sim.flags;
    var ground = true, canAirDash = true, doubleJumped = false, timer = 0; // dữ liệu phía FSM
    var dashTimer = 0, stunTimer = 0;                                       // dữ liệu phía cờ bool

    function change(next) {
      sim.log.unshift(sim.state + '.Exit(), ' + next + '.Enter()');
      sim.state = next;
      if (next === 'Grounded') { ground = true; canAirDash = true; doubleJumped = false; }
      if (next === 'Airborne' || next === 'WallSliding') ground = false;
      if (next === 'Dashing') timer = DASH;
      if (next === 'Stunned') timer = STUN;
    }
    var stay = function (why) { sim.log.unshift(sim.state + ': ' + why); };

    // Chuyển tiếp hợp lệ từ state hiện tại: { input: state đích }
    sim.exits = function () {
      switch (sim.state) {
        case 'Grounded': return { jump: 'Airborne', dash: 'Dashing', crouch: 'Crouching', hit: 'Stunned' };
        case 'Crouching': return { release: 'Grounded', hit: 'Stunned' };
        case 'Airborne':
          var e = { land: 'Grounded', wall: 'WallSliding', hit: 'Stunned' };
          if (canAirDash) e.dash = 'Dashing';
          return e;
        case 'WallSliding': return { jump: 'Airborne', land: 'Grounded', hit: 'Stunned' };
        case 'Dashing': return { timeout: ground ? 'Grounded' : 'Airborne', hit: 'Stunned' };
        case 'Stunned': return { timeout: ground ? 'Grounded' : 'Airborne' };
      }
    };

    function fsmInput(ev) {
      var next = sim.exits()[ev];
      if (next) {
        if (sim.state === 'Airborne' && ev === 'dash') canAirDash = false;
        return change(next);
      }
      if (sim.state === 'Airborne' && ev === 'jump' && !doubleJumped) { doubleJumped = true; return stay('double jump, vẫn ở state này'); }
      if (ev === 'land' && !ground) { ground = true; return stay('chạm đất, chờ hết giờ mới đổi state'); }
      stay('bỏ qua ' + ev);
    }

    // Dịch sát Update() ở mục 1
    function boolInput(ev) {
      if (ev === 'hit') { f._isStunned = true; stunTimer = STUN; return; }
      if (ev === 'land') { f._isGrounded = true; f._isWallSliding = false; return; }
      if (f._isStunned || f._isDashing) return;
      if (ev === 'jump') {
        if (f._isGrounded && !f._isCrouching) { f._isGrounded = false; f._hasDoubleJumped = false; }
        else if (f._isWallSliding) f._isWallSliding = false;
        else if (!f._isGrounded && !f._hasDoubleJumped && !f._isCrouching) f._hasDoubleJumped = true;
      }
      if (ev === 'crouch' && f._isGrounded) f._isCrouching = true;
      if (ev === 'release') f._isCrouching = false;
      if (ev === 'dash' && !f._isCrouching && !f._isWallSliding) { f._isDashing = true; dashTimer = DASH; }
      if (ev === 'wall' && !f._isGrounded) f._isWallSliding = true;
    }

    sim.input = function (ev) { fsmInput(ev); boolInput(ev); };
    sim.tick = function (dt) {
      if (sim.state === 'Dashing' || sim.state === 'Stunned') { timer -= dt; if (timer <= 0) change(sim.exits().timeout); }
      if (f._isStunned) { stunTimer -= dt; if (stunTimer <= 0) f._isStunned = false; }
      else if (f._isDashing) { dashTimer -= dt; if (dashTimer <= 0) f._isDashing = false; }
    };
    // Các cờ loại trừ nhau mà đang cùng bật
    sim.conflict = function () {
      var on = ['_isCrouching', '_isDashing', '_isWallSliding', '_isStunned'].filter(function (k) { return f[k]; });
      return on.length > 1 ? on : [];
    };
    return sim;
  }
  globalThis.createStateSim = createSim;
  if (typeof document === 'undefined') return;

  // ---------- giao diện ----------
  var host = document.getElementById('demo');
  if (!host) return;
  var NODES = { Crouching: [80, 45], Grounded: [240, 45], Airborne: [400, 45], WallSliding: [560, 45], Dashing: [320, 160], Stunned: [130, 160] };
  var W = 134, H = 46;
  host.innerHTML =
    '<div class="demo-bar"><b>Thử ngay</b><span>Bấm Dash, rồi bấm Bị đánh thật nhanh.</span><button type="button" data-reset>Làm lại</button></div>' +
    '<div class="sm-scene" aria-hidden="true"><i class="sm-wall"></i><i class="sm-player"></i></div>' +
    '<div class="demo-controls">' +
      [['jump', 'Jump'], ['dash', 'Dash'], ['crouch', 'Ngồi'], ['wall', 'Chạm tường'], ['land', 'Chạm đất'], ['hit', 'Bị đánh']]
        .map(function (b) { return '<button type="button" data-ev="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>' +
    '<div class="sm-cols"><section><h4>State pattern: <output></output></h4>' +
      '<svg viewBox="0 0 640 195" role="img" aria-label="Sơ đồ state, mũi tên là các chuyển tiếp đang hợp lệ"><defs><marker id="sm-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z"/></marker></defs><g data-edges></g>' +
      Object.keys(NODES).map(function (n) {
        var p = NODES[n];
        return '<g class="sm-node" data-node="' + n + '"><rect x="' + (p[0] - W / 2) + '" y="' + (p[1] - H / 2) + '" width="' + W + '" height="' + H + '" rx="6"/><text x="' + p[0] + '" y="' + (p[1] + 6) + '">' + n + '</text></g>';
      }).join('') + '</svg><ol class="demo-log" data-log></ol></section>' +
    '<section><h4>Cờ bool</h4><ul class="sm-flags" data-flags></ul><p class="sm-verdict" data-verdict aria-live="polite"></p></section></div>';

  var $ = function (s) { return host.querySelector(s); };
  var sim, loop, last;

  // Mũi tên nối mép hai node; nối vòng phía dưới khi có node khác chắn giữa
  function edge(a, b) {
    var p = NODES[a], q = NODES[b];
    if (p[1] === q[1] && Math.abs(p[0] - q[0]) > 200) {
      return '<path d="M' + p[0] + ' ' + (p[1] + H / 2) + ' Q' + (p[0] + q[0]) / 2 + ' ' + (p[1] + 90) + ' ' + q[0] + ' ' + (q[1] + H / 2 + 2) + '"/>';
    }
    var dx = q[0] - p[0], dy = q[1] - p[1];
    var t = Math.min(dx ? (W / 2) / Math.abs(dx) : 9, dy ? (H / 2) / Math.abs(dy) : 9);
    return '<path d="M' + (p[0] + dx * t) + ' ' + (p[1] + dy * t) + ' L' + (q[0] - dx * t) + ' ' + (q[1] - dy * t) + '"/>';
  }

  function render() {
    var exits = sim.exits(), bad = sim.conflict();
    $('output').textContent = sim.state;
    $('.sm-scene').dataset.state = sim.state;
    host.querySelectorAll('[data-node]').forEach(function (n) { n.classList.toggle('on', n.dataset.node === sim.state); });
    $('[data-edges]').innerHTML = Object.keys(exits).map(function (k) { return edge(sim.state, exits[k]); }).join('');
    $('[data-log]').innerHTML = sim.log.slice(0, 3).map(function (l) { return '<li>' + l + '</li>'; }).join('') || '<li>Chưa có input</li>';
    $('[data-flags]').innerHTML = Object.keys(sim.flags).map(function (k) {
      return '<li class="' + (bad.indexOf(k) >= 0 ? 'bad' : sim.flags[k] ? 'on' : '') + '"><code>' + k + '</code><span>' + sim.flags[k] + '</span></li>';
    }).join('');
    var v = bad.length ? 'Trạng thái không thể có: ' + bad.join(' + ') : 'Tổ hợp này hợp lệ.';
    if ($('[data-verdict]').textContent !== v) $('[data-verdict]').textContent = v;
    $('[data-verdict]').classList.toggle('bad', bad.length > 0);
    var c = host.querySelector('[data-ev="crouch"], [data-ev="release"]');
    var sitting = sim.state === 'Crouching' || sim.flags._isCrouching;
    c.dataset.ev = sitting ? 'release' : 'crouch';
    c.textContent = sitting ? 'Thả ngồi' : 'Ngồi';
    // Chỉ chạy đồng hồ khi có state hoặc cờ đang đếm giờ
    var busy = /Dashing|Stunned/.test(sim.state) || sim.flags._isDashing || sim.flags._isStunned;
    if (busy && !loop) { last = performance.now(); loop = setInterval(function () {
      var before = sim.state + JSON.stringify(sim.flags);
      var now = performance.now(); // đo giờ thật: tab nền bị hãm timer
      sim.tick((now - last) / 1000); last = now;
      if (before !== sim.state + JSON.stringify(sim.flags)) render();
    }, 100); }
    if (!busy && loop) { clearInterval(loop); loop = null; }
  }

  host.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-reset')) sim = createSim(); else sim.input(b.dataset.ev);
    render();
  });
  sim = createSim();
  render();
})();
